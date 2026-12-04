package edu.iiitb.fees;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;

@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class FeesApplication {
    public static void main(String[] args) {
        SpringApplication.run(FeesApplication.class, args);
    }
}
