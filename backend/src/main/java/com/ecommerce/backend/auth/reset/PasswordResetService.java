package com.ecommerce.backend.auth.reset;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.ecommerce.backend.auth.reset.dto.VerifyOtpResponse;
import com.ecommerce.backend.user.User;
import com.ecommerce.backend.user.UserRepository;

@Service
public class PasswordResetService {

    private static final int OTP_EXPIRY_MINUTES = 10;
    private static final int RESET_TOKEN_EXPIRY_MINUTES = 10;
    private static final int RESEND_COOLDOWN_SECONDS = 60;
    private static final int MAX_ATTEMPTS = 5;

    private final SecureRandom secureRandom = new SecureRandom();
    private final UserRepository userRepository;
    private final PasswordResetOtpRepository otpRepository;
    private final PasswordEncoder passwordEncoder;
    private final BrevoEmailService brevoEmailService;

    public PasswordResetService(
            UserRepository userRepository,
            PasswordResetOtpRepository otpRepository,
            PasswordEncoder passwordEncoder,
            BrevoEmailService brevoEmailService
    ) {
        this.userRepository = userRepository;
        this.otpRepository = otpRepository;
        this.passwordEncoder = passwordEncoder;
        this.brevoEmailService = brevoEmailService;
    }

    @Transactional
    public void sendOtp(String rawEmail) {
        String email = normalizeEmail(rawEmail);

        // Enforce 60-second resend cooldown per email
        otpRepository.findTopByEmailAndUsedFalseOrderByCreatedAtDesc(email)
                .ifPresent(latest -> {
                    long elapsed = Duration.between(latest.getCreatedAt(), OffsetDateTime.now()).getSeconds();
                    if (elapsed < RESEND_COOLDOWN_SECONDS) {
                        long wait = RESEND_COOLDOWN_SECONDS - Math.max(0, elapsed);
                        throw new ResponseStatusException(
                                HttpStatus.TOO_MANY_REQUESTS,
                                "Please wait " + wait + " seconds before requesting a new OTP."
                        );
                    }
                });

        // Always succeed generically if account doesn't exist (prevents email enumeration)
        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null || !user.isEnabled()) {
            return;
        }

        // Invalidate any previous active OTPs for this email
        invalidateActiveOtps(email);

        String otp = String.format("%06d", secureRandom.nextInt(1_000_000));

        PasswordResetOtp record = new PasswordResetOtp();
        record.setEmail(email);
        record.setOtpHash(passwordEncoder.encode(otp));
        record.setExpiresAt(OffsetDateTime.now().plusMinutes(OTP_EXPIRY_MINUTES));
        otpRepository.save(record);

        brevoEmailService.sendPasswordResetOtp(email, user.getFirstName(), otp);
    }

    @Transactional
    public VerifyOtpResponse verifyOtp(String rawEmail, String rawOtp) {
        String email = normalizeEmail(rawEmail);
        String otp = rawOtp == null ? "" : rawOtp.trim();

        PasswordResetOtp record = otpRepository
                .findTopByEmailAndUsedFalseOrderByCreatedAtDesc(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "No active OTP found. Please request a new code."
                ));

        if (record.isOtpVerified()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This OTP has already been verified. Please set your new password or request a new code."
            );
        }

        if (record.getExpiresAt().isBefore(OffsetDateTime.now())) {
            record.setUsed(true);
            otpRepository.save(record);
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This OTP has expired. Please request a new code."
            );
        }

        if (record.getAttempts() >= MAX_ATTEMPTS) {
            record.setUsed(true);
            otpRepository.save(record);
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Too many invalid attempts. Please request a new OTP."
            );
        }

        if (!passwordEncoder.matches(otp, record.getOtpHash())) {
            record.setAttempts(record.getAttempts() + 1);
            if (record.getAttempts() >= MAX_ATTEMPTS) {
                record.setUsed(true);
            }
            otpRepository.save(record);
            int remaining = Math.max(0, MAX_ATTEMPTS - record.getAttempts());
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    remaining > 0
                            ? "Invalid OTP. " + remaining + " attempt" + (remaining == 1 ? "" : "s") + " left."
                            : "Too many invalid attempts. Please request a new OTP."
            );
        }

        byte[] tokenBytes = new byte[32];
        secureRandom.nextBytes(tokenBytes);
        String rawResetToken = Base64.getUrlEncoder().withoutPadding().encodeToString(tokenBytes);

        record.setOtpVerified(true);
        record.setResetTokenHash(passwordEncoder.encode(rawResetToken));
        record.setResetTokenExpiresAt(OffsetDateTime.now().plusMinutes(RESET_TOKEN_EXPIRY_MINUTES));
        otpRepository.save(record);

        return new VerifyOtpResponse(rawResetToken, "OTP verified successfully.");
    }

    @Transactional
    public void resetPassword(String rawEmail, String rawResetToken, String newPassword) {
        String email = normalizeEmail(rawEmail);

        PasswordResetOtp record = otpRepository
                .findTopByEmailAndUsedFalseOrderByCreatedAtDesc(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Reset session not found or expired. Please start again."
                ));

        if (!record.isOtpVerified()
                || record.getResetTokenHash() == null
                || record.getResetTokenExpiresAt() == null
                || record.getResetTokenExpiresAt().isBefore(OffsetDateTime.now())) {
            record.setUsed(true);
            otpRepository.save(record);
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Reset session expired. Please request a new OTP."
            );
        }

        if (!passwordEncoder.matches(rawResetToken, record.getResetTokenHash())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid reset token. Please verify OTP again."
            );
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Account not found."
                ));

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        invalidateActiveOtps(email);
    }

    private void invalidateActiveOtps(String email) {
        List<PasswordResetOtp> active = otpRepository.findByEmailAndUsedFalse(email);
        for (PasswordResetOtp item : active) {
            item.setUsed(true);
        }
        if (!active.isEmpty()) {
            otpRepository.saveAll(active);
        }
    }

    private String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase();
    }
}
