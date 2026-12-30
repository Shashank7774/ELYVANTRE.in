
package com.ecommerce.backend.product;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.IntStream;

import com.ecommerce.backend.product.dto.ProductImageResponse;
import com.ecommerce.backend.upload.ProductImageStorageService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Service
public class ProductImageService {

    private static final Logger logger = LoggerFactory.getLogger(ProductImageService.class);

    private static final int MAX_IMAGES_PER_PRODUCT = 8;

    private final ProductRepository productRepository;
    private final ProductImageRepository productImageRepository;
    private final ProductImageStorageService storageService;

    public ProductImageService(
            ProductRepository productRepository,
            ProductImageRepository productImageRepository,
            ProductImageStorageService storageService) {
        this.productRepository = productRepository;
        this.productImageRepository = productImageRepository;
        this.storageService = storageService;
    }

    // =====================================================
    // ADD IMAGE
    // =====================================================

    @Transactional
    public ProductImageResponse addImage(
            Long productId,
            String imageUrl) {

        if (productId == null) {
            throw new IllegalArgumentException(
                    "Product ID is required.");
        }

        if (imageUrl == null || imageUrl.isBlank()) {
            throw new IllegalArgumentException(
                    "Image URL is required.");
        }

        Product product = findProduct(productId);

        List<ProductImage> existingImages = productImageRepository
                .findByProduct_IdOrderByDisplayOrderAscIdAsc(
                        productId);

        if (existingImages.size() >= MAX_IMAGES_PER_PRODUCT) {
            throw new IllegalArgumentException(
                    "A product cannot have more than "
                            + MAX_IMAGES_PER_PRODUCT
                            + " images.");
        }

        boolean duplicate = existingImages.stream()
                .anyMatch(image -> image.getImageUrl().equals(imageUrl.trim()));

        if (duplicate) {
            throw new IllegalArgumentException(
                    "This image is already added to the product.");
        }

        boolean firstImage = existingImages.isEmpty();

        ProductImage image = new ProductImage(
                product,
                imageUrl.trim(),
                existingImages.size(),
                firstImage);

        ProductImage savedImage = productImageRepository.save(image);

        product.addImage(savedImage);

        // Keep the legacy main image field synchronized.
        if (firstImage) {
            product.setImageUrl(savedImage.getImageUrl());
        }

        return toResponse(savedImage);
    }

    // =====================================================
    // GET PRODUCT IMAGES
    // =====================================================

