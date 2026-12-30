package com.ecommerce.backend.product.variant;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ecommerce.backend.product.variant.dto.ProductVariantRequest;
import com.ecommerce.backend.product.variant.dto.ProductVariantResponse;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/admin/products/{productId}/variants")
public class AdminProductVariantController {
    private final ProductVariantService service;

    public AdminProductVariantController(ProductVariantService service) { this.service = service; }

    @GetMapping
    public ResponseEntity<List<ProductVariantResponse>> getVariants(@PathVariable Long productId) {
        return ResponseEntity.ok(service.getAdminVariants(productId));
    }

    @PostMapping
    public ResponseEntity<ProductVariantResponse> create(@PathVariable Long productId,
            @Valid @RequestBody ProductVariantRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(productId, request));
    }

    @PatchMapping("/{variantId}")
    public ResponseEntity<ProductVariantResponse> update(@PathVariable Long productId,
            @PathVariable Long variantId, @Valid @RequestBody ProductVariantRequest request) {
        return ResponseEntity.ok(service.update(productId, variantId, request));
    }

    @DeleteMapping("/{variantId}")
    public ResponseEntity<Void> delete(@PathVariable Long productId, @PathVariable Long variantId) {
        service.delete(productId, variantId);
        return ResponseEntity.noContent().build();
    }
}
