package com.ecommerce.backend.review.dto;

import java.time.OffsetDateTime;

import com.ecommerce.backend.review.ReviewStatus;

public record ReviewResponse(
        Long id,
        Long productId,
        String customerName,
        Integer rating,
        String title,
        String comment,
        String imageUrl,
        boolean verifiedPurchase,
        ReviewStatus status,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt) {
}