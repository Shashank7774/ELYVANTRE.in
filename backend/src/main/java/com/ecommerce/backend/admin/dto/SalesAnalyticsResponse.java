
package com.ecommerce.backend.admin.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record SalesAnalyticsResponse(
                Instant period,
                BigDecimal revenue,
                Long orderCount) {
}
