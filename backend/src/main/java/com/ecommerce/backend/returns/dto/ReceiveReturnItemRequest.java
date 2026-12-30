
package com.ecommerce.backend.returns.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record ReceiveReturnItemRequest(

                @NotNull(message = "Product ID is required.") Long productId,

                @NotNull(message = "Received quantity is required.") @Min(value = 1, message = "Received quantity must be at least 1.") Integer receivedQuantity,

                @NotNull(message = "Saleable quantity is required.") @Min(value = 0, message = "Saleable quantity cannot be negative.") Integer saleableQuantity

) {
}
