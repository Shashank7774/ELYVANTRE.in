package com.ecommerce.backend.cart.dto;

import java.math.BigDecimal;

public record CartItemResponse(
        String cartKey,
        Long productId,
        String slug,
        String name,
        String brand,
        String category,
        String gender,
        String ageGroup,
        String subcategory,
        BigDecimal price,
        BigDecimal originalPrice,
        BigDecimal rating,
        Integer reviews,
        String imageUrl,
        String badge,
        Integer productStock,
        Long variantId,
        String variantSku,
        String variantSize,
        String variantColor,
        Integer variantStock,
        BigDecimal variantPriceOverride,
        Boolean variantActive,
        Integer quantity
) {
}
