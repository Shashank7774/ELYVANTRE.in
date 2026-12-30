package com.ecommerce.backend.purchaseorder.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import com.ecommerce.backend.purchaseorder.PaymentStatus;
import com.ecommerce.backend.purchaseorder.PurchaseOrderStatus;

public record PurchaseOrderResponse(
        Long id,
        String poNumber,
        Long supplierId,
        String supplierName,
        List<PurchaseOrderItemResponse> items,
        BigDecimal subtotal,
        BigDecimal grandTotal,
        BigDecimal paidAmount,
        BigDecimal balanceAmount,
        PurchaseOrderStatus status,
        PaymentStatus paymentStatus,
        LocalDate orderDate,
        LocalDate expectedDeliveryDate,
        LocalDate receivedDate,
        String notes,
        LocalDateTime createdAt) {
}