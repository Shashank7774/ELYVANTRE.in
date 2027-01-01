package com.ecommerce.backend.review;

import java.time.OffsetDateTime;

import com.ecommerce.backend.product.Product;
import com.ecommerce.backend.user.User;

import jakarta.persistence.*;

@Entity
@Table(name = "product_reviews", uniqueConstraints = {
        @UniqueConstraint(name = "uk_product_review_user_product", columnNames = { "product_id", "user_id" })
}, indexes = {
        @Index(name = "idx_product_reviews_product_status", columnList = "product_id,status"),
        @Index(name = "idx_product_reviews_user", columnList = "user_id")
})
public class Review {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private Integer rating;

    @Column(length = 120)
    private String title;

    @Column(nullable = false, length = 2000)
    private String comment;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(name = "fit_feedback", length = 20)
    private String fitFeedback;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ReviewStatus status = ReviewStatus.PENDING;

    @Column(name = "verified_purchase", nullable = false)
    private boolean verifiedPurchase = true;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    protected Review() {
    }

    public Review(
            Product product,
            User user,
            Integer rating,
            String title,
            String comment) {
        this.product = product;
        this.user = user;
        this.rating = rating;
        this.title = title;
        this.comment = comment;
        this.status = ReviewStatus.PENDING;
        this.verifiedPurchase = true;
    }

    @PrePersist
    void onCreate() {
        OffsetDateTime now = OffsetDateTime.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = OffsetDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public Product getProduct() {
        return product;
    }

    public User getUser() {
        return user;
    }

    public Integer getRating() {
        return rating;
    }

    public String getTitle() {
        return title;
    }

    public String getComment() {
        return comment;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public String getFitFeedback() {
        return fitFeedback;
    }

    public void setFitFeedback(String fitFeedback) {
        this.fitFeedback = fitFeedback;
    }

    public ReviewStatus getStatus() {
        return status;
    }

    public boolean isVerifiedPurchase() {
        return verifiedPurchase;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public OffsetDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void update(
            Integer rating,
            String title,
            String comment) {
        this.rating = rating;
        this.title = title;
        this.comment = comment;

        // Edited reviews require fresh admin approval.
        this.status = ReviewStatus.PENDING;
    }

    public void setStatus(ReviewStatus status) {
        this.status = status;
    }
}