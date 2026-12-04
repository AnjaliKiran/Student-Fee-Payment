package edu.iiitb.fees;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import edu.iiitb.fees.FeeStore.Bill;
import edu.iiitb.fees.FeeStore.Payment;

@Service
class FeeService {
    private final FeeStore store;

    FeeService(FeeStore store) {
        this.store = store;
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    Dashboard dashboard(long studentId) {
        return new Dashboard(store.studentBills(studentId), store.studentPayments(studentId));
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    PaymentResult pay(long studentId, long billId, PaymentRequest request) {
        if (request == null || request.amount() == null || request.requestId() == null
                || !request.amount().matches("[0-9]{1,10}(\\.[0-9]{1,2})?")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Enter an amount with up to two decimal places.");
        }
        BigDecimal amount = new BigDecimal(request.amount());
        if (amount.signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter an amount greater than zero.");
        }
        if (!store.lockAssignment(studentId, billId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Bill was not found.");
        }

        Payment prior = store.findPayment(studentId, billId, request.requestId());
        if (prior != null) {
            if (prior.amount().compareTo(amount) != 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "This request already used another amount.");
            }
            return new PaymentResult(prior, false);
        }
        BigDecimal balance = store.remaining(studentId, billId);
        if (balance.signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This bill has already been paid.");
        }
        if (amount.compareTo(balance) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                "The amount exceeds the remaining balance of INR " + balance.toPlainString() + ".");
        }
        return new PaymentResult(store.insertPayment(studentId, billId, request.requestId(), amount), true);
    }

    record Dashboard(List<Bill> bills, List<Payment> payments) {}
    record PaymentRequest(String amount, UUID requestId) {}
    record PaymentResult(Payment payment, boolean created) {}
}
