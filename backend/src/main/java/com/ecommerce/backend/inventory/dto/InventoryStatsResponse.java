package com.ecommerce.backend.inventory.dto;

public record InventoryStatsResponse(
        long totalProducts,
        long totalStockUnits,
        long lowStockProducts,
        long outOfStockProducts,
        long healthyStockProducts) {
}