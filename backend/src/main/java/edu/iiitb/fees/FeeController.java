package edu.iiitb.fees;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import edu.iiitb.fees.AuthController.Account;
import edu.iiitb.fees.FeeService.Dashboard;
import edu.iiitb.fees.FeeService.PaymentRequest;
import edu.iiitb.fees.FeeStore.Bill;
import edu.iiitb.fees.FeeStore.Payment;

@RestController
@RequestMapping("/api")
class FeeController {
    private final FeeService service;
    private final FeeStore store;

    FeeController(FeeService service, FeeStore store) {
        this.service = service;
        this.store = store;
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
        return store.allBills();
    }

    @GetMapping("/admin/students/{studentId}/bills/{billId}/payments")
    List<Payment> adminPayments(@PathVariable long studentId, @PathVariable long billId) {
        return store.billPayments(studentId, billId);
    }
}
