package com.ecommerce.backend.order;

import java.math.BigDecimal;
import java.util.Optional;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface OrderRepository
        extends JpaRepository<Order, Long> {

                @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("""
                        SELECT o
                        FROM Order o
                        WHERE o.orderNumber = :orderNumber
                          AND o.user.id = :userId
                        """)
        Optional<Order> findByOrderNumberAndUserIdForUpdate(
                        @Param("orderNumber") String orderNumber,
                        @Param("userId") Long userId);
    // ==========================================
    // Find Order By Order Number
    // ==========================================

    Optional<Order> findByOrderNumber(
            String orderNumber
    );

    Optional<Order> findByOrderNumberIgnoreCaseAndEmailIgnoreCase(
            String orderNumber,
            String email
    );

    // ==========================================
    // Find Order For Specific User
    // ==========================================

    Optional<Order> findByOrderNumberAndUserId(
            String orderNumber,
            Long userId
    );

    // ==========================================
    // Check Order Number
    // ==========================================

    boolean existsByOrderNumber(
            String orderNumber
    );

    // ==========================================
    // Customer Orders
    // ==========================================

    Page<Order> findByUserIdOrderByCreatedAtDesc(
            Long userId,
            Pageable pageable
    );

    // ==========================================
    // Total Revenue
    // ==========================================
    //
    // Cancelled orders are excluded from revenue.
    //
    // COALESCE prevents null when there are
    // no matching orders.
    //
    // ==========================================

    @Query("""
            SELECT COALESCE(SUM(o.total), 0)
            FROM Order o
            WHERE o.status <> com.ecommerce.backend.order.OrderStatus.CANCELLED
            """)
    BigDecimal calculateTotalRevenue();

    // ==========================================
    // Count By Status
    // ==========================================

    long countByUserIdAndStatusNot(
                    Long userId,
                    OrderStatus status);

    @Query("""
                    SELECT COALESCE(SUM(o.total), 0)
                    FROM Order o
                    WHERE o.user.id = :userId
                      AND o.status <> :excludedStatus
                    """)
    BigDecimal calculateCustomerSpending(
                    @Param("userId") Long userId,
                    @Param("excludedStatus") OrderStatus excludedStatus);

    long countByStatus(
            OrderStatus status
    );

    @Query("""
                    SELECT CASE WHEN COUNT(o) > 0 THEN true ELSE false END
                    FROM Order o
                    JOIN o.items item
                    WHERE o.user.id = :userId
                      AND o.status = :status
                      AND item.productId = :productId
                    """)
    boolean existsDeliveredPurchase(
                    @Param("userId") Long userId,
                    @Param("productId") Long productId,
                    @Param("status") OrderStatus status);

    // ==========================================
// Sales Analytics
// ==========================================

    // ==========================================
    // Sales Analytics
    // ==========================================

    @Query(value = """
                    SELECT
                        DATE_TRUNC(CAST(:period AS text), created_at) AS period,
                        COALESCE(SUM(total), 0) AS revenue,
                        COUNT(*) AS order_count
                    FROM orders
                    WHERE status <> 'CANCELLED'
                      AND created_at >= :startDate
                    GROUP BY 1
                    ORDER BY 1 ASC
                    """, nativeQuery = true)
    List<SalesAnalyticsProjection> getSalesAnalytics(
                    @Param("period") String period,
                    @Param("startDate") java.time.OffsetDateTime startDate);

    @Query("""
            SELECT COALESCE(SUM(o.total), 0)
            FROM Order o
            WHERE o.status <> com.ecommerce.backend.order.OrderStatus.CANCELLED
              AND o.createdAt >= :startDate
              AND o.createdAt < :endDate
            """)
    BigDecimal calculateRevenueBetween(
            @Param("startDate") java.time.OffsetDateTime startDate,
            @Param("endDate") java.time.OffsetDateTime endDate
    );

    @Query("""
            SELECT COUNT(o)
            FROM Order o
            WHERE o.status <> com.ecommerce.backend.order.OrderStatus.CANCELLED
              AND o.createdAt >= :startDate
              AND o.createdAt < :endDate
            """)
    long countOrdersBetween(
            @Param("startDate") java.time.OffsetDateTime startDate,
            @Param("endDate") java.time.OffsetDateTime endDate
    );

}