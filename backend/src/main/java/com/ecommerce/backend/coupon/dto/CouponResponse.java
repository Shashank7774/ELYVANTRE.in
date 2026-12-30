package com.ecommerce.backend.coupon.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.ecommerce.backend.coupon.CouponType;

public record CouponResponse(

                Long id,
                String code,
                String description,
                CouponType type,
                BigDecimal discountValue,
                BigDecimal maximumDiscount,
                BigDecimal minimumOrderAmount,
                Integer totalUsageLimit,
                Integer perCustomerUsageLimit,
                Integer usedCount,
                LocalDateTime startAt,
                LocalDateTime expiresAt,
                boolean active,
                LocalDateTime createdAt,
                LocalDateTime updatedAt

) {
}