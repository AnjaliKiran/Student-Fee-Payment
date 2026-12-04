package edu.iiitb.fees;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import edu.iiitb.fees.AuthController.Account;

@Repository
class FeeStore {
    private static final ZoneId CAMPUS_ZONE = ZoneId.of("Asia/Kolkata");
    private static final String BILL_ROWS = """
        SELECT b.id, b.description, b.amount, b.bill_date, b.deadline,
               sb.student_id, s.roll_number, s.first_name, s.last_name,
               COALESCE((SELECT SUM(p.amount) FROM Student_Payment p
                         WHERE p.student_id = sb.student_id AND p.bill_id = b.id), 0) AS paid
        FROM Student_Bills sb
        JOIN Bills b ON b.id = sb.bill_id
        JOIN Students s ON s.student_id = sb.student_id
        """;
    private static final RowMapper<Account> STUDENT = (rs, row) ->
        new Account(rs.getLong("student_id"), rs.getString("first_name") + " " + rs.getString("last_name"),
            rs.getString("email"), "STUDENT");
    private static final RowMapper<Payment> PAYMENT = (rs, row) ->
        new Payment(rs.getLong("id"), rs.getLong("bill_id"), rs.getString("description"),
            rs.getBigDecimal("amount"), rs.getTimestamp("payment_date").toInstant());

    private final JdbcTemplate jdbc;

    FeeStore(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    Account studentByRoll(String rollNumber) {
        return jdbc.query("SELECT * FROM Students WHERE roll_number = ?", STUDENT, rollNumber)
            .stream().findFirst().orElse(null);
    }

    Account studentByEmail(String email) {
        var accounts = jdbc.query("SELECT * FROM Students WHERE LOWER(email) = ?", STUDENT, email);
        return accounts.size() == 1 ? accounts.get(0) : null;
    }

    List<Bill> studentBills(long studentId) {
        return jdbc.query(BILL_ROWS + " WHERE sb.student_id = ? ORDER BY b.deadline, b.id",
            this::mapBill, studentId);
    }

    List<Bill> allBills() {
        return jdbc.query(BILL_ROWS + " ORDER BY s.roll_number, b.deadline, b.id", this::mapBill);
    }

    List<Payment> studentPayments(long studentId) {
        return jdbc.query("""
            SELECT * FROM Student_Payment WHERE student_id = ? ORDER BY payment_date DESC, id DESC
            """, PAYMENT, studentId);
    }

    List<Payment> billPayments(long studentId, long billId) {
        return jdbc.query("""
            SELECT * FROM Student_Payment WHERE student_id = ? AND bill_id = ?
            ORDER BY payment_date DESC, id DESC
            """, PAYMENT, studentId, billId);
    }

    boolean lockAssignment(long studentId, long billId) {
        return !jdbc.queryForList("""
            SELECT id FROM Student_Bills WHERE student_id = ? AND bill_id = ? FOR UPDATE
            """, Long.class, studentId, billId).isEmpty();
    }

    BigDecimal remaining(long studentId, long billId) {
        return jdbc.queryForObject("""
            SELECT b.amount - COALESCE((SELECT SUM(p.amount) FROM Student_Payment p
                WHERE p.student_id = ? AND p.bill_id = b.id), 0)
            FROM Bills b WHERE b.id = ?
            """, BigDecimal.class, studentId, billId);
    }

    Payment findPayment(long studentId, long billId, UUID requestId) {
        return jdbc.query("""
            SELECT * FROM Student_Payment WHERE student_id = ? AND bill_id = ? AND request_id = ?
            """, PAYMENT, studentId, billId, requestId).stream().findFirst().orElse(null);
    }

    Payment insertPayment(long studentId, long billId, UUID requestId, BigDecimal amount) {
        jdbc.update("""
            INSERT INTO Student_Payment (student_id, bill_id, request_id, amount, description, payment_date)
            VALUES (?, ?, ?, ?, 'Simulated instalment', ?)
            """, studentId, billId, requestId, amount, Timestamp.from(Instant.now()));
        return findPayment(studentId, billId, requestId);
    }

    private Bill mapBill(java.sql.ResultSet rs, int row) throws java.sql.SQLException {
        BigDecimal amount = rs.getBigDecimal("amount");
        BigDecimal paid = rs.getBigDecimal("paid");
        BigDecimal remaining = amount.subtract(paid);
        LocalDate deadline = rs.getObject("deadline", LocalDate.class);
        String status = remaining.signum() <= 0 ? "PAID"
            : deadline.isBefore(LocalDate.now(CAMPUS_ZONE)) ? "OVERDUE"
            : paid.signum() > 0 ? "PARTIAL" : "DUE";
        return new Bill(rs.getLong("id"), rs.getString("description"), amount, paid, remaining,
            rs.getObject("bill_date", LocalDate.class), deadline, status, rs.getLong("student_id"),
            rs.getString("roll_number"), rs.getString("first_name") + " " + rs.getString("last_name"));
    }

    record Bill(long id, String description, BigDecimal amount, BigDecimal paid, BigDecimal remaining,
                LocalDate billDate, LocalDate deadline, String status, long studentId,
                String rollNumber, String studentName) {}
    record Payment(long id, long billId, String description, BigDecimal amount, Instant paymentDate) {}
}
