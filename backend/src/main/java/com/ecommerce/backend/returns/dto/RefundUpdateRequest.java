
package com.ecommerce.backend.returns.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RefundUpdateRequest(
        @NotNull @DecimalMin("0.00") BigDecimal refundAmount,

        @Size(max = 500) String adminNote) {
}
