
package com.ecommerce.backend.product;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ProductImageRepository
        extends JpaRepository<ProductImage, Long> {

    // Get all images of a product in display order
    List<ProductImage> findByProduct_IdOrderByDisplayOrderAscIdAsc(
            Long productId);

    // Find a particular image belonging to a product
    Optional<ProductImage> findByIdAndProduct_Id(
            Long imageId,
            Long productId);

    // Count images belonging to a product
    long countByProduct_Id(
            Long productId);

    // Find the primary image of a product
    Optional<ProductImage> findByProduct_IdAndIsPrimaryTrue(
            Long productId);

    // Get all image records for a product
    List<ProductImage> findByProduct_Id(
            Long productId);
}
