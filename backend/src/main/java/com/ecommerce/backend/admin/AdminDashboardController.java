package com.ecommerce.backend.admin;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.ecommerce.backend.admin.dto.AdminDashboardResponse;
import com.ecommerce.backend.admin.dto.RevenueComparisonResponse;
import com.ecommerce.backend.admin.dto.SalesAnalyticsResponse;
import com.ecommerce.backend.order.OrderRepository;
import com.ecommerce.backend.product.Product;
import com.ecommerce.backend.product.ProductRepository;

@RestController
@RequestMapping("/api/admin/dashboard")
public class AdminDashboardController {

    private final AdminDashboardService adminDashboardService;
    private final SalesAnalyticsService salesAnalyticsService;
    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;

    public AdminDashboardController(
            AdminDashboardService adminDashboardService,
            SalesAnalyticsService salesAnalyticsService,
            OrderRepository orderRepository,
            ProductRepository productRepository
    ) {
        this.adminDashboardService = adminDashboardService;
        this.salesAnalyticsService = salesAnalyticsService;
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
    }

    @GetMapping
    public ResponseEntity<AdminDashboardResponse> getDashboardStats() {
        return ResponseEntity.ok(adminDashboardService.getDashboardStats());
    }

    @GetMapping("/sales")
    public ResponseEntity<List<SalesAnalyticsResponse>> getSalesAnalytics(
            @RequestParam(defaultValue = "day") String period
    ) {
        return ResponseEntity.ok(salesAnalyticsService.getSalesAnalytics(period));
    }

    @GetMapping("/compare")
    public ResponseEntity<RevenueComparisonResponse> compareRevenue(
            @RequestParam(defaultValue = "30") int days
    ) {
        int clampedDays = Math.max(1, Math.min(days, 365));
        OffsetDateTime now = OffsetDateTime.now();
        OffsetDateTime currentStart = now.minusDays(clampedDays);
        OffsetDateTime previousStart = currentStart.minusDays(clampedDays);

        BigDecimal currentRev = nonNull(orderRepository.calculateRevenueBetween(currentStart, now));
        BigDecimal prevRev = nonNull(orderRepository.calculateRevenueBetween(previousStart, currentStart));
        long currentOrders = orderRepository.countOrdersBetween(currentStart, now);
        long prevOrders = orderRepository.countOrdersBetween(previousStart, currentStart);

        return ResponseEntity.ok(new RevenueComparisonResponse(
                clampedDays,
                currentRev,
                prevRev,
                pctChange(currentRev, prevRev),
                currentOrders,
                prevOrders,
                pctChange(BigDecimal.valueOf(currentOrders), BigDecimal.valueOf(prevOrders))
        ));
    }

    @GetMapping("/low-stock")
    public ResponseEntity<List<Map<String, Object>>> getLowStockAlerts(
            @RequestParam(defaultValue = "5") int threshold
    ) {
        int safeThreshold = Math.max(0, Math.min(threshold, 50));
        List<Product> products = productRepository
                .findTop15ByActiveTrueAndStockLessThanEqualOrderByStockAsc(safeThreshold);
        List<Map<String, Object>> result = products.stream()
                .map(p -> Map.<String, Object>of(
                        "id", p.getId(),
                        "name", p.getName(),
                        "slug", p.getSlug(),
                        "brand", p.getBrand(),
                        "stock", p.getStock(),
                        "price", p.getPrice(),
                        "imageUrl", p.getImageUrl() == null ? "" : p.getImageUrl()
                ))
                .toList();
        return ResponseEntity.ok(result);
    }

    private BigDecimal nonNull(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private double pctChange(BigDecimal current, BigDecimal previous) {
        if (previous.compareTo(BigDecimal.ZERO) == 0) {
            return current.compareTo(BigDecimal.ZERO) > 0 ? 100.0 : 0.0;
        }
        return current.subtract(previous)
                .multiply(BigDecimal.valueOf(100))
                .divide(previous, 1, RoundingMode.HALF_UP)
                .doubleValue();
    }
}
