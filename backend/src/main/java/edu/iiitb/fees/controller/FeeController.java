package edu.iiitb.fees.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import edu.iiitb.fees.model.Account;
import edu.iiitb.fees.model.Bill;
import edu.iiitb.fees.model.Payment;
import edu.iiitb.fees.service.FeeService;
import edu.iiitb.fees.service.FeeService.Dashboard;
import edu.iiitb.fees.service.FeeService.PaymentRequest;

@RestController
@RequestMapping("/api")
class FeeController {
    private final FeeService service;

    FeeController(FeeService service) {
        this.service = service;
    }

    @GetMapping("/student/dashboard")
    Dashboard dashboard(@AuthenticationPrincipal Account account) {
        return service.dashboard(account.studentId());
    }

    @PostMapping("/student/bills/{billId}/payments")
    ResponseEntity<Payment> pay(@AuthenticationPrincipal Account account, @PathVariable long billId,
                                @RequestBody PaymentRequest request) {
        var result = service.pay(account.studentId(), billId, request);
        return ResponseEntity.status(result.created() ? 201 : 200).body(result.payment());
    }

    @GetMapping("/admin/bills")
    List<Bill> adminBills() {
        return service.adminBills();
    }

    @GetMapping("/admin/students/{studentId}/bills/{billId}/payments")
    List<Payment> adminPayments(@PathVariable long studentId, @PathVariable long billId) {
        return service.adminPayments(studentId, billId);
    }
}
