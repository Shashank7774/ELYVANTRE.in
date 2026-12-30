package com.ecommerce.backend.integration;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletionException;
import java.util.logging.Level;
import java.util.logging.Logger;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.ecommerce.backend.order.dto.OrderResponse;

/** Sends newly committed orders to a Make.com custom webhook, best-effort. */
@Service
public class MakeOrderWebhookService {

    private static final Logger LOGGER = Logger.getLogger(MakeOrderWebhookService.class.getName());

    private final String webhookUrl;
    private final HttpClient httpClient;

    public MakeOrderWebhookService(@Value("${MAKE_ORDER_WEBHOOK_URL:}") String webhookUrl) {
        this.webhookUrl = webhookUrl == null ? "" : webhookUrl.trim();
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
    }

    /** Dispatches asynchronously so Make outages cannot fail customer order placement. */
    public void sendOrderCreated(OrderResponse order) {
        if (webhookUrl.isBlank()) {
            LOGGER.fine("Make order webhook is not configured; skipping order dispatch.");
            return;
        }

        final URI endpoint;
        try {
            endpoint = URI.create(webhookUrl);
            if (!"https".equalsIgnoreCase(endpoint.getScheme()) || endpoint.getHost() == null) {
                LOGGER.warning("Make order webhook URL must be a valid HTTPS URL. Dispatch skipped.");
                return;
            }
        } catch (IllegalArgumentException ex) {
            LOGGER.warning("Make order webhook URL is invalid. Dispatch skipped.");
            return;
        }

        try {
            String json = toJson(buildPayload(order));
            HttpRequest request = HttpRequest.newBuilder(endpoint)
                    .timeout(Duration.ofSeconds(15))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();

            httpClient.sendAsync(request, HttpResponse.BodyHandlers.discarding())
                    .whenComplete((response, error) -> {
                        if (error != null) {
                            Throwable cause = error instanceof CompletionException && error.getCause() != null
                                    ? error.getCause() : error;
                            LOGGER.log(Level.WARNING,
                                    "Make order webhook delivery failed for order " + order.orderNumber(), cause);
                        } else if (response.statusCode() < 200 || response.statusCode() >= 300) {
                            LOGGER.warning("Make order webhook returned HTTP " + response.statusCode()
                                    + " for order " + order.orderNumber());
                        } else {
                            LOGGER.info("Make order webhook accepted order " + order.orderNumber());
                        }
                    });
        } catch (RuntimeException ex) {
            LOGGER.log(Level.WARNING, "Could not start Make webhook delivery for order " + order.orderNumber(), ex);
        }
    }

    private Map<String, Object> buildPayload(OrderResponse order) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("orderId", order.id());
        payload.put("orderNumber", order.orderNumber());
        payload.put("orderDate", order.createdAt() == null ? "" : order.createdAt().toString());
        payload.put("customerName", ((order.firstName() == null ? "" : order.firstName()) + " "
                + (order.lastName() == null ? "" : order.lastName())).trim());
        payload.put("phone", order.phone());
        payload.put("email", order.email());
        payload.put("shippingAddress", order.address());
        payload.put("city", order.city());
        payload.put("state", order.state());
        payload.put("pincode", order.pincode());

        List<Map<String, Object>> items = new ArrayList<>();
        List<String> productLabels = new ArrayList<>();
        int totalQuantity = 0;
        if (order.items() != null) {
            for (OrderResponse.OrderItemResponse item : order.items()) {
                Map<String, Object> itemData = new LinkedHashMap<>();
                itemData.put("productId", item.productId());
                itemData.put("productName", item.productName());
                itemData.put("variantSku", item.variantSku());
                itemData.put("size", item.variantSize());
                itemData.put("color", item.variantColor());
                itemData.put("quantity", item.quantity());
                itemData.put("unitPrice", item.unitPrice());
                itemData.put("lineTotal", item.lineTotal());
                items.add(itemData);

                int quantity = item.quantity() == null ? 0 : item.quantity();
                totalQuantity += quantity;
                String variant = (item.variantSize() == null ? "" : " / " + item.variantSize())
                        + (item.variantColor() == null ? "" : " / " + item.variantColor());
                productLabels.add((item.productName() == null ? "Product" : item.productName())
                        + variant + " x " + quantity);
            }
        }

        payload.put("products", String.join("; ", productLabels));
        payload.put("quantity", totalQuantity);
        payload.put("items", items);
        payload.put("subtotal", order.subtotal());
        payload.put("discount", order.discountAmount());
        payload.put("couponCode", order.couponCode());
        payload.put("shippingCharge", order.deliveryCharge());
        payload.put("totalAmount", order.total());
        payload.put("paymentMethod", order.paymentMethod() == null ? "" : order.paymentMethod().name());
        // The current backend does not maintain a separate payment-status field.
        payload.put("paymentStatus", "NOT_TRACKED");
        payload.put("orderStatus", order.status() == null ? "" : order.status().name());
        return payload;
    }

    private String toJson(Object value) {
        if (value == null) return "null";
        if (value instanceof String || value instanceof Character || value instanceof Enum<?>) {
            return quote(value instanceof Enum<?> e ? e.name() : value.toString());
        }
        if (value instanceof Number || value instanceof Boolean || value instanceof BigDecimal) {
            return value.toString();
        }
        if (value instanceof Map<?, ?> map) {
            StringBuilder json = new StringBuilder("{");
            boolean first = true;
            for (Map.Entry<?, ?> entry : map.entrySet()) {
                if (!first) json.append(',');
                first = false;
                json.append(quote(String.valueOf(entry.getKey()))).append(':').append(toJson(entry.getValue()));
            }
            return json.append('}').toString();
        }
        if (value instanceof Iterable<?> values) {
            StringBuilder json = new StringBuilder("[");
            boolean first = true;
            for (Object item : values) {
                if (!first) json.append(',');
                first = false;
                json.append(toJson(item));
            }
            return json.append(']').toString();
        }
        return quote(value.toString());
    }

    private String quote(String value) {
        StringBuilder json = new StringBuilder("\"");
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            switch (c) {
                case '"' -> json.append("\\\"");
                case '\\' -> json.append("\\\\");
                case '\b' -> json.append("\\b");
                case '\f' -> json.append("\\f");
                case '\n' -> json.append("\\n");
                case '\r' -> json.append("\\r");
                case '\t' -> json.append("\\t");
                default -> {
                    if (c < 0x20) json.append(String.format("\\u%04x", (int) c));
                    else json.append(c);
                }
            }
        }
        return json.append('"').toString();
    }
}
