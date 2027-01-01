package com.ecommerce.backend.review;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.ecommerce.backend.order.OrderRepository;
import com.ecommerce.backend.order.OrderStatus;
import com.ecommerce.backend.product.Product;
import com.ecommerce.backend.product.ProductRepository;
import com.ecommerce.backend.review.dto.CreateReviewRequest;
import com.ecommerce.backend.review.dto.ReviewResponse;
import com.ecommerce.backend.review.dto.ReviewSummaryResponse;
import com.ecommerce.backend.review.dto.UpdateReviewRequest;
import com.ecommerce.backend.user.User;
import com.ecommerce.backend.user.UserRepository;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;

    public ReviewService(
            ReviewRepository reviewRepository,
            ProductRepository productRepository,
            UserRepository userRepository,
            OrderRepository orderRepository) {
        this.reviewRepository = reviewRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
    }

    // ==========================================
    // PUBLIC: GET APPROVED PRODUCT REVIEWS
    // ==========================================

    @Transactional(readOnly = true)
    public Page<ReviewResponse> getApprovedReviews(
            Long productId,
            Pageable pageable) {
        if (!productRepository.existsById(productId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Product not found.");
        }

        return reviewRepository
                .findByProductIdAndStatus(
                        productId,
                        ReviewStatus.APPROVED,
                        pageable)
                .map(this::toResponse);
    }

    // ==========================================
    // PUBLIC: GET RATING SUMMARY
    // ==========================================

    @Transactional(readOnly = true)
    public ReviewSummaryResponse getSummary(Long productId) {

        if (!productRepository.existsById(productId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Product not found.");
        }

        Map<Integer, Long> distribution = new LinkedHashMap<>();

        for (int star = 5; star >= 1; star--) {
            distribution.put(
                    star,
                    reviewRepository.countByProductAndStatusAndRating(
                            productId,
                            ReviewStatus.APPROVED,
                            star));
        }

        Double average = reviewRepository.averageRating(
                productId,
                ReviewStatus.APPROVED);

        long count = reviewRepository.countByProductIdAndStatus(
                productId,
                ReviewStatus.APPROVED);

        Map<String, Long> fitDistribution = new LinkedHashMap<>();
        for (String fitKey : new String[] { "RUNS_SMALL", "TRUE_TO_SIZE", "RUNS_LARGE" }) {
            fitDistribution.put(
                    fitKey,
                    reviewRepository.countByProductAndStatusAndFitFeedback(
                            productId,
                            ReviewStatus.APPROVED,
                            fitKey));
        }

        return new ReviewSummaryResponse(
                productId,
                average == null ? 0.0 : average,
                count,
                distribution,
                fitDistribution);
    }

    // ==========================================
    // CUSTOMER: CREATE REVIEW
    // ==========================================

    @Transactional
    public ReviewResponse create(
            String email,
            CreateReviewRequest request) {
        validateReview(
                request.rating(),
                request.title(),
                request.comment());

        if (request.productId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Product is required.");
        }

        User user = findUser(email);

        Product product = productRepository
                .findById(request.productId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Product not found."));

        boolean purchasedAndDelivered = orderRepository.existsDeliveredPurchase(
                user.getId(),
                product.getId(),
                OrderStatus.DELIVERED);

        if (!purchasedAndDelivered) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only customers with a delivered order for this product can submit a review.");
        }

        if (reviewRepository.existsByProductIdAndUserId(
                product.getId(),
                user.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "You have already reviewed this product. You can edit your existing review.");
        }

        Review review = new Review(
                product,
                user,
                request.rating(),
                cleanTitle(request.title()),
                request.comment().trim());
        review.setImageUrl(cleanImageUrl(request.imageUrl()));
        review.setFitFeedback(cleanFitFeedback(request.fitFeedback()));

        return toResponse(reviewRepository.save(review));
    }

    // ==========================================
    // CUSTOMER: UPDATE OWN REVIEW
    // ==========================================

    @Transactional
    public ReviewResponse update(
            String email,
            Long reviewId,
            UpdateReviewRequest request) {
        validateReview(
                request.rating(),
                request.title(),
                request.comment());

        User user = findUser(email);

        Review review = reviewRepository
                .findByIdAndUserId(reviewId, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Review not found."));

        review.update(
                request.rating(),
                cleanTitle(request.title()),
                request.comment().trim());
        if (request.imageUrl() != null) {
            review.setImageUrl(cleanImageUrl(request.imageUrl()));
        }
        if (request.fitFeedback() != null) {
            review.setFitFeedback(cleanFitFeedback(request.fitFeedback()));
        }

        refreshProductRating(review.getProduct());

        return toResponse(review);
    }

    // ==========================================
    // CUSTOMER: DELETE OWN REVIEW
    // ==========================================

    @Transactional
    public void deleteOwn(
            String email,
            Long reviewId) {
        User user = findUser(email);

        Review review = reviewRepository
                .findByIdAndUserId(reviewId, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Review not found."));

        Product product = review.getProduct();

        reviewRepository.delete(review);
        reviewRepository.flush();

        refreshProductRating(product);
    }

    // ==========================================
    // ADMIN: GET REVIEWS
    // ==========================================

    @Transactional(readOnly = true)
    public Page<ReviewResponse> getAdminReviews(
            ReviewStatus status,
            Pageable pageable) {
        Page<Review> page;

        if (status == null) {
            page = reviewRepository.findAll(pageable);
        } else {
            page = reviewRepository.findByStatus(
                    status,
                    pageable);
        }

        return page.map(this::toResponse);
    }

    // ==========================================
    // ADMIN: APPROVE / REJECT
    // ==========================================

    @Transactional
    public ReviewResponse moderate(
            Long reviewId,
            ReviewStatus status) {
        if (status == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Review status is required.");
        }

        Review review = reviewRepository
                .findById(reviewId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Review not found."));

        review.setStatus(status);

        refreshProductRating(review.getProduct());

        return toResponse(review);
    }

    // ==========================================
    // ADMIN: DELETE REVIEW
    // ==========================================

    @Transactional
    public void adminDelete(Long reviewId) {

        Review review = reviewRepository
                .findById(reviewId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Review not found."));

        Product product = review.getProduct();

        reviewRepository.delete(review);
        reviewRepository.flush();

        refreshProductRating(product);
    }

    // ==========================================
    // FIND AUTHENTICATED USER
    // ==========================================

    private User findUser(String email) {

        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User session is invalid.");
        }

        return userRepository
                .findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User session is invalid."));
    }

    // ==========================================
    // VALIDATION
    // ==========================================

    private void validateReview(
            Integer rating,
            String title,
            String comment) {
        if (rating == null || rating < 1 || rating > 5) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Rating must be between 1 and 5.");
        }

        if (comment == null ||
                comment.trim().length() < 5 ||
                comment.trim().length() > 2000) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Review must contain 5 to 2000 characters.");
        }

        if (title != null && title.trim().length() > 120) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Review title cannot exceed 120 characters.");
        }
    }

    private String cleanTitle(String title) {
        return title == null || title.isBlank()
                ? null
                : title.trim();
    }

    private String cleanImageUrl(String imageUrl) {
        if (imageUrl == null || imageUrl.isBlank()) {
            return null;
        }
        String trimmed = imageUrl.trim();
        if (trimmed.length() > 500) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Review image URL cannot exceed 500 characters.");
        }
        if (!(trimmed.startsWith("https://")
                || trimmed.startsWith("http://")
                || trimmed.startsWith("/uploads/"))) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Review image URL must be an http(s) URL or /uploads/ path.");
        }
        return trimmed;
    }

    private String cleanFitFeedback(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String normalized = value.trim().toUpperCase();
        return switch (normalized) {
            case "RUNS_SMALL", "TRUE_TO_SIZE", "RUNS_LARGE" -> normalized;
            default -> null;
        };
    }

    // ==========================================
    // UPDATE PRODUCT RATING
    // ==========================================

    private void refreshProductRating(Product product) {

        Double average = reviewRepository.averageRating(
                product.getId(),
                ReviewStatus.APPROVED);

        long count = reviewRepository.countByProductIdAndStatus(
                product.getId(),
                ReviewStatus.APPROVED);

        product.setRating(
                BigDecimal.valueOf(
                        average == null ? 0.0 : average).setScale(2, RoundingMode.HALF_UP));

        product.setReviews(Math.toIntExact(count));

        productRepository.save(product);
    }

    // ==========================================
    // ENTITY TO RESPONSE
    // ==========================================

    private ReviewResponse toResponse(Review review) {

        String customerName = review.getUser().getFirstName();

        if (review.getUser().getLastName() != null &&
                !review.getUser().getLastName().isBlank()) {
            customerName += " " +
                    review.getUser().getLastName().charAt(0) + ".";
        }

        return new ReviewResponse(
                review.getId(),
                review.getProduct().getId(),
                customerName,
                review.getRating(),
                review.getTitle(),
                review.getComment(),
                review.getImageUrl(),
                review.getFitFeedback(),
                review.isVerifiedPurchase(),
                review.getStatus(),
                review.getCreatedAt(),
                review.getUpdatedAt());
    }
}