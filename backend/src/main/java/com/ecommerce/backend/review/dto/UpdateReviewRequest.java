package com.ecommerce.backend.review.dto;

public record UpdateReviewRequest(
        Integer rating,
        String title,
        String comment,
        String imageUrl,
        String fitFeedback) {
}