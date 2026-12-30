
package com.ecommerce.backend.returns;


import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReturnRepository
        extends JpaRepository<ReturnRequest, Long> {

            @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT DISTINCT r
            FROM ReturnRequest r
            LEFT JOIN FETCH r.items
            WHERE r.id = :returnId
            """)
    Optional<ReturnRequest> findByIdForUpdate(
            @Param("returnId") Long returnId);

    Page<ReturnRequest> findAllByOrderByRequestedAtDesc(
            Pageable pageable);

        Page<ReturnRequest> findByOrder_User_EmailIgnoreCaseOrderByRequestedAtDesc(
                    String email,
                    Pageable pageable);

    boolean existsByOrderIdAndStatusIn(
            Long orderId,
            java.util.Collection<ReturnStatus> statuses);
}
