package edu.iiitb.fees.model;

import java.math.BigDecimal;
import java.time.LocalDate;

public record Bill(long id, String description, BigDecimal amount, BigDecimal paid, BigDecimal remaining,
                   LocalDate billDate, LocalDate deadline, String status, long studentId,
                   String rollNumber, String studentName) {}
