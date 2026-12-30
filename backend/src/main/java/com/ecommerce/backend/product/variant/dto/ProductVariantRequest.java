package com.ecommerce.backend.product.variant.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ProductVariantRequest(
        @NotBlank @Size(max = 80) String sku,
        @NotBlank @Size(max = 40) String size,
        @NotBlank @Size(max = 60) String color,
        @NotNull @Min(0) Integer stock,
        @DecimalMin(value = "0.0", inclusive = false) BigDecimal priceOverride,
        Boolean active
) {}
