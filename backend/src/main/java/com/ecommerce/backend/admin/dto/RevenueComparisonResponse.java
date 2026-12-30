package com.ecommerce.backend.admin.dto;

import java.math.BigDecimal;

public record RevenueComparisonResponse(
        int days,
        BigDecimal currentRevenue,
        BigDecimal previousRevenue,
        double revenueChangePercent,
        long currentOrders,
        long previousOrders,
        double ordersChangePercent
) {
}
