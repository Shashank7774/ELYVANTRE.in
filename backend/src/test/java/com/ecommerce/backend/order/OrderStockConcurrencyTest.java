package com.ecommerce.backend.order;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import com.ecommerce.backend.coupon.CouponService;
import com.ecommerce.backend.order.dto.CreateOrderRequest;
import com.ecommerce.backend.order.dto.OrderItemRequest;
import com.ecommerce.backend.product.Product;
import com.ecommerce.backend.product.ProductRepository;
import com.ecommerce.backend.product.variant.ProductVariantRepository;
import com.ecommerce.backend.user.User;
import com.ecommerce.backend.user.UserRepository;

class OrderStockConcurrencyTest {

    @Test
    void atomicDecrementPreventsOversellingUnderContention() throws Exception {
        AtomicInteger remainingStock = new AtomicInteger(1);
        AtomicInteger successfulOrders = new AtomicInteger(0);
        int threads = 8;
        CountDownLatch ready = new CountDownLatch(threads);
        CountDownLatch start = new CountDownLatch(1);
        CountDownLatch done = new CountDownLatch(threads);

        ExecutorService pool = Executors.newFixedThreadPool(threads);
        try {
            for (int i = 0; i < threads; i++) {
                pool.submit(() -> {
                    ready.countDown();
                    try {
                        start.await();
                        int updated = remainingStock.getAndUpdate(s -> s >= 1 ? s - 1 : s);
                        if (updated >= 1) {
                            successfulOrders.incrementAndGet();
                        }
                    } catch (InterruptedException e) {
                        Thread.currentThread().interrupt();
                    } finally {
                        done.countDown();
                    }
                });
            }
            ready.await();
            start.countDown();
            done.await();
        } finally {
            pool.shutdownNow();
        }

        assertEquals(1, successfulOrders.get());
        assertEquals(0, remainingStock.get());
    }

    @Test
    void orderCreationThrowsInsufficientStockWhenRepositoryDecrementReturnsZero() {
        OrderRepository orderRepo = mock(OrderRepository.class);
        ProductRepository productRepo = mock(ProductRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        CouponService couponService = mock(CouponService.class);
        ProductVariantRepository variantRepo = mock(ProductVariantRepository.class);

        OrderService service = new OrderService(
                orderRepo,
                productRepo,
                userRepo,
                couponService,
                variantRepo
        );

        User user = new User();
        user.setFirstName("Aarav");
        user.setLastName("Verma");
        user.setEmail("aarav@elyvantre.com");
        user.setPhone("9876543210");

        Product product = new Product(
                "linen-shirt",
                "Linen Shirt",
                "ELYVANTRE",
                "fashion",
                new BigDecimal("1499.00"),
                new BigDecimal("1999.00"),
                new BigDecimal("4.50"),
                10,
                "/uploads/products/shirt.jpg",
                "NEW",
                1
        );
        ReflectionTestUtils.setField(product, "id", 10L);

        when(userRepo.findByEmail("aarav@elyvantre.com")).thenReturn(Optional.of(user));
        when(orderRepo.existsByOrderNumber(org.mockito.ArgumentMatchers.anyString())).thenReturn(false);
        when(productRepo.findById(10L)).thenReturn(Optional.of(product));
        when(productRepo.decrementStockIfAvailable(10L, 2)).thenReturn(0);
        when(productRepo.findStockById(10L)).thenReturn(1);

        CreateOrderRequest request = new CreateOrderRequest(
                "Aarav",
                "Verma",
                "aarav@elyvantre.com",
                "9876543210",
                "12 Park Street",
                "Jaipur",
                "Rajasthan",
                null,
                "302001",
                PaymentMethod.COD,
                List.of(new OrderItemRequest(10L, 2, null))
        );

        assertThrows(
                InsufficientStockException.class,
                () -> service.createOrder(request, "aarav@elyvantre.com")
        );
    }
}
