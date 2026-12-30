package com.ecommerce.backend.customer.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

import org.springframework.data.domain.Page;

public class CustomerDetailsResponse {

    private CustomerResponse customer;
    private Page<CustomerOrderResponse> orders;
    private Long nonCancelledOrders;
    private BigDecimal lifetimeSpending;

    public CustomerDetailsResponse(
            CustomerResponse customer,
            Page<CustomerOrderResponse> orders,
            Long nonCancelledOrders,
            BigDecimal lifetimeSpending) {
        this.customer = customer;
        this.orders = orders;
        this.nonCancelledOrders = nonCancelledOrders;
        this.lifetimeSpending = lifetimeSpending;
    }

    public CustomerResponse getCustomer() {
        return customer;
    }

    public Page<CustomerOrderResponse> getOrders() {
        return orders;
    }

    public Long getNonCancelledOrders() {
        return nonCancelledOrders;
    }

    public BigDecimal getLifetimeSpending() {
        return lifetimeSpending;
    }
}