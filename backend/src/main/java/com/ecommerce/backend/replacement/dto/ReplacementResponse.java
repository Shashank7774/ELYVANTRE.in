
package com.ecommerce.backend.replacement.dto;

import java.time.LocalDateTime;
import java.util.List;

import com.ecommerce.backend.replacement.ReplacementItem;
import com.ecommerce.backend.replacement.ReplacementRequest;
import com.ecommerce.backend.replacement.ReplacementStatus;

public record ReplacementResponse(
        Long id,
        String replacementNumber,
        Long returnRequestId,
        Long orderId,
        ReplacementStatus status,
        String customerReason,
        String adminNote,
        String courierName,
        String trackingNumber,
        String trackingUrl,
        LocalDateTime requestedAt,
        LocalDateTime approvedAt,
        LocalDateTime rejectedAt,
        LocalDateTime dispatchedAt,
        LocalDateTime deliveredAt,
        List<ReplacementItemResponse> items) {
    public static ReplacementResponse from(ReplacementRequest request) {
        return new ReplacementResponse(
                request.getId(),
                request.getReplacementNumber(),
                request.getReturnRequest().getId(),
                request.getReturnRequest().getOrder().getId(),
                request.getStatus(),
                request.getCustomerReason(),
                request.getAdminNote(),
                request.getCourierName(),
                request.getTrackingNumber(),
                request.getTrackingUrl(),
                request.getRequestedAt(),
                request.getApprovedAt(),
                request.getRejectedAt(),
                request.getDispatchedAt(),
                request.getDeliveredAt(),
                request.getItems().stream()
                        .map(ReplacementItemResponse::from)
                        .toList());
    }

    public record ReplacementItemResponse(
            Long id,
            Long returnItemId,
            Long productId,
            String productName,
            Integer quantity) {
        public static ReplacementItemResponse from(ReplacementItem item) {
            return new ReplacementItemResponse(
                    item.getId(),
                    item.getReturnItem().getId(),
                    item.getProductId(),
                    item.getProductName(),
                    item.getQuantity());
        }
    }
}
