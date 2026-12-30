package com.ecommerce.backend.inventory;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InventoryMovementRepository
        extends JpaRepository<InventoryMovement, Long> {

    Page<InventoryMovement> findAllByOrderByCreatedAtDesc(
            Pageable pageable);

    Page<InventoryMovement> findByProductIdOrderByCreatedAtDesc(
            Long productId,
            Pageable pageable);
}