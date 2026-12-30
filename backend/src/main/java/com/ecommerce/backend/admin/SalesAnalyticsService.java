
package com.ecommerce.backend.admin;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Locale;

import com.ecommerce.backend.admin.dto.SalesAnalyticsResponse;
import com.ecommerce.backend.order.OrderRepository;
import com.ecommerce.backend.order.SalesAnalyticsProjection;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SalesAnalyticsService {

    private final OrderRepository orderRepository;

    public SalesAnalyticsService(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    @Transactional(readOnly = true)
    public List<SalesAnalyticsResponse> getSalesAnalytics(String period) {

        String selectedPeriod = period == null
                ? "day"
                : period.toLowerCase(Locale.ROOT);

        OffsetDateTime startDate;
        OffsetDateTime now = OffsetDateTime.now();

        switch (selectedPeriod) {
            case "day" ->
                startDate = now.minusDays(29);

            case "week" ->
                startDate = now.minusWeeks(11);

            case "month" ->
                startDate = now.minusMonths(11);

            case "year" ->
                startDate = now.minusYears(4);

            default ->
                throw new IllegalArgumentException(
                        "Invalid period. Use day, week, month or year.");
        }

        List<SalesAnalyticsProjection> analyticsData = orderRepository.getSalesAnalytics(
                selectedPeriod,
                startDate);

        return analyticsData.stream()
                .map(item -> new SalesAnalyticsResponse(
                        item.getPeriod(),
                        item.getRevenue(),
                        item.getOrderCount()))
                .toList();
    }
}
