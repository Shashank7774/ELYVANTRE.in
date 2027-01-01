package com.ecommerce.backend.order;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

@RestController
@RequestMapping("/api/orders")
public class TrackOrderController {

    public record TrackOrderRequest(
            @NotBlank(message = "Order number is required") String orderNumber,
            @NotBlank(message = "Email is required") @Email(message = "Enter a valid email address") String email
    ) {}

    public record TrackOrderItem(
            String productName,
            String productSlug,
            String productImageUrl,
            String variantSize,
            String variantColor,
            BigDecimal unitPrice,
            Integer quantity
    ) {}

    public record TrackOrderResponse(
            String orderNumber,
            String status,
            String trackingId,
            String city,
            String state,
            String paymentMethod,
            BigDecimal total,
            OffsetDateTime createdAt,
            OffsetDateTime updatedAt,
            OffsetDateTime deliveredAt,
            List<TrackOrderItem> items
    ) {}

    private final OrderRepository orderRepository;

    public TrackOrderController(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    @PostMapping("/track")
    @Transactional(readOnly = true)
    public TrackOrderResponse trackOrder(@Valid @RequestBody TrackOrderRequest request) {
        Order order = orderRepository
                .findByOrderNumberIgnoreCaseAndEmailIgnoreCase(
                        request.orderNumber().trim(),
                        request.email().trim()
                )
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No order found matching that Order Number and Email."
                ));

        List<TrackOrderItem> items = order.getItems().stream()
                .map(i -> new TrackOrderItem(
                        i.getProductName(),
                        i.getProductSlug(),
                        i.getProductImageUrl(),
                        i.getVariantSize(),
                        i.getVariantColor(),
                        i.getUnitPrice(),
                        i.getQuantity()
                ))
                .toList();

        return new TrackOrderResponse(
                order.getOrderNumber(),
                order.getStatus().name(),
                order.getTrackingId(),
                order.getCity(),
                order.getState(),
                order.getPaymentMethod().name(),
                order.getTotal(),
                order.getCreatedAt(),
                order.getUpdatedAt(),
                order.getDeliveredAt(),
                items
        );
    }
}
