
package com.ecommerce.backend.replacement.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DispatchReplacementRequest(
        @NotBlank(message = "Courier name is required.") @Size(max = 100) String courierName,

        @NotBlank(message = "Tracking number is required.") @Size(max = 100) String trackingNumber,

        @Size(max = 1000) String trackingUrl) {
}
