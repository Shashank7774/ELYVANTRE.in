package com.ecommerce.backend.purchaseorder.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

public record CreatePurchaseOrderRequest(

        @NotNull Long supplierId,

        @NotEmpty List<@Valid PurchaseOrderItemRequest> items,

        @DecimalMin("0.00") BigDecimal paidAmount,

        LocalDate expectedDeliveryDate,

        @Size(max = 1000) String notes

) {
}