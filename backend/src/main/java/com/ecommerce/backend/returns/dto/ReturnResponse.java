package com.ecommerce.backend.returns.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.ecommerce.backend.returns.ReturnItem;
import com.ecommerce.backend.returns.ReturnRequest;
import com.ecommerce.backend.returns.ReturnStatus;
import com.ecommerce.backend.returns.RefundStatus;

public record ReturnResponse(
                Long id,
                String returnNumber,
                Long orderId,
                String reason,
                ReturnStatus status,
                RefundStatus refundStatus,
                BigDecimal refundAmount,
                String adminNote,
                LocalDateTime requestedAt,
                LocalDateTime approvedAt,
                LocalDateTime receivedAt,
                LocalDateTime refundedAt,
                List<ReturnItemResponse> items) {

        public static ReturnResponse from(ReturnRequest request) {

                List<ReturnItemResponse> itemResponses = request.getItems()
                                .stream()
                                .map(ReturnResponse::mapItem)
                                .toList();

                return new ReturnResponse(
                                request.getId(),
                                request.getReturnNumber(),
                                request.getOrder().getId(),
                                request.getReason(),
                                request.getStatus(),
                                request.getRefundStatus(),
                                request.getRefundAmount(),
                                request.getAdminNote(),
                                request.getRequestedAt(),
                                request.getApprovedAt(),
                                request.getReceivedAt(),
                                request.getRefundedAt(),
                                itemResponses);
        }

        private static ReturnItemResponse mapItem(ReturnItem item) {

                return new ReturnItemResponse(
                                item.getId(),
                                item.getProductId(),
                                item.getProductName(),
                                item.getQuantity(),
                                item.getReceivedQuantity(),
                                item.getSaleableQuantity(),
                                item.getUnitPrice(),
                                item.getRefundAmount());
        }
}