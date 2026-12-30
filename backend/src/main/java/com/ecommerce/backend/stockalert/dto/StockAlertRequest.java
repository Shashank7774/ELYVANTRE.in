package com.ecommerce.backend.stockalert.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record StockAlertRequest(
        @NotNull(message = "Product ID is required")
        Long productId,

        Long variantId,

        @Size(max = 40)
        String size,

        @Size(max = 60)
        String color,

        @NotBlank(message = "Email is required")
        @Email(message = "Enter a valid email address")
        @Size(max = 255)
        String email
) {
}
