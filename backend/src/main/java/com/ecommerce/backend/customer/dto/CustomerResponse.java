package com.ecommerce.backend.customer.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public class CustomerResponse {

    private Long id;
    private String firstName;
    private String lastName;
    private String fullName;
    private String email;
    private String phone;
    private Long totalOrders;
    private BigDecimal lifetimeSpending;
    private String customerType;
    private OffsetDateTime joinedAt;

    public CustomerResponse(
            Long id,
            String firstName,
            String lastName,
            String email,
            String phone,
            Long totalOrders,
            BigDecimal lifetimeSpending,
            OffsetDateTime joinedAt) {
        this.id = id;
        this.firstName = firstName;
        this.lastName = lastName;
        this.fullName = (firstName + " " + lastName).trim();
        this.email = email;
        this.phone = phone;
        this.totalOrders = totalOrders;
        this.lifetimeSpending = lifetimeSpending;
        this.joinedAt = joinedAt;

        this.customerType = totalOrders != null && totalOrders > 1
                ? "RETURNING"
                : "NEW";
    }

    public Long getId() {
        return id;
    }

    public String getFirstName() {
        return firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public String getFullName() {
        return fullName;
    }

    public String getEmail() {
        return email;
    }

    public String getPhone() {
        return phone;
    }

    public Long getTotalOrders() {
        return totalOrders;
    }

    public BigDecimal getLifetimeSpending() {
        return lifetimeSpending;
    }

    public String getCustomerType() {
        return customerType;
    }

    public OffsetDateTime getJoinedAt() {
        return joinedAt;
    }
}