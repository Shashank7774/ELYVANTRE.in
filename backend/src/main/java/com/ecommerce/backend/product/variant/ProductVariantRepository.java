package com.ecommerce.backend.product.variant;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductVariantRepository extends JpaRepository<ProductVariant, Long> {
    List<ProductVariant> findByProductIdAndActiveTrueOrderBySizeAscColorAsc(Long productId);
    List<ProductVariant> findByProductIdOrderBySizeAscColorAsc(Long productId);
    Optional<ProductVariant> findByIdAndProductId(Long id, Long productId);
    @Modifying(flushAutomatically = true)
    @Query("UPDATE ProductVariant v SET v.stock = v.stock - :quantity WHERE v.id = :variantId AND v.product.id = :productId AND v.active = true AND v.stock >= :quantity")
    int decrementStockIfAvailable(@Param("variantId") Long variantId, @Param("productId") Long productId, @Param("quantity") int quantity);

    @Modifying(flushAutomatically = true)
    @Query("UPDATE ProductVariant v SET v.stock = v.stock + :quantity WHERE v.id = :variantId AND v.product.id = :productId")
    int restoreStock(@Param("variantId") Long variantId, @Param("productId") Long productId, @Param("quantity") int quantity);

    boolean existsBySkuIgnoreCase(String sku);
    boolean existsBySkuIgnoreCaseAndIdNot(String sku, Long id);

    @Query("""
            SELECT DISTINCT v.size
            FROM ProductVariant v
            JOIN v.product p
            WHERE p.active = true
              AND v.active = true
              AND v.stock > 0
              AND LOWER(p.gender) = LOWER(:gender)
            ORDER BY v.size ASC
            """)
    List<String> findAvailableSizesByGender(@Param("gender") String gender);

    @Query("""
            SELECT DISTINCT v.size
            FROM ProductVariant v
            JOIN v.product p
            WHERE p.active = true
              AND v.active = true
              AND v.stock > 0
            ORDER BY v.size ASC
            """)
    List<String> findAllAvailableSizes();

    @Query("""
            SELECT DISTINCT v.color
            FROM ProductVariant v
            JOIN v.product p
            WHERE p.active = true
              AND v.active = true
              AND v.stock > 0
              AND LOWER(p.gender) = LOWER(:gender)
            ORDER BY v.color ASC
            """)
    List<String> findAvailableColorsByGender(@Param("gender") String gender);

    @Query("""
            SELECT DISTINCT v.color
            FROM ProductVariant v
            JOIN v.product p
            WHERE p.active = true
              AND v.active = true
              AND v.stock > 0
            ORDER BY v.color ASC
            """)
    List<String> findAllAvailableColors();

    @Query("""
            SELECT DISTINCT v.size
            FROM ProductVariant v
            JOIN v.product p
            WHERE p.active = true
              AND v.active = true
              AND v.stock > 0
              AND (
                LOWER(p.gender) IN ('baby', 'kids')
                OR LOWER(p.ageGroup) IN ('infants', 'newborn')
                OR LOWER(p.subcategory) LIKE '%baby%'
              )
            ORDER BY v.size ASC
            """)
    List<String> findAvailableSizesForBaby();

    @Query("""
            SELECT DISTINCT v.color
            FROM ProductVariant v
            JOIN v.product p
            WHERE p.active = true
              AND v.active = true
              AND v.stock > 0
              AND (
                LOWER(p.gender) IN ('baby', 'kids')
                OR LOWER(p.ageGroup) IN ('infants', 'newborn')
                OR LOWER(p.subcategory) LIKE '%baby%'
              )
            ORDER BY v.color ASC
            """)
    List<String> findAvailableColorsForBaby();
}
