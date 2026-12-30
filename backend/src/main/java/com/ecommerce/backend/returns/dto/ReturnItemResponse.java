package com.ecommerce.backend.returns.dto;

import java.math.BigDecimal;

public record ReturnItemResponse(
                Long id,
                Long productId,
                String productName,
                Integer quantity,
                Integer receivedQuantity,
                Integer saleableQuantity,
                BigDecimal unitPrice,
                BigDecimal refundAmount) {
}