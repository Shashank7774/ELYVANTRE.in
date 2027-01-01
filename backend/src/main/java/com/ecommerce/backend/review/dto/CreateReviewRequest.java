package com.ecommerce.backend.review.dto;

public record CreateReviewRequest(
        Long productId,
        Integer rating,
        String title,
        String comment,
        String imageUrl,
        String fitFeedback) {
}