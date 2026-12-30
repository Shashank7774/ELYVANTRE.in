package com.ecommerce.backend.stockalert.dto;

import java.time.OffsetDateTime;

public record StockAlertResponse(
        Long id,
        Long productId,
        String productName,
        Long variantId,
        String size,
        String color,
        String email,
        boolean notified,
        OffsetDateTime createdAt
) {
}
