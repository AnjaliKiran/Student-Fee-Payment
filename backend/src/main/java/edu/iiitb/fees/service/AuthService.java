package edu.iiitb.fees.service;

import java.util.Locale;

import java.nio.charset.StandardCharsets;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import edu.iiitb.fees.model.Account;
import edu.iiitb.fees.repository.FeeStore;

@Service
public class AuthService {
    private final FeeStore store;
    private final String adminEmail;
    private final JdbcTemplate jdbc;
    private final BCryptPasswordEncoder passwords = new BCryptPasswordEncoder();
    private final String dummyHash = passwords.encode("Unused password for timing");

    AuthService(FeeStore store, JdbcTemplate jdbc, @Value("${fees.admin-email}") String adminEmail) {
        this.store = store;
        this.jdbc = jdbc;
        this.adminEmail = adminEmail.strip().toLowerCase(Locale.ROOT);
    }

    public Account passwordAccount(String email, String password) {
        if (email == null || email.length() > 320 || !validPassword(password)) {
            return null;
        }
        String normalizedEmail = email.strip().toLowerCase(Locale.ROOT);
        var hashes = jdbc.queryForList("SELECT password_hash FROM Portal_Credentials WHERE email = ?",
            String.class, normalizedEmail);
        boolean matches = passwords.matches(password, hashes.isEmpty() ? dummyHash : hashes.get(0));
        return matches && !hashes.isEmpty() ? googleAccount(normalizedEmail, true) : null;
    }

    public boolean hasPassword(Account account) {
        var hashes = jdbc.queryForList("SELECT password_hash FROM Portal_Credentials WHERE email = ?",
            String.class, account.email().toLowerCase(Locale.ROOT));
        return !hashes.isEmpty();
    }

    public boolean createPassword(Account account, String password) {
        try {
            jdbc.update("INSERT INTO Portal_Credentials (email, password_hash) VALUES (?, ?)",
                account.email().toLowerCase(Locale.ROOT), passwords.encode(password));
            return true;
        } catch (DuplicateKeyException conflict) {
            return false;
        }
    }

    public static boolean validPassword(String password) {
        return password != null && password.length() >= 12 && password.length() <= 72
            && password.getBytes(StandardCharsets.UTF_8).length <= 72;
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