    @Transactional(readOnly = true)
    public List<ProductImageResponse> getProductImages(
            Long productId) {

        if (productId == null) {
            throw new IllegalArgumentException(
                    "Product ID is required.");
        }

        findProduct(productId);

        return productImageRepository
                .findByProduct_IdOrderByDisplayOrderAscIdAsc(
                        productId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // =====================================================
    // SET PRIMARY IMAGE
    // =====================================================

    @Transactional
    public ProductImageResponse setPrimaryImage(
            Long productId,
            Long imageId) {

        Product product = findProduct(productId);

        ProductImage selectedImage = productImageRepository
                .findByIdAndProduct_Id(
                        imageId,
                        productId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Product image not found."));

        List<ProductImage> images = productImageRepository
                .findByProduct_Id(
                        productId);

        for (ProductImage image : images) {
            image.setIsPrimary(
                    image.getId().equals(imageId));
        }

        product.setImageUrl(
                selectedImage.getImageUrl());

        productImageRepository.saveAll(images);

        return toResponse(selectedImage);
    }

    // =====================================================
    // REORDER IMAGES
    // =====================================================

    @Transactional
    public List<ProductImageResponse> reorderImages(
            Long productId,
            List<Long> imageIds) {

        findProduct(productId);

        if (imageIds == null || imageIds.isEmpty()) {
            throw new IllegalArgumentException(
                    "Image order is required.");
        }

        List<ProductImage> images = productImageRepository
                .findByProduct_IdOrderByDisplayOrderAscIdAsc(
                        productId);

        Set<Long> requestedIds = new HashSet<>(imageIds);

        Set<Long> existingIds = new HashSet<>();

        for (ProductImage image : images) {
            existingIds.add(image.getId());
        }

        if (requestedIds.size() != imageIds.size() ||
                !requestedIds.equals(existingIds)) {
            throw new IllegalArgumentException(
                    "Image order must contain every product image exactly once.");
        }

        List<ProductImage> reorderedImages = imageIds.stream()
                .map(id -> images.stream()
                        .filter(image -> image.getId().equals(id))
                        .findFirst()
                        .orElseThrow())
                .toList();

        IntStream.range(0, reorderedImages.size())
                .forEach(index -> reorderedImages.get(index)
                        .setDisplayOrder(index));

        productImageRepository.saveAll(
                reorderedImages);

        return reorderedImages.stream()
                .map(this::toResponse)
                .toList();
    }

    // =====================================================
    // DELETE IMAGE
    // =====================================================

    @Transactional
    public void deleteImage(
            Long productId,
            Long imageId) {

        Product product = findProduct(productId);

        ProductImage image = productImageRepository
                .findByIdAndProduct_Id(
                        imageId,
                        productId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Product image not found."));

        List<ProductImage> images = productImageRepository
                .findByProduct_IdOrderByDisplayOrderAscIdAsc(
                        productId);

        if (images.size() <= 1) {
            throw new IllegalArgumentException(
                    "A product must have at least one image.");
        }

        String imageUrl = image.getImageUrl();

        boolean deletingPrimary = Boolean.TRUE.equals(image.getIsPrimary());

        // If primary image is deleted, select the next image.
        if (deletingPrimary) {

            ProductImage nextPrimary = images.stream()
                    .filter(existing -> !existing.getId().equals(imageId))
                    .findFirst()
                    .orElseThrow();

            nextPrimary.setIsPrimary(true);

            product.setImageUrl(
                    nextPrimary.getImageUrl());
        }

        // Orphan removal deletes the database image record.
        product.removeImage(image);

        // Reorder the remaining images.
        List<ProductImage> remainingImages = productImageRepository
                .findByProduct_IdOrderByDisplayOrderAscIdAsc(
                        productId);

        IntStream.range(0, remainingImages.size())
                .forEach(index -> remainingImages.get(index)
                        .setDisplayOrder(index));

        productImageRepository.saveAll(
                remainingImages);

        // Delete the physical file only after DB commit.
        deleteImageAfterCommit(imageUrl);
    }

    // =====================================================
    // FIND PRODUCT
    // =====================================================

    private Product findProduct(Long productId) {

        if (productId == null) {
            throw new IllegalArgumentException(
                    "Product ID is required.");
        }

        return productRepository.findById(productId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Product not found."));
    }

    // =====================================================
    // DELETE FILE AFTER DATABASE COMMIT
    // =====================================================

    private void deleteImageAfterCommit(String imageUrl) {

        Runnable cleanup = () -> {
            try {
                storageService.deleteByImageUrl(imageUrl);
            } catch (RuntimeException exception) {
                logger.error(
                        "Unable to delete product image file: {}",
                        imageUrl,
                        exception);
            }
        };

        if (TransactionSynchronizationManager
                .isSynchronizationActive()) {

            TransactionSynchronizationManager
                    .registerSynchronization(
                            new TransactionSynchronization() {

                                @Override
                                public void afterCommit() {
                                    cleanup.run();
                                }
                            });

        } else {
            cleanup.run();
        }
    }

    // =====================================================
    // RESPONSE MAPPER
    // =====================================================

    private ProductImageResponse toResponse(
            ProductImage image) {

        return new ProductImageResponse(
                image.getId(),
                image.getImageUrl(),
                image.getDisplayOrder(),
                image.getIsPrimary(),
                image.getCreatedAt());
    }
}
