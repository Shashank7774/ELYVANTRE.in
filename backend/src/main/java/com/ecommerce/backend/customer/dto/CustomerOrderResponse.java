package com.ecommerce.backend.customer.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

import com.ecommerce.backend.order.Order;
import com.ecommerce.backend.order.OrderStatus;
import com.ecommerce.backend.order.PaymentMethod;

public class CustomerOrderResponse {

    private Long id;
    private String orderNumber;
    private BigDecimal total;
    private OrderStatus status;
    private PaymentMethod paymentMethod;
    private OffsetDateTime createdAt;

    public CustomerOrderResponse(Order order) {
        this.id = order.getId();
        this.orderNumber = order.getOrderNumber();
        this.total = order.getTotal();
        this.status = order.getStatus();
        this.paymentMethod = order.getPaymentMethod();
        this.createdAt = order.getCreatedAt();
    }

    public Long getId() {
        return id;
    }

    public String getOrderNumber() {
        return orderNumber;
    }

    public BigDecimal getTotal() {
        return total;
    }

    public OrderStatus getStatus() {
        return status;
    }

    public PaymentMethod getPaymentMethod() {
        return paymentMethod;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }
}