package com.ecommerce.backend.admin.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record CreateAdminProductRequest(

        @NotBlank(message = "Product name is required")
        @Size(
                max = 200,
                message = "Product name must not exceed 200 characters"
        )
        String name,

        @NotBlank(message = "Product slug is required")
        @Size(
                max = 150,
                message = "Product slug must not exceed 150 characters"
        )
        String slug,

        @NotBlank(message = "Brand is required")
        @Size(
                max = 150,
                message = "Brand must not exceed 150 characters"
        )
        String brand,

        @NotBlank(message = "Category is required")
        @Size(
                max = 50,
                message = "Category must not exceed 50 characters"
        )
        String category,

        @NotNull(message = "Price is required")
        @DecimalMin(
                value = "0.00",
                message = "Price must be zero or greater"
        )
        BigDecimal price,

        @NotNull(message = "Original price is required")
        @DecimalMin(
                value = "0.00",
                message = "Original price must be zero or greater"
        )
        BigDecimal originalPrice,

        @Size(
                max = 500,
                message = "Image URL must not exceed 500 characters"
        )
        String imageUrl,

        @Size(
                max = 100,
                message = "Badge must not exceed 100 characters"
        )
        String badge,

        @NotNull(message = "Stock is required")
        @PositiveOrZero(
                message = "Stock must be zero or greater"
        )
        Integer stock,

        @Size(max = 30, message = "Gender must not exceed 30 characters")
        String gender,

        @Size(max = 30, message = "Age group must not exceed 30 characters")
        String ageGroup,

        @Size(max = 80, message = "Subcategory must not exceed 80 characters")
        String subcategory,

        @Size(max = 2000, message = "Description must not exceed 2000 characters")
        String description,

        @Size(max = 200, message = "Fabric must not exceed 200 characters")
        String fabric,

        @Size(max = 100, message = "Fit must not exceed 100 characters")
        String fit,

        @Size(max = 300, message = "Wash care must not exceed 300 characters")
        String washCare,

        @Size(max = 120, message = "Occasion must not exceed 120 characters")
        String occasion,

        @Size(max = 200, message = "Model info must not exceed 200 characters")
        String modelInfo
) {
}