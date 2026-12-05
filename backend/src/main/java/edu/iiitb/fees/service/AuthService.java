package edu.iiitb.fees.service;

import java.util.Locale;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import edu.iiitb.fees.model.Account;
import edu.iiitb.fees.repository.FeeStore;

@Service
public class AuthService {
    private final FeeStore store;
    private final String adminEmail;

    AuthService(FeeStore store, @Value("${fees.admin-email}") String adminEmail) {
        this.store = store;
        this.adminEmail = adminEmail.strip().toLowerCase(Locale.ROOT);
    }

    public Account demoAccount(String email) {
        return switch (email) {
            case "admin@example.test" -> new Account(null, "Finance administrator", email, "ADMIN");
            case "student@example.test" -> store.studentByRoll("MT2026001");
            case "student2@example.test" -> store.studentByRoll("MT2026002");
            default -> null;
        };
    }

    public Account googleAccount(String email, boolean verified) {
        if (!verified || email == null) {
            return null;
        }
        String normalizedEmail = email.toLowerCase(Locale.ROOT);
        Account student = store.studentByEmail(normalizedEmail);
        if (normalizedEmail.equals(adminEmail)) {
            return student == null ? new Account(null, "Finance administrator", normalizedEmail, "ADMIN") : null;
        }
        return student;
    }
}
