
package com.ecommerce.backend.replacement.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Min;

public record ReplacementItemRequest(
        @NotNull(message = "Product ID is required.") Long productId,

        @NotNull(message = "Replacement quantity is required.") @Min(value = 1, message = "Quantity must be at least 1.") Integer quantity) {
}
