package com.ecommerce.backend.product.variant;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ecommerce.backend.product.variant.dto.ProductVariantResponse;

@RestController
@RequestMapping("/api/products/{slug}/variants")
public class ProductVariantController {
    private final ProductVariantService service;

    public ProductVariantController(ProductVariantService service) { this.service = service; }

    @GetMapping
    public ResponseEntity<List<ProductVariantResponse>> getVariants(@PathVariable String slug) {
        return ResponseEntity.ok(service.getPublicVariants(slug));
    }
}
