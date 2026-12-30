package com.ecommerce.backend.review;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import com.ecommerce.backend.review.dto.CreateReviewRequest;
import com.ecommerce.backend.review.dto.ReviewResponse;
import com.ecommerce.backend.review.dto.ReviewSummaryResponse;
import com.ecommerce.backend.review.dto.UpdateReviewRequest;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    // PUBLIC: GET PRODUCT REVIEWS

    @GetMapping("/product/{productId}")
    public Page<ReviewResponse> getProductReviews(
            @PathVariable Long productId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return reviewService.getApprovedReviews(
                productId,
                safePage(page, size));
    }

    // PUBLIC: GET PRODUCT RATING SUMMARY

    @GetMapping("/product/{productId}/summary")
    public ReviewSummaryResponse getSummary(
            @PathVariable Long productId) {
        return reviewService.getSummary(productId);
    }

    // CUSTOMER: CREATE REVIEW

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewResponse create(
            @RequestBody CreateReviewRequest request,
            Authentication authentication) {
        return reviewService.create(
                authentication.getName(),
                request);
    }

    // CUSTOMER: UPDATE OWN REVIEW

    @PutMapping("/{reviewId}")
    public ReviewResponse update(
            @PathVariable Long reviewId,
            @RequestBody UpdateReviewRequest request,
            Authentication authentication) {
        return reviewService.update(
                authentication.getName(),
                reviewId,
                request);
    }

    // CUSTOMER: DELETE OWN REVIEW

    @DeleteMapping("/{reviewId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @PathVariable Long reviewId,
            Authentication authentication) {
        reviewService.deleteOwn(
                authentication.getName(),
                reviewId);
    }

    private Pageable safePage(int page, int size) {

        if (page < 0 || size < 1 || size > 50) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid pagination values.");
        }

        return PageRequest.of(
                page,
                size,
                Sort.by(Sort.Direction.DESC, "createdAt"));
    }
}