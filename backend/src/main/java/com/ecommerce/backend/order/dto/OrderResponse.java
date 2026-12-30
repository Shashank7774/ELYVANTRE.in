
package com.ecommerce.backend.order.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

import com.ecommerce.backend.order.OrderStatus;
import com.ecommerce.backend.order.PaymentMethod;

public record OrderResponse(

                Long id,
                String orderNumber,
                String firstName,
                String lastName,
                String email,
                String phone,
                String address,
                String city,
                String state,
                String pincode,

                BigDecimal subtotal,
                BigDecimal deliveryCharge,
                BigDecimal total,

                // Coupon details belong to the complete order
                String couponCode,
                BigDecimal discountAmount,

                PaymentMethod paymentMethod,
                OrderStatus status,
                OffsetDateTime createdAt,
                String trackingId,
                OffsetDateTime deliveredAt,

                List<OrderItemResponse> items

) {

        public record OrderItemResponse(

                        Long productId,
                        String productName,
                        String productSlug,
                        String productImageUrl,
                        Long variantId,
                        String variantSku,
                        String variantSize,
                        String variantColor,
                        BigDecimal unitPrice,
                        Integer quantity,
                        BigDecimal lineTotal

        ) {
        }
}
