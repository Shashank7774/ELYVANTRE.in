package com.ecommerce.backend.product.variant;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecommerce.backend.product.Product;
import com.ecommerce.backend.product.ProductRepository;
import com.ecommerce.backend.product.variant.dto.ProductVariantRequest;
import com.ecommerce.backend.product.variant.dto.ProductVariantResponse;

@Service
public class ProductVariantService {
    private final ProductVariantRepository variantRepository;
    private final ProductRepository productRepository;

    public ProductVariantService(ProductVariantRepository variantRepository, ProductRepository productRepository) {
        this.variantRepository = variantRepository;
        this.productRepository = productRepository;
    }

    @Transactional(readOnly = true)
    public List<ProductVariantResponse> getPublicVariants(String slug) {
        Product product = productRepository.findBySlug(slug)
                .orElseThrow(() -> new IllegalArgumentException("Product not found: " + slug));
        return variantRepository.findByProductIdAndActiveTrueOrderBySizeAscColorAsc(product.getId())
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<ProductVariantResponse> getAdminVariants(Long productId) {
        requireProduct(productId);
        return variantRepository.findByProductIdOrderBySizeAscColorAsc(productId)
                .stream().map(this::toResponse).toList();
    }

    @Transactional
    public ProductVariantResponse create(Long productId, ProductVariantRequest request) {
        Product product = requireProduct(productId);
        String sku = normalize(request.sku());
        if (variantRepository.existsBySkuIgnoreCase(sku)) {
            throw new IllegalArgumentException("SKU already exists: " + sku);
        }
        ProductVariant variant = new ProductVariant();
        variant.setProduct(product);
        apply(variant, request, sku);
        ProductVariantResponse response = toResponse(variantRepository.save(variant));
        syncProductStock(productId);
        return response;
    }

    @Transactional
    public ProductVariantResponse update(Long productId, Long variantId, ProductVariantRequest request) {
        ProductVariant variant = variantRepository.findByIdAndProductId(variantId, productId)
                .orElseThrow(() -> new IllegalArgumentException("Variant not found: " + variantId));
        String sku = normalize(request.sku());
        if (variantRepository.existsBySkuIgnoreCaseAndIdNot(sku, variantId)) {
            throw new IllegalArgumentException("SKU already exists: " + sku);
        }
        apply(variant, request, sku);
        ProductVariantResponse response = toResponse(variantRepository.save(variant));
        syncProductStock(productId);
        return response;
    }

    @Transactional
    public void delete(Long productId, Long variantId) {
        ProductVariant variant = variantRepository.findByIdAndProductId(variantId, productId)
                .orElseThrow(() -> new IllegalArgumentException("Variant not found: " + variantId));
        variantRepository.delete(variant);
        syncProductStock(productId);
    }

    private void syncProductStock(Long productId) {
        Product product = requireProduct(productId);
        int total = variantRepository.findByProductIdOrderBySizeAscColorAsc(productId)
                .stream()
                .filter(v -> Boolean.TRUE.equals(v.getActive()))
                .mapToInt(v -> v.getStock() == null ? 0 : v.getStock())
                .sum();
        product.setStock(total);
        productRepository.save(product);
    }

    private Product requireProduct(Long productId) {
        return productRepository.findById(productId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found: " + productId));
    }

    private void apply(ProductVariant variant, ProductVariantRequest request, String sku) {
        variant.setSku(sku);
        variant.setSize(normalize(request.size()));
        variant.setColor(normalize(request.color()));
        variant.setStock(request.stock());
        variant.setPriceOverride(request.priceOverride());
        variant.setActive(request.active() == null || request.active());
    }

    private String normalize(String value) { return value.trim(); }

    private ProductVariantResponse toResponse(ProductVariant v) {
        return new ProductVariantResponse(v.getId(), v.getProduct().getId(), v.getSku(), v.getSize(),
                v.getColor(), v.getStock(), v.getPriceOverride(), v.getActive());
    }
}
