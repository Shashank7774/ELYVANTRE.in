package com.ecommerce.backend.review.dto;

import java.util.Map;

public record ReviewSummaryResponse(
        Long productId,
        double averageRating,
        long totalReviews,
        Map<Integer, Long> ratingDistribution,
        Map<String, Long> fitDistribution) {
}