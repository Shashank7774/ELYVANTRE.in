package com.ecommerce.backend.stockalert;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface StockAlertRepository extends JpaRepository<StockAlert, Long> {

    boolean existsByProductIdAndVariantIdAndEmailIgnoreCaseAndNotifiedFalse(
            Long productId,
            Long variantId,
            String email
    );

    List<StockAlert> findByNotifiedFalseOrderByCreatedAtDesc();
}
