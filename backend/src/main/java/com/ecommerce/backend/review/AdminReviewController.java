package com.ecommerce.backend.review;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import com.ecommerce.backend.review.dto.ReviewResponse;
import com.ecommerce.backend.review.dto.UpdateReviewStatusRequest;

@RestController
@RequestMapping("/api/admin/reviews")
public class AdminReviewController {

    private final ReviewService reviewService;

    public AdminReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    // ADMIN: GET ALL REVIEWS OR FILTER BY STATUS

    @GetMapping
    public Page<ReviewResponse> getReviews(
            @RequestParam(required = false) ReviewStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid pagination values.");
        }

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(Sort.Direction.DESC, "createdAt"));

        return reviewService.getAdminReviews(
                status,
                pageable);
    }

    // ADMIN: APPROVE OR REJECT REVIEW

    @PatchMapping("/{reviewId}/status")
    public ReviewResponse updateStatus(
            @PathVariable Long reviewId,
            @RequestBody UpdateReviewStatusRequest request) {
        return reviewService.moderate(
                reviewId,
                request.status());
    }

    // ADMIN: DELETE REVIEW

    @DeleteMapping("/{reviewId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @PathVariable Long reviewId) {
        reviewService.adminDelete(reviewId);
    }
}