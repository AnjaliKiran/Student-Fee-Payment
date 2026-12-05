package edu.iiitb.fees.model;

import java.math.BigDecimal;
import java.time.Instant;

public record Payment(long id, long billId, String description, BigDecimal amount, Instant paymentDate) {}
