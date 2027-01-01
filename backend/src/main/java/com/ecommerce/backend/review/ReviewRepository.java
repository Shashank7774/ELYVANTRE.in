package com.ecommerce.backend.review;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReviewRepository
        extends JpaRepository<Review, Long> {

    boolean existsByProductIdAndUserId(
            Long productId,
            Long userId);

    Optional<Review> findByIdAndUserId(
            Long id,
            Long userId);

    Page<Review> findByProductIdAndStatus(
            Long productId,
            ReviewStatus status,
            Pageable pageable);

    Page<Review> findByStatus(
            ReviewStatus status,
            Pageable pageable);

    @Query("""
            SELECT COALESCE(AVG(r.rating), 0)
            FROM Review r
            WHERE r.product.id = :productId
              AND r.status = :status
            """)
    Double averageRating(
            @Param("productId") Long productId,
            @Param("status") ReviewStatus status);

    long countByProductIdAndStatus(
            Long productId,
            ReviewStatus status);

    @Query("""
            SELECT COUNT(r)
            FROM Review r
            WHERE r.product.id = :productId
              AND r.status = :status
              AND r.rating = :rating
            """)
    long countByProductAndStatusAndRating(
            @Param("productId") Long productId,
            @Param("status") ReviewStatus status,
            @Param("rating") Integer rating);

    @Query("""
            SELECT COUNT(r)
            FROM Review r
            WHERE r.product.id = :productId
              AND r.status = :status
              AND r.fitFeedback = :fitFeedback
            """)
    long countByProductAndStatusAndFitFeedback(
            @Param("productId") Long productId,
            @Param("status") ReviewStatus status,
            @Param("fitFeedback") String fitFeedback);
}