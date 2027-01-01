package com.ecommerce.backend.product;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.JpaSort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecommerce.backend.product.dto.ProductFacetsResponse;
import com.ecommerce.backend.product.dto.ProductResponse;
import com.ecommerce.backend.product.variant.ProductVariantRepository;

@Service
public class ProductService {

    private static final List<String> APPAREL_SIZE_ORDER = List.of(
            "0-3M", "3-6M", "6-12M",
            "1-2Y", "2-3Y", "3-4Y", "5-6Y", "7-8Y", "9-10Y", "11-12Y",
            "XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"
    );

    private final ProductRepository productRepository;
    private final ProductVariantRepository productVariantRepository;

    public ProductService(
            ProductRepository productRepository,
            ProductVariantRepository productVariantRepository
    ) {
        this.productRepository = productRepository;
        this.productVariantRepository = productVariantRepository;
    }

    // ==========================================
    // Get all products
    // ==========================================

    public List<ProductResponse> getAllProducts() {

        return productRepository.findAll(ProductSpecification.isActive())
                .stream()
                .map(this::toProductResponse)
                .toList();
    }

    // ==========================================
    // Get products with pagination
    // ==========================================

    public Page<ProductResponse> getProducts(
            Pageable pageable
    ) {

        return productRepository
                .findAll(ProductSpecification.isActive(), pageable)
                .map(this::toProductResponse);
    }

    // ==========================================
    // Get products with:
    // Search
    // Category / Gender / Age Group / Subcategory
    // Variant Size / Color
    // Minimum price / Maximum price
    // Sorting / Pagination
    // ==========================================

    @Transactional(readOnly = true)
    public Page<ProductResponse> searchProducts(
            String search,
            String category,
            String gender,
            String ageGroup,
            String subcategory,
            String size,
            String color,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            String brand,
            String fit,
            BigDecimal minDiscount,
            BigDecimal minRating,
            Pageable pageable
    ) {

        Specification<Product> specification =
                Specification.allOf(
                        ProductSpecification.search(search),
                        ProductSpecification.hasCategory(category),
                        ProductSpecification.hasGender(gender),
                        ProductSpecification.hasAgeGroup(ageGroup),
                        ProductSpecification.hasSubcategory(subcategory),
                        ProductSpecification.hasVariant(size, color),
                        ProductSpecification.hasMinPrice(minPrice),
                        ProductSpecification.hasMaxPrice(maxPrice),
                        ProductSpecification.hasBrand(brand),
                        ProductSpecification.hasFit(fit),
                        ProductSpecification.hasMinimumDiscount(minDiscount),
                        ProductSpecification.hasMinRating(minRating),
                        ProductSpecification.isActive()
                );

        Pageable finalPageable =
                applyDiscountSortingIfRequested(pageable);

        return productRepository
                .findAll(
                        specification,
                        finalPageable
                )
                .map(this::toProductResponse);
    }

    // ==========================================
    // Get storefront facets (subcategories + counts, sizes, colors)
    // ==========================================

    @Transactional(readOnly = true)
    public ProductFacetsResponse getProductFacets(String gender) {
        boolean hasGender = gender != null && !gender.isBlank();
        String normalizedGender = hasGender ? gender.trim() : null;
        boolean isBaby = hasGender && normalizedGender.equalsIgnoreCase("baby");

        List<SubcategoryCountProjection> rawSubcategories;
        List<String> rawSizes;
        List<String> colors;
        List<String> brands;
        List<String> fits;

        if (!hasGender) {
            rawSubcategories = productRepository.countAllActiveBySubcategory();
            rawSizes = productVariantRepository.findAllAvailableSizes();
            colors = productVariantRepository.findAllAvailableColors();
            brands = productRepository.findDistinctActiveBrands();
            fits = productRepository.findDistinctActiveFits();
        } else if (isBaby) {
            rawSubcategories = productRepository.countActiveBySubcategoryForBaby();
            rawSizes = productVariantRepository.findAvailableSizesForBaby();
            colors = productVariantRepository.findAvailableColorsForBaby();
            brands = productRepository.findDistinctActiveBrandsForBaby();
            fits = productRepository.findDistinctActiveFitsForBaby();
        } else {
            rawSubcategories = productRepository.countActiveBySubcategoryForGender(normalizedGender);
            rawSizes = productVariantRepository.findAvailableSizesByGender(normalizedGender);
            colors = productVariantRepository.findAvailableColorsByGender(normalizedGender);
            brands = productRepository.findDistinctActiveBrandsByGender(normalizedGender);
            fits = productRepository.findDistinctActiveFitsByGender(normalizedGender);
        }

        List<ProductFacetsResponse.SubcategoryFacet> subcategories = rawSubcategories
                .stream()
                .map(row -> new ProductFacetsResponse.SubcategoryFacet(
                        row.getSubcategory(),
                        row.getCount() == null ? 0L : row.getCount()
                ))
                .toList();

        List<String> sizes = rawSizes
                .stream()
                .sorted(Comparator.comparingInt(this::sizeRank)
                        .thenComparing(String.CASE_INSENSITIVE_ORDER))
                .toList();

        return new ProductFacetsResponse(subcategories, sizes, colors, brands, fits);
    }

