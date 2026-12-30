package com.ecommerce.backend.customer;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public interface CustomerSummaryProjection {
    Long getId();

    String getFirstName();

    String getLastName();

    String getEmail();

    String getPhone();

    Long getTotalOrders();

    BigDecimal getLifetimeSpending();

    OffsetDateTime getCreatedAt();
}