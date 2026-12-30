package com.ecommerce.backend.purchaseorder.dto;

import java.math.BigDecimal;

public record PurchaseOrderItemResponse(
        Long id,
        Long productId,
        String productName,
        Integer quantity,
        BigDecimal unitCost,
        BigDecimal lineTotal) {
}