package com.ecommerce.backend.returns.dto;

import jakarta.validation.constraints.Size;

public record RejectReturnRequest(
        @Size(max = 500) String adminNote) {
}