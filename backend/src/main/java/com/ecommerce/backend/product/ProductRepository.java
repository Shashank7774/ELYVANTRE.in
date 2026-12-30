package com.ecommerce.backend.product;

import java.util.List;
import java.util.Optional;


import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductRepository
        extends JpaRepository<Product, Long>,
                JpaSpecificationExecutor<Product> {

    // ==========================================
    // Find Product
    // ==========================================

    Optional<Product> findBySlug(String slug);

    // ==========================================
    // Find Products By Category
    // ==========================================

    List<Product> findByCategoryIgnoreCase(
            String category
    );

    // ==========================================
    // Atomic Stock Decrement
    // ==========================================
    //
    // Decreases stock only when enough stock
    // is available.
    //
    // Example:
    //
    // stock = 38
    // quantity = 2
    //
    // result:
    // stock = 36
    //
    // If stock < quantity:
    // no row is updated.
    //
    // ==========================================

    Page<Product> findByNameContainingIgnoreCase(
                    String name,
                    Pageable pageable);

    Page<Product> findByCategoryIgnoreCase(
                    String category,
                    Pageable pageable);

    @Query("""
                    SELECT COALESCE(SUM(p.stock), 0)
                    FROM Product p
                    WHERE p.stock > 5
                    """)
    Long calculateHealthyStockUnits();

    long countByStockGreaterThan(Integer stock);

    @Modifying(flushAutomatically = true)
    @Query("""
            UPDATE Product p
            SET p.stock = p.stock - :quantity
            WHERE p.id = :productId
              AND p.stock >= :quantity
            """)
    int decrementStockIfAvailable(
            @Param("productId") Long productId,
            @Param("quantity") int quantity
    );

    // ==========================================
    // Atomic Stock Restore
    // ==========================================
    //
    // Used when an eligible order is cancelled.
    //
    // Example:
    //
    // stock = 38
    // cancelled quantity = 2
    //
    // result:
    // stock = 40
    //
    // The database performs the increment
    // atomically.
    //
    // ==========================================

    @Modifying(flushAutomatically = true)
    @Query("""
            UPDATE Product p
            SET p.stock = p.stock + :quantity
            WHERE p.id = :productId
            """)
    int restoreStock(
            @Param("productId") Long productId,
            @Param("quantity") int quantity
    );

    // ==========================================
    // Read Current Stock
    // ==========================================

    @Query("""
            SELECT p.stock
            FROM Product p
            WHERE p.id = :productId
            """)
    Integer findStockById(
            @Param("productId") Long productId
    );

    // ==========================================
    // ADMIN DASHBOARD - INVENTORY STATISTICS
    // ==========================================

    // Total stock units across all products
    @Query("""
                    SELECT COALESCE(SUM(p.stock), 0)
                    FROM Product p
                    """)
    Long calculateTotalStockUnits();

    // Products with stock between 1 and 5
    // Low stock threshold = 5 units
    long countByStockBetween(
                    Integer minStock,
                    Integer maxStock);

    // Products completely out of stock
    long countByStock(Integer stock);

    // Total unique product categories
    @Query("""
                    SELECT COUNT(DISTINCT p.category)
                    FROM Product p
                    """)
    long countDistinctCategories();

    // ==========================================
    // Subcategory counts for storefront facets
    // ==========================================

    @Query("""
            SELECT p.subcategory AS subcategory, COUNT(p) AS count
            FROM Product p
            WHERE p.active = true
              AND LOWER(p.gender) = LOWER(:gender)
              AND p.subcategory IS NOT NULL
              AND TRIM(p.subcategory) <> ''
            GROUP BY p.subcategory
            ORDER BY p.subcategory ASC
            """)
    List<SubcategoryCountProjection> countActiveBySubcategoryForGender(
            @Param("gender") String gender
    );

    @Query("""
            SELECT p.subcategory AS subcategory, COUNT(p) AS count
            FROM Product p
            WHERE p.active = true
              AND (
                LOWER(p.gender) IN ('baby', 'kids')
                OR LOWER(p.ageGroup) IN ('infants', 'newborn')
                OR LOWER(p.subcategory) LIKE '%baby%'
              )
              AND p.subcategory IS NOT NULL
              AND TRIM(p.subcategory) <> ''
            GROUP BY p.subcategory
            ORDER BY p.subcategory ASC
            """)
    List<SubcategoryCountProjection> countActiveBySubcategoryForBaby();

    @Query("""
            SELECT p.subcategory AS subcategory, COUNT(p) AS count
            FROM Product p
            WHERE p.active = true
              AND p.subcategory IS NOT NULL
              AND TRIM(p.subcategory) <> ''
            GROUP BY p.subcategory
            ORDER BY p.subcategory ASC
            """)
    List<SubcategoryCountProjection> countAllActiveBySubcategory();

    List<Product> findTop15ByActiveTrueAndStockLessThanEqualOrderByStockAsc(Integer threshold);
}