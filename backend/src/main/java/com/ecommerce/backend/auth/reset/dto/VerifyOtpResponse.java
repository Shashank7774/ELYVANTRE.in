package com.ecommerce.backend.auth.reset.dto;

public record VerifyOtpResponse(
        String resetToken,
        String message
) {
}
