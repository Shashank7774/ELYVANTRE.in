package com.ecommerce.backend.inventory.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record StockAdjustmentRequest(

        @NotNull @Min(0) Integer quantity,

        @NotNull String action,

        @Size(max = 500) String reason

) {
}