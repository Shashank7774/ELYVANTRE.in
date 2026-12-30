package com.ecommerce.backend.inventory.dto;

import java.math.BigDecimal;

public record InventoryProductResponse(
        Long id,
        String name,
        String brand,
        String category,
        BigDecimal price,
        String imageUrl,
        Integer stock,
        String stockStatus,
        boolean hasVariants,
        String gender,
        String ageGroup,
        String subcategory,
        String audience,
        String audienceLabel) {
}
