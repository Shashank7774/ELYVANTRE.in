package com.ecommerce.backend.inventory;

import com.ecommerce.backend.inventory.dto.*;

import jakarta.validation.Valid;

import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/inventory")
public class InventoryController {

    private final InventoryService inventoryService;

    public InventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @GetMapping("/stats")
    public InventoryStatsResponse getStats() {
        return inventoryService.getStats();
    }

    @GetMapping("/products")
    public Page<InventoryProductResponse> getProducts(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return inventoryService.getProducts(
                search, category, status, page, size);
    }

    @PostMapping("/products/{productId}/adjust")
    public InventoryProductResponse adjustStock(
            @PathVariable Long productId,
            @Valid @RequestBody StockAdjustmentRequest request) {
        return inventoryService.adjustStock(productId, request);
    }

    @PostMapping("/products/{productId}/variants/{variantId}/adjust")
    public InventoryProductResponse adjustVariantStock(@PathVariable Long productId, @PathVariable Long variantId,
            @Valid @RequestBody StockAdjustmentRequest request) {
        return inventoryService.adjustVariantStock(productId, variantId, request);
    }

    @GetMapping("/movements")
    public Page<StockMovementResponse> getMovements(
            @RequestParam(required = false) Long productId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return inventoryService.getMovements(productId, page, size);
    }
}