    private int sizeRank(String size) {
        if (size == null) return Integer.MAX_VALUE;
        int idx = APPAREL_SIZE_ORDER.indexOf(size.trim().toUpperCase());
        return idx >= 0 ? idx : APPAREL_SIZE_ORDER.size();
    }

    // ==========================================
    // Get deal products
    //
    // Example:
    // minimumDiscount = 20
    //
    // Only products with >= 20% discount
    // will be returned.
    // ==========================================

    public Page<ProductResponse> getDealProducts(
            BigDecimal minimumDiscount,
            Pageable pageable
    ) {

        Specification<Product> specification =
                Specification.allOf(
                        ProductSpecification.hasMinimumDiscount(minimumDiscount),
                        ProductSpecification.isActive()
                );

        /*
         * Deals should always be displayed
         * from highest discount to lowest discount.
         *
         * Discount formula:
         *
         * (originalPrice - price) / originalPrice
         */

        Sort discountSort = JpaSort.unsafe(
                Sort.Direction.DESC,
                "(originalPrice - price) / originalPrice"
        );

        Pageable dealPageable = PageRequest.of(
                pageable.getPageNumber(),
                pageable.getPageSize(),
                discountSort
        );

        return productRepository
                .findAll(
                        specification,
                        dealPageable
                )
                .map(this::toProductResponse);
    }

    // ==========================================
    // Get products by category
    // ==========================================

    public List<ProductResponse> getProductsByCategory(
            String category
    ) {

        return productRepository
                .findAll(Specification.allOf(
                        ProductSpecification.hasCategory(category),
                        ProductSpecification.isActive()
                ))
                .stream()
                .map(this::toProductResponse)
                .toList();
    }

    // ==========================================
    // Get single product by slug
    // ==========================================

    public ProductResponse getProductBySlug(
            String slug
    ) {

        Product product = productRepository
                .findBySlug(slug)
                .filter(Product::isActive)
                .orElseThrow(
                        () -> new ProductNotFoundException(
                                "Product not found: " + slug
                        )
                );

        return toProductResponse(product);
    }

    // ==========================================
    // Apply true discount sorting
    // ==========================================

    private Pageable applyDiscountSortingIfRequested(
            Pageable pageable
    ) {

        boolean discountSortRequested =
                pageable.getSort()
                        .stream()
                        .anyMatch(order ->
                                order.getProperty()
                                        .equalsIgnoreCase("discount")
                        );

        /*
         * If the requested sort is not discount,
         * keep the original Pageable untouched.
         */

        if (!discountSortRequested) {
            return pageable;
        }

        Sort.Direction direction =
                pageable.getSort()
                        .stream()
                        .filter(order ->
                                order.getProperty()
                                        .equalsIgnoreCase("discount")
                        )
                        .findFirst()
                        .map(Sort.Order::getDirection)
                        .orElse(
                                Sort.Direction.DESC
                        );

        /*
         * Actual discount expression:
         *
         * (originalPrice - price) / originalPrice
         */

        Sort discountSort = JpaSort.unsafe(
                direction,
                "(originalPrice - price) / originalPrice"
        );

        return PageRequest.of(
                pageable.getPageNumber(),
                pageable.getPageSize(),
                discountSort
        );
    }

    // ==========================================
    // Entity → DTO
    // ==========================================

    private ProductResponse toProductResponse(
            Product product
    ) {

        return new ProductResponse(
                product.getId(),
                product.getSlug(),
                product.getName(),
                product.getBrand(),
                product.getCategory(),
                product.getPrice(),
                product.getOriginalPrice(),
                product.getRating(),
                product.getReviews(),
                product.getImageUrl(),
                product.getBadge(),
                product.getStock(),
                product.getGender(),
                product.getAgeGroup(),
                product.getSubcategory(),
                product.getDescription(),
                product.getFabric(),
                product.getFit(),
                product.getWashCare(),
                product.getOccasion(),
                product.getModelInfo()
        );
    }
}