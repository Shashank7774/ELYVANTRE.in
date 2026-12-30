package com.ecommerce.backend.product.variant.dto;

import java.math.BigDecimal;

public record ProductVariantResponse(
        Long id,
        Long productId,
        String sku,
        String size,
        String color,
        Integer stock,
        BigDecimal priceOverride,
        Boolean active
) {}
