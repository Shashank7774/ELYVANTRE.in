
package com.ecommerce.backend.returns.dto;

import java.util.List;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

public record CreateReturnRequest(
        @NotNull Long orderId,

        @NotBlank @Size(max = 500) String reason,

        @NotEmpty List<@Valid ReturnItemRequest> items) {
}
