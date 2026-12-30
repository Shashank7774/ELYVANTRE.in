
package com.ecommerce.backend.customer;

import com.ecommerce.backend.user.User;
import com.ecommerce.backend.user.UserRole;


import com.ecommerce.backend.order.Order;
import com.ecommerce.backend.order.OrderStatus;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CustomerRepository extends JpaRepository<User, Long> {

    long countByRole(UserRole role);

    @Query("""
            SELECT COUNT(u)
            FROM User u
            WHERE u.role = :role
              AND (
                  SELECT COUNT(o)
                  FROM Order o
                  WHERE o.user = u
              ) > 1
            """)
    long countReturningCustomers(
            @Param("role") UserRole role);

    @Query(value = """
            SELECT
                u.id AS id,
                u.firstName AS firstName,
                u.lastName AS lastName,
                u.email AS email,
                u.phone AS phone,
                COUNT(o.id) AS totalOrders,
                COALESCE(
                    SUM(
                        CASE
                            WHEN o.status <>
                                com.ecommerce.backend.order.OrderStatus.CANCELLED
                            THEN o.total
                            ELSE 0
                        END
                    ),
                    0
                ) AS lifetimeSpending,
                u.createdAt AS createdAt
            FROM User u
            LEFT JOIN com.ecommerce.backend.order.Order o
                ON o.user = u
            WHERE u.role = :role
              AND (
                    :search = ''
                    OR LOWER(CONCAT(u.firstName, ' ', u.lastName))
                        LIKE CONCAT('%', LOWER(:search), '%')
                    OR LOWER(u.email)
                        LIKE CONCAT('%', LOWER(:search), '%')
                    OR LOWER(u.phone)
                        LIKE CONCAT('%', LOWER(:search), '%')
              )
            GROUP BY
                u.id,
                u.firstName,
                u.lastName,
                u.email,
                u.phone,
                u.createdAt
            """, countQuery = """
            SELECT COUNT(u)
            FROM User u
            WHERE u.role = :role
              AND (
                    :search = ''
                    OR LOWER(CONCAT(u.firstName, ' ', u.lastName))
                        LIKE CONCAT('%', LOWER(:search), '%')
                    OR LOWER(u.email)
                        LIKE CONCAT('%', LOWER(:search), '%')
                    OR LOWER(u.phone)
                        LIKE CONCAT('%', LOWER(:search), '%')
              )
            """)
    Page<CustomerSummaryProjection> findCustomerSummaries(
            @Param("role") UserRole role,
            @Param("search") String search,
            Pageable pageable);
}
