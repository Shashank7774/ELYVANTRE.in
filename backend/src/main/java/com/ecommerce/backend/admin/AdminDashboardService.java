
package com.ecommerce.backend.admin;

import java.math.BigDecimal;

import com.ecommerce.backend.admin.dto.AdminDashboardResponse;
import com.ecommerce.backend.order.OrderRepository;
import com.ecommerce.backend.order.OrderStatus;
import com.ecommerce.backend.product.ProductRepository;
import com.ecommerce.backend.user.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminDashboardService {

        private final OrderRepository orderRepository;
        private final UserRepository userRepository;
        private final ProductRepository productRepository;

        public AdminDashboardService(
                        OrderRepository orderRepository,
                        UserRepository userRepository,
                        ProductRepository productRepository) {
                this.orderRepository = orderRepository;
                this.userRepository = userRepository;
                this.productRepository = productRepository;
        }

        // ==========================================
        // Get Dashboard Statistics
        // ==========================================

        @Transactional(readOnly = true)
        public AdminDashboardResponse getDashboardStats() {

                // --------------------------------------
                // Order Metrics
                // --------------------------------------

                long totalOrders = orderRepository.count();

                long placedOrders = orderRepository.countByStatus(OrderStatus.PLACED);

                long confirmedOrders = orderRepository.countByStatus(OrderStatus.CONFIRMED);

                long shippedOrders = orderRepository.countByStatus(OrderStatus.SHIPPED);

                long deliveredOrders = orderRepository.countByStatus(OrderStatus.DELIVERED);

                long cancelledOrders = orderRepository.countByStatus(OrderStatus.CANCELLED);

                // --------------------------------------
                // Financial Metrics
                // --------------------------------------

                BigDecimal totalRevenue = orderRepository.calculateTotalRevenue();

                if (totalRevenue == null) {
                        totalRevenue = BigDecimal.ZERO;
                }

                // --------------------------------------
                // Customer Metrics
                // --------------------------------------

                long totalCustomers = userRepository.countCustomers();

                // --------------------------------------
                // Product Metrics
                // --------------------------------------

                long totalProducts = productRepository.count();

                Long stockUnits = productRepository.calculateTotalStockUnits();

                long totalStockUnits = stockUnits != null ? stockUnits : 0L;

                // Low stock means stock between 1 and 5
                long lowStockProducts = productRepository.countByStockBetween(1, 5);

                long outOfStockProducts = productRepository.countByStock(0);

                long totalCategories = productRepository.countDistinctCategories();

                // --------------------------------------
                // Build Dashboard Response
                // --------------------------------------

                return new AdminDashboardResponse(
                                totalOrders,
                                placedOrders,
                                confirmedOrders,
                                shippedOrders,
                                deliveredOrders,
                                cancelledOrders,
                                totalRevenue,
                                totalCustomers,
                                totalProducts,
                                totalStockUnits,
                                lowStockProducts,
                                outOfStockProducts,
                                totalCategories);
        }
}
