package com.ecommerce.backend.purchaseorder.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.*;

public record PurchaseOrderItemRequest(

        @NotNull Long productId,

        @NotNull @Min(1) Integer quantity,

        @NotNull @DecimalMin("0.01") BigDecimal unitCost

) {
}