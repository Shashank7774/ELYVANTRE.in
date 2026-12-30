
package com.ecommerce.backend.product;

import java.util.List;

import com.ecommerce.backend.product.dto.AddProductImageRequest;
import com.ecommerce.backend.product.dto.ProductImageResponse;
import com.ecommerce.backend.product.dto.ReorderProductImagesRequest;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ProductImageController {

    private final ProductImageService productImageService;

    public ProductImageController(
            ProductImageService productImageService) {
        this.productImageService = productImageService;
    }

    // =====================================================
    // PUBLIC: GET PRODUCT GALLERY
    // =====================================================

    @GetMapping("/api/products/{productId}/images")
    public ResponseEntity<List<ProductImageResponse>> getProductImages(
            @PathVariable Long productId) {

        List<ProductImageResponse> images = productImageService.getProductImages(productId);

        return ResponseEntity.ok(images);
    }

    // =====================================================
    // ADMIN: ADD PRODUCT IMAGE
    // =====================================================

    @PostMapping("/api/admin/products/{productId}/images")
    public ResponseEntity<ProductImageResponse> addImage(
            @PathVariable Long productId,
            @Valid @RequestBody AddProductImageRequest request) {

        ProductImageResponse response = productImageService.addImage(
                productId,
                request.imageUrl());

        return ResponseEntity.ok(response);
    }

    // =====================================================
    // ADMIN: SET PRIMARY IMAGE
    // =====================================================

    @PatchMapping("/api/admin/products/{productId}/images/{imageId}/primary")
    public ResponseEntity<ProductImageResponse> setPrimaryImage(
            @PathVariable Long productId,
            @PathVariable Long imageId) {

        ProductImageResponse response = productImageService.setPrimaryImage(
                productId,
                imageId);

        return ResponseEntity.ok(response);
    }

    // =====================================================
    // ADMIN: REORDER PRODUCT IMAGES
    // =====================================================

    @PutMapping("/api/admin/products/{productId}/images/reorder")
    public ResponseEntity<List<ProductImageResponse>> reorderImages(
            @PathVariable Long productId,
            @Valid @RequestBody ReorderProductImagesRequest request) {

        List<ProductImageResponse> response = productImageService.reorderImages(
                productId,
                request.imageIds());

        return ResponseEntity.ok(response);
    }

    // =====================================================
    // ADMIN: DELETE PRODUCT IMAGE
    // =====================================================

    @DeleteMapping("/api/admin/products/{productId}/images/{imageId}")
    public ResponseEntity<Void> deleteImage(
            @PathVariable Long productId,
            @PathVariable Long imageId) {

        productImageService.deleteImage(
                productId,
                imageId);

        return ResponseEntity.noContent().build();
    }
}
