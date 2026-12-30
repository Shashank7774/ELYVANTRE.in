package com.ecommerce.backend.coupon.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.*;

public record ValidateCouponRequest(

                @NotBlank @Size(max = 50) String code,

                @NotNull @DecimalMin("0.01") BigDecimal cartSubtotal

) {
}