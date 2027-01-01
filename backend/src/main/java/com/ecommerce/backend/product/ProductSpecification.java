package com.ecommerce.backend.product;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import org.springframework.data.jpa.domain.Specification;

import com.ecommerce.backend.product.variant.ProductVariant;

import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;

public final class ProductSpecification {

    private ProductSpecification() {
    }

    public static Specification<Product> isActive() {
        return (root, query, criteriaBuilder) ->
                criteriaBuilder.isTrue(root.get("active"));
    }

    // ==========================================
    // Category filter
    // ==========================================

    public static Specification<Product> hasCategory(String category) {
        return (root, query, criteriaBuilder) -> {
            if (category == null || category.isBlank()) {
                return null;
            }

            return criteriaBuilder.equal(
                    criteriaBuilder.lower(root.get("category")),
                    category.trim().toLowerCase()
            );
        };
    }

    // ==========================================
    // Gender / Audience filter
    // - Men, Women, Boys, Girls, Unisex: exact case-insensitive match
    // - Baby: matches Admin's Baby Wear conventions (gender Baby/Kids,
    //         ageGroup Infants/Newborn, or subcategory containing "baby")
    // ==========================================

    public static Specification<Product> hasGender(String gender) {
        return (root, query, criteriaBuilder) -> {
            if (gender == null || gender.isBlank()) {
                return null;
            }

            String normalized = gender.trim().toLowerCase();

            if (normalized.equals("baby")) {
                return criteriaBuilder.or(
                        criteriaBuilder.equal(criteriaBuilder.lower(root.get("gender")), "baby"),
                        criteriaBuilder.equal(criteriaBuilder.lower(root.get("gender")), "kids"),
                        criteriaBuilder.equal(criteriaBuilder.lower(root.get("ageGroup")), "infants"),
                        criteriaBuilder.equal(criteriaBuilder.lower(root.get("ageGroup")), "newborn"),
                        criteriaBuilder.like(criteriaBuilder.lower(root.get("subcategory")), "%baby%")
                );
            }

            return criteriaBuilder.equal(
                    criteriaBuilder.lower(root.get("gender")),
                    normalized
            );
        };
    }

    // ==========================================
    // Age group filter (e.g., Adults, Teens, Kids, Infants, Newborn)
    // ==========================================

    public static Specification<Product> hasAgeGroup(String ageGroup) {
        return (root, query, criteriaBuilder) -> {
            if (ageGroup == null || ageGroup.isBlank()) {
                return null;
            }

            return criteriaBuilder.equal(
                    criteriaBuilder.lower(root.get("ageGroup")),
                    ageGroup.trim().toLowerCase()
            );
        };
    }

    // ==========================================
    // Subcategory filter (e.g., Polo Shirts, Kurtis, Frocks, Rompers)
    // ==========================================

    public static Specification<Product> hasSubcategory(String subcategory) {
        return (root, query, criteriaBuilder) -> {
            if (subcategory == null || subcategory.isBlank()) {
                return null;
            }

            return criteriaBuilder.equal(
                    criteriaBuilder.lower(root.get("subcategory")),
                    subcategory.trim().toLowerCase()
            );
        };
    }

    // ==========================================
    // Variant filter (active & in-stock size / color)
    // Uses EXISTS subquery to avoid duplicate rows & broken page counts.
    // ==========================================

    public static Specification<Product> hasVariant(String size, String color) {
        return (root, query, criteriaBuilder) -> {
            boolean hasSize = size != null && !size.isBlank();
            boolean hasColor = color != null && !color.isBlank();

            if (!hasSize && !hasColor) {
                return null;
            }

            Subquery<Long> subquery = query.subquery(Long.class);
            Root<ProductVariant> variant = subquery.from(ProductVariant.class);

            List<Predicate> predicates = new ArrayList<>();
            predicates.add(criteriaBuilder.equal(variant.get("product"), root));
            predicates.add(criteriaBuilder.isTrue(variant.get("active")));
            predicates.add(criteriaBuilder.greaterThan(variant.get("stock"), 0));

            if (hasSize) {
                predicates.add(criteriaBuilder.equal(
                        criteriaBuilder.lower(variant.get("size")),
                        size.trim().toLowerCase()
                ));
            }

            if (hasColor) {
                predicates.add(criteriaBuilder.equal(
                        criteriaBuilder.lower(variant.get("color")),
                        color.trim().toLowerCase()
                ));
            }

            subquery.select(variant.get("id"))
                    .where(predicates.toArray(new Predicate[0]));

            return criteriaBuilder.exists(subquery);
        };
    }

