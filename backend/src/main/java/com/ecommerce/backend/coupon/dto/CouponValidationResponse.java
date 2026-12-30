package com.ecommerce.backend.coupon.dto;

import java.math.BigDecimal;

public record CouponValidationResponse(

                boolean valid,
                String code,
                String message,
                BigDecimal cartSubtotal,
                BigDecimal discountAmount,
                BigDecimal payableAmount

) {
}