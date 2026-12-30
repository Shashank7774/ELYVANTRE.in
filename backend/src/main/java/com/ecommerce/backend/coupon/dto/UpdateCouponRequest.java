package com.ecommerce.backend.coupon.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.ecommerce.backend.coupon.CouponType;

import jakarta.validation.constraints.*;

public record UpdateCouponRequest(

                @NotBlank @Size(max = 50) @Pattern(regexp = "^[A-Za-z0-9_-]+$") String code,

                @Size(max = 500) String description,

                @NotNull CouponType type,

                @NotNull @DecimalMin("0.01") BigDecimal discountValue,

                @DecimalMin("0.00") BigDecimal maximumDiscount,

                @NotNull @DecimalMin("0.00") BigDecimal minimumOrderAmount,

                @NotNull @Min(1) Integer totalUsageLimit,

                @NotNull @Min(1) Integer perCustomerUsageLimit,

                @NotNull LocalDateTime startAt,

                @NotNull LocalDateTime expiresAt,

                @NotNull Boolean active

) {
}