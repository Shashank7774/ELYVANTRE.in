package com.ecommerce.backend.purchaseorder;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

public interface PurchaseOrderRepository
        extends JpaRepository<PurchaseOrder, Long> {

    @Query(value = """
            SELECT DISTINCT po FROM PurchaseOrder po
            JOIN FETCH po.supplier
            LEFT JOIN FETCH po.items
            """, countQuery = """
            SELECT COUNT(po) FROM PurchaseOrder po
            """)
    Page<PurchaseOrder> findAllWithDetails(Pageable pageable);

    @Query("""
                SELECT DISTINCT po FROM PurchaseOrder po
                JOIN FETCH po.supplier
                LEFT JOIN FETCH po.items
                WHERE po.id = :id
            """)
    java.util.Optional<PurchaseOrder> findDetailsById(
            @Param("id") Long id);
}