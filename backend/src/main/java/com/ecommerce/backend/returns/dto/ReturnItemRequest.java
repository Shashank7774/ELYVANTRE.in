
package com.ecommerce.backend.returns.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record ReturnItemRequest(
        @NotNull Long productId,
        @NotNull @Min(1) Integer quantity) {
}
