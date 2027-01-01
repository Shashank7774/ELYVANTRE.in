package com.ecommerce.backend.qa;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductQuestionRepository extends JpaRepository<ProductQuestion, Long> {

    List<ProductQuestion> findByProductIdAndPublishedTrueOrderByCreatedAtDesc(Long productId);

    List<ProductQuestion> findAllByOrderByPublishedAscCreatedAtDesc();
}
