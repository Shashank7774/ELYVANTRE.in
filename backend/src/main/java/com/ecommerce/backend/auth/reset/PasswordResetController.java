package com.ecommerce.backend.auth.reset;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ecommerce.backend.auth.reset.dto.ResetPasswordRequest;
import com.ecommerce.backend.auth.reset.dto.SendOtpRequest;
import com.ecommerce.backend.auth.reset.dto.VerifyOtpRequest;
import com.ecommerce.backend.auth.reset.dto.VerifyOtpResponse;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth/forgot-password")
public class PasswordResetController {

    private final PasswordResetService passwordResetService;

    public PasswordResetController(PasswordResetService passwordResetService) {
        this.passwordResetService = passwordResetService;
    }

    @PostMapping("/send-otp")
    public ResponseEntity<Map<String, String>> sendOtp(
            @Valid @RequestBody SendOtpRequest request
    ) {
        passwordResetService.sendOtp(request.email());
        return ResponseEntity.ok(Map.of(
                "message",
                "If an account exists with this email, a 6-digit OTP has been sent."
        ));
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<VerifyOtpResponse> verifyOtp(
            @Valid @RequestBody VerifyOtpRequest request
    ) {
        return ResponseEntity.ok(
                passwordResetService.verifyOtp(request.email(), request.otp())
        );
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request
    ) {
        passwordResetService.resetPassword(
                request.email(),
                request.resetToken(),
                request.newPassword()
        );
        return ResponseEntity.ok(Map.of(
                "message",
                "Your password has been reset successfully. You can now sign in."
        ));
    }
}
