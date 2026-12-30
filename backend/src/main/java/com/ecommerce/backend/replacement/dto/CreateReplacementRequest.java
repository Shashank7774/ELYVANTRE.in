
package com.ecommerce.backend.replacement.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateReplacementRequest(
        @NotNull(message = "Return request ID is required.") Long returnRequestId,

        @Size(max = 1000, message = "Reason cannot exceed 1000 characters.") String reason,

        @NotEmpty(message = "Select at least one product.") List<@Valid ReplacementItemRequest> items) {
}
