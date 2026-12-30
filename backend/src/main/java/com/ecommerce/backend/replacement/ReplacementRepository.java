
package com.ecommerce.backend.replacement;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

public interface ReplacementRepository
        extends JpaRepository<ReplacementRequest, Long> {

    Page<ReplacementRequest> findAllByOrderByRequestedAtDesc(
            Pageable pageable);

    Page<ReplacementRequest> findByReturnRequest_Order_User_EmailIgnoreCaseOrderByRequestedAtDesc(
            String email,
            Pageable pageable);

    boolean existsByReturnRequest_Id(Long returnRequestId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
                SELECT DISTINCT r
                FROM ReplacementRequest r
                LEFT JOIN FETCH r.items
                WHERE r.id = :replacementId
            """)
    Optional<ReplacementRequest> findByIdForUpdate(
            @Param("replacementId") Long replacementId);
}