    // ==========================================
    // Minimum price filter
    // ==========================================

    public static Specification<Product> hasMinPrice(BigDecimal minPrice) {
        return (root, query, criteriaBuilder) -> {
            if (minPrice == null) {
                return null;
            }

            return criteriaBuilder.greaterThanOrEqualTo(
                    root.get("price"),
                    minPrice
            );
        };
    }

    // ==========================================
    // Maximum price filter
    // ==========================================

    public static Specification<Product> hasMaxPrice(BigDecimal maxPrice) {
        return (root, query, criteriaBuilder) -> {
            if (maxPrice == null) {
                return null;
            }

            return criteriaBuilder.lessThanOrEqualTo(
                    root.get("price"),
                    maxPrice
            );
        };
    }

    // ==========================================
    // Search filter (name, brand, category, subcategory, gender)
    // ==========================================

    public static Specification<Product> search(String search) {
        return (root, query, criteriaBuilder) -> {
            if (search == null || search.isBlank()) {
                return null;
            }

            String searchPattern = "%" + search.trim().toLowerCase() + "%";

            return criteriaBuilder.or(
                    criteriaBuilder.like(criteriaBuilder.lower(root.get("name")), searchPattern),
                    criteriaBuilder.like(criteriaBuilder.lower(root.get("brand")), searchPattern),
                    criteriaBuilder.like(criteriaBuilder.lower(root.get("category")), searchPattern),
                    criteriaBuilder.like(criteriaBuilder.lower(root.get("subcategory")), searchPattern),
                    criteriaBuilder.like(criteriaBuilder.lower(root.get("gender")), searchPattern)
            );
        };
    }

    // ==========================================
    // Minimum discount filter
    // ==========================================

    public static Specification<Product> hasMinimumDiscount(BigDecimal minimumDiscount) {
        return (root, query, criteriaBuilder) -> {
            if (minimumDiscount == null) {
                return null;
            }

            jakarta.persistence.criteria.Expression<BigDecimal> discountPercentage =
                    criteriaBuilder.prod(
                            criteriaBuilder.quot(
                                    criteriaBuilder.diff(
                                            root.<BigDecimal>get("originalPrice"),
                                            root.<BigDecimal>get("price")
                                    ),
                                    root.<BigDecimal>get("originalPrice")
                            ),
                            criteriaBuilder.literal(BigDecimal.valueOf(100))
                    ).as(BigDecimal.class);

            return criteriaBuilder.and(
                    criteriaBuilder.greaterThan(
                            root.<BigDecimal>get("originalPrice"),
                            BigDecimal.ZERO
                    ),
                    criteriaBuilder.greaterThanOrEqualTo(
                            discountPercentage,
                            minimumDiscount
                    )
            );
        };
    }

    // ==========================================
    // Brand filter
    // ==========================================

    public static Specification<Product> hasBrand(String brand) {
        return (root, query, criteriaBuilder) -> {
            if (brand == null || brand.isBlank()) {
                return null;
            }
            return criteriaBuilder.equal(
                    criteriaBuilder.lower(root.get("brand")),
                    brand.trim().toLowerCase()
            );
        };
    }

    // ==========================================
    // Fit filter (e.g., Slim Fit, Regular Fit, Relaxed Fit)
    // ==========================================

    public static Specification<Product> hasFit(String fit) {
        return (root, query, criteriaBuilder) -> {
            if (fit == null || fit.isBlank()) {
                return null;
            }
            return criteriaBuilder.equal(
                    criteriaBuilder.lower(root.get("fit")),
                    fit.trim().toLowerCase()
            );
        };
    }

    // ==========================================
    // Minimum rating filter
    // ==========================================

    public static Specification<Product> hasMinRating(BigDecimal minRating) {
        return (root, query, criteriaBuilder) -> {
            if (minRating == null) {
                return null;
            }
            return criteriaBuilder.greaterThanOrEqualTo(
                    root.<BigDecimal>get("rating"),
                    minRating
            );
        };
    }
}
