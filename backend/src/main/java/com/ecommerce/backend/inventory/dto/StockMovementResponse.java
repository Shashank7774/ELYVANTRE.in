package com.ecommerce.backend.inventory.dto;

import java.time.OffsetDateTime;

import com.ecommerce.backend.inventory.InventoryMovement;

public record StockMovementResponse(
        Long id,
        Long productId,
        Long variantId,
        String variantSku,
        String variantSize,
        String variantColor,
        String productName,
        String type,
        Integer previousStock,
        Integer newStock,
        Integer quantity,
        String reason,
        String performedBy,
        OffsetDateTime createdAt) {
    public static StockMovementResponse from(InventoryMovement movement) {
        return new StockMovementResponse(
                movement.getId(),
                movement.getProduct().getId(),
                movement.getVariant() == null ? null : movement.getVariant().getId(),
                movement.getVariant() == null ? null : movement.getVariant().getSku(),
                movement.getVariant() == null ? null : movement.getVariant().getSize(),
                movement.getVariant() == null ? null : movement.getVariant().getColor(),
                movement.getProduct().getName(),
                movement.getType().name(),
                movement.getPreviousStock(),
                movement.getNewStock(),
                movement.getQuantity(),
                movement.getReason(),
                movement.getPerformedBy(),
                movement.getCreatedAt());
    }
}