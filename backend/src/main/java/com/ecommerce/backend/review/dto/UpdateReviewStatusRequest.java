package com.ecommerce.backend.review.dto;

import com.ecommerce.backend.review.ReviewStatus;

public record UpdateReviewStatusRequest(
        ReviewStatus status) {
}