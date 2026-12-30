package com.ecommerce.backend.inventory;

import java.util.Locale;

import com.ecommerce.backend.inventory.dto.*;
import com.ecommerce.backend.product.Product;
import com.ecommerce.backend.product.ProductRepository;
import com.ecommerce.backend.product.variant.ProductVariant;
import com.ecommerce.backend.product.variant.ProductVariantRepository;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.data.jpa.domain.Specification;

import jakarta.persistence.OptimisticLockException;

import org.springframework.data.domain.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class InventoryService {

    private static final int LOW_STOCK_LIMIT = 5;

    private final ProductRepository productRepository;
    private final InventoryMovementRepository movementRepository;
    private final ProductVariantRepository variantRepository;

    public InventoryService(ProductRepository productRepository,
            InventoryMovementRepository movementRepository,
            ProductVariantRepository variantRepository) {
        this.productRepository = productRepository;
        this.movementRepository = movementRepository;
        this.variantRepository = variantRepository;
    }

    @Transactional(readOnly = true)
    public InventoryStatsResponse getStats() {

        var activeProducts = productRepository.findAll(fashionProductsOnly());
        long totalProducts = activeProducts.size();
        long totalUnits = activeProducts.stream().mapToLong(p -> p.getStock() == null ? 0 : p.getStock()).sum();
        long lowStock = activeProducts.stream().filter(p -> p.getStock() > 0 && p.getStock() <= LOW_STOCK_LIMIT).count();
        long outOfStock = activeProducts.stream().filter(p -> p.getStock() <= 0).count();
        long healthy = activeProducts.stream().filter(p -> p.getStock() > LOW_STOCK_LIMIT).count();
        return new InventoryStatsResponse(totalProducts, totalUnits, lowStock, outOfStock, healthy);
    }

    @Transactional(readOnly = true)
    public Page<InventoryProductResponse> getProducts(
            String search,
            String category,
            String status,
            int page,
            int size) {
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.ASC, "name"));

        Specification<Product> spec = fashionProductsOnly();
        if (search != null && !search.isBlank()) {
            String pattern = "%" + search.trim().toLowerCase(Locale.ROOT) + "%";
            spec = spec.and((root, query, cb) -> cb.like(cb.lower(root.get("name")), pattern));
        }
        if (category != null && !category.isBlank()) {
            spec = spec.and(audienceFilter(category.trim().toLowerCase(Locale.ROOT)));
        }
        if (status != null && !status.isBlank()) {
            String normalizedStatus = status.trim().toUpperCase(Locale.ROOT);
            if (normalizedStatus.equals("OUT_OF_STOCK")) {
                spec = spec.and((root, query, cb) -> cb.lessThanOrEqualTo(root.get("stock"), 0));
            } else if (normalizedStatus.equals("LOW_STOCK")) {
                spec = spec.and((root, query, cb) -> cb.between(root.get("stock"), 1, LOW_STOCK_LIMIT));
            } else if (normalizedStatus.equals("IN_STOCK")) {
                spec = spec.and((root, query, cb) -> cb.greaterThan(root.get("stock"), LOW_STOCK_LIMIT));
            }
        }
        return productRepository.findAll(spec, pageable).map(this::toResponse);
    }

    private InventoryProductResponse toResponse(Product product) {
        int stock = product.getStock();

        String status = stock == 0
                ? "OUT_OF_STOCK"
                : stock <= LOW_STOCK_LIMIT
                        ? "LOW_STOCK"
                        : "IN_STOCK";

        String audience = resolveAudience(product);
        String audienceLabel = switch (audience) {
            case "men" -> "Men's Wear";
            case "women" -> "Women's Wear";
            case "boys" -> "Boys Wear";
            case "girls" -> "Girls Wear";
            case "baby" -> "Baby Wear";
            default -> "Fashion";
        };
        return new InventoryProductResponse(
                product.getId(), product.getName(), product.getBrand(), product.getCategory(),
                product.getPrice(), product.getImageUrl(), stock, status,
                !variantRepository.findByProductIdAndActiveTrueOrderBySizeAscColorAsc(product.getId()).isEmpty(),
                product.getGender(), product.getAgeGroup(), product.getSubcategory(), audience, audienceLabel);
    }

    private Specification<Product> fashionProductsOnly() {
        return (root, query, cb) -> {
            var gender = cb.lower(cb.coalesce(root.<String>get("gender"), ""));
            var category = cb.lower(cb.coalesce(root.<String>get("category"), ""));
            var subcategory = cb.lower(cb.coalesce(root.<String>get("subcategory"), ""));
            var audience = cb.or(
                    cb.like(gender, "%men%"), cb.like(gender, "%women%"),
                    cb.like(gender, "%boy%"), cb.like(gender, "%girl%"),
                    cb.like(gender, "%kid%"), cb.like(gender, "%baby%"),
                    cb.like(gender, "%unisex%"),
                    cb.like(category, "%men%"), cb.like(category, "%women%"),
                    cb.like(category, "%kids%"), cb.like(category, "%fashion%"),
                    cb.like(subcategory, "%wear%"));
            return cb.and(cb.isTrue(root.get("active")), audience);
        };
    }

    private Specification<Product> audienceFilter(String audienceKey) {
        return (root, query, cb) -> {
            var gender = cb.lower(cb.coalesce(root.<String>get("gender"), ""));
            var category = cb.lower(cb.coalesce(root.<String>get("category"), ""));
            var age = cb.lower(cb.coalesce(root.<String>get("ageGroup"), ""));
            var subcategory = cb.lower(cb.coalesce(root.<String>get("subcategory"), ""));
            return switch (audienceKey) {
                case "men" -> cb.or(cb.equal(gender, "men"), cb.equal(gender, "male"), cb.like(category, "%men\'s%"), cb.like(category, "%mens%"));
                case "women" -> cb.or(cb.like(gender, "%women%"), cb.like(category, "%women%"), cb.like(category, "%ladies%"));
                case "boys" -> cb.or(cb.like(gender, "%boy%"), cb.like(subcategory, "%boy%"));
                case "girls" -> cb.or(cb.like(gender, "%girl%"), cb.like(subcategory, "%girl%"));
                case "baby" -> cb.or(cb.like(gender, "%baby%"),
                        cb.and(cb.like(gender, "%kid%"), cb.or(cb.like(age, "%infant%"), cb.like(age, "%newborn%"))),
                        cb.like(age, "%infant%"), cb.like(age, "%newborn%"), cb.like(subcategory, "%baby%"));
                default -> cb.disjunction();
            };
        };
    }

    private String resolveAudience(Product product) {
        String gender = product.getGender() == null ? "" : product.getGender().toLowerCase(Locale.ROOT);
        String category = product.getCategory() == null ? "" : product.getCategory().toLowerCase(Locale.ROOT);
        String age = product.getAgeGroup() == null ? "" : product.getAgeGroup().toLowerCase(Locale.ROOT);
        String subcategory = product.getSubcategory() == null ? "" : product.getSubcategory().toLowerCase(Locale.ROOT);
        if (gender.contains("boy") || subcategory.contains("boy")) return "boys";
        if (gender.contains("girl") || subcategory.contains("girl")) return "girls";
        if (gender.contains("baby") || age.contains("infant") || age.contains("newborn") || subcategory.contains("baby")) return "baby";
        if (gender.contains("women") || gender.contains("female") || category.contains("women") || category.contains("ladies")) return "women";
        if (gender.contains("men") || gender.contains("male") || category.contains("men")) return "men";
        if (gender.contains("kid") && (age.contains("infant") || age.contains("newborn"))) return "baby";
        return "other";
    }

    @Transactional
    public InventoryProductResponse adjustStock(
            Long productId,
            StockAdjustmentRequest request) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Product not found"));
        if (!variantRepository.findByProductIdAndActiveTrueOrderBySizeAscColorAsc(productId).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "This product has size/color variants. Update stock variant-wise from Manage Variants.");
        }

        int previous = product.getStock();
        int quantity = request.quantity();

        String action = request.action().toUpperCase(Locale.ROOT);
        if (!action.equals("SET") && request.quantity() < 1) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ADD and REMOVE quantity must be at least 1");

        int updated;

        InventoryMovementType type;

        switch (action) {
            case "ADD" -> {
                updated = Math.addExact(previous, quantity);
                type = InventoryMovementType.STOCK_ADDED;
            }
            case "REMOVE" -> {
                if (quantity > previous) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Insufficient stock");
                }

                updated = previous - quantity;
                type = InventoryMovementType.STOCK_REMOVED;
            }
            case "SET" -> {
                updated = quantity;
                type = InventoryMovementType.STOCK_CORRECTED;
            }
            default -> throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Action must be ADD, REMOVE or SET");
        }

        try {
            product.setStock(updated);
            productRepository.saveAndFlush(product);
        } catch (OptimisticLockException | OptimisticLockingFailureException ex) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Stock changed simultaneously. Refresh and try again.");
        }

        InventoryMovement movement = new InventoryMovement();
        movement.setProduct(product);
        movement.setType(type);
        movement.setPreviousStock(previous);
        movement.setNewStock(updated);
        movement.setQuantity(Math.abs(updated - previous));
        movement.setReason(request.reason());

        String username = SecurityContextHolder
                .getContext()
                .getAuthentication()
                .getName();

        movement.setPerformedBy(username);

        movementRepository.save(movement);

        return toResponse(product);
    }

    @Transactional
    public InventoryProductResponse adjustVariantStock(Long productId, Long variantId, StockAdjustmentRequest request) {
        ProductVariant variant = variantRepository.findByIdAndProductId(variantId, productId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product variant not found"));
        if (!Boolean.TRUE.equals(variant.getActive())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Inactive variant cannot receive stock adjustments");
        Product product = variant.getProduct();
        int previous = variant.getStock();
        int quantity = request.quantity();
        String action = request.action().toUpperCase(Locale.ROOT);
        if (!action.equals("SET") && request.quantity() < 1) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ADD and REMOVE quantity must be at least 1");
        int updated;
        InventoryMovementType type;
        switch (action) {
            case "ADD" -> { updated = Math.addExact(previous, quantity); type = InventoryMovementType.STOCK_ADDED; }
            case "REMOVE" -> {
                if (quantity > previous) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Insufficient variant stock");
                updated = previous - quantity; type = InventoryMovementType.STOCK_REMOVED;
            }
            case "SET" -> { updated = quantity; type = InventoryMovementType.STOCK_CORRECTED; }
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Action must be ADD, REMOVE or SET");
        }
        variant.setStock(updated);
        variantRepository.saveAndFlush(variant);
        int total = variantRepository.findByProductIdOrderBySizeAscColorAsc(productId).stream()
                .filter(v -> Boolean.TRUE.equals(v.getActive())).mapToInt(v -> v.getStock() == null ? 0 : v.getStock()).sum();
        product.setStock(total);
        productRepository.saveAndFlush(product);
        InventoryMovement movement = new InventoryMovement();
        movement.setProduct(product); movement.setVariant(variant); movement.setType(type);
        movement.setPreviousStock(previous); movement.setNewStock(updated);
        movement.setQuantity(Math.abs(updated - previous)); movement.setReason(request.reason());
        var auth = SecurityContextHolder.getContext().getAuthentication();
        movement.setPerformedBy(auth == null ? "admin" : auth.getName());
        movementRepository.save(movement);
        return toResponse(product);
    }

    @Transactional(readOnly = true)
    public Page<StockMovementResponse> getMovements(
            Long productId,
            int page,
            int size) {
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "createdAt"));

        Page<InventoryMovement> movements = productId == null
                ? movementRepository.findAllByOrderByCreatedAtDesc(pageable)
                : movementRepository.findByProductIdOrderByCreatedAtDesc(
                        productId,
                        pageable);

        return movements.map(StockMovementResponse::from);
    }
}