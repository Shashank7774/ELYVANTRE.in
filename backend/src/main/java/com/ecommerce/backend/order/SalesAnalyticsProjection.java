
package com.ecommerce.backend.order;

import java.math.BigDecimal;
import java.time.Instant;

public interface SalesAnalyticsProjection {

    Instant getPeriod();

    BigDecimal getRevenue();

    Long getOrderCount();
}
