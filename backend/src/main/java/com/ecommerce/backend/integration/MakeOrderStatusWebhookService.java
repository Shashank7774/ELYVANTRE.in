package com.ecommerce.backend.integration;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.concurrent.CompletableFuture;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import com.ecommerce.backend.order.Order;

/** Sends order status updates to Make.com after the database commit. */
@Service
public class MakeOrderStatusWebhookService {
    private static final Logger log = LoggerFactory.getLogger(MakeOrderStatusWebhookService.class);
    private final HttpClient httpClient;
    private final String webhookUrl;

    public MakeOrderStatusWebhookService(
            @Value("${integrations.make.order-webhook-url:}") String webhookUrl) {
        this.webhookUrl = webhookUrl == null ? "" : webhookUrl.trim();
        this.httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    }

    public void sendStatusUpdateAfterCommit(Order order) {
        if (webhookUrl.isBlank()) {
            log.debug("Make.com webhook URL is not configured; skipping order status sync.");
            return;
        }
        final String payload = buildPayload(order);
        Runnable send = () -> sendPayload(payload);
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    send.run();
                }
            });
        } else {
            send.run();
        }
    }

    private String buildPayload(Order order) {
        String name = ((order.getFirstName() == null ? "" : order.getFirstName()) + " "
                + (order.getLastName() == null ? "" : order.getLastName())).trim();
        return "{" +
                "\"eventType\":" + json("ORDER_STATUS_UPDATED") + "," +
                "\"orderId\":" + (order.getId() == null ? "null" : order.getId()) + "," +
                "\"orderNumber\":" + json(order.getOrderNumber()) + "," +
                "\"status\":" + json(order.getStatus() == null ? null : order.getStatus().name()) + "," +
                "\"trackingId\":" + json(order.getTrackingId()) + "," +
                "\"deliveredAt\":" + json(order.getDeliveredAt() == null ? null : order.getDeliveredAt().toString())
                + "," +
                "\"updatedAt\":" + json(order.getUpdatedAt() == null ? null : order.getUpdatedAt().toString()) + "," +
                "\"customerName\":" + json(name) + "," +
                "\"phone\":" + json(order.getPhone()) + "}";
    }

    private String json(String value) {
        if (value == null)
            return "null";
        StringBuilder out = new StringBuilder("\"");
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            switch (c) {
                case '\\' -> out.append("\\\\");
                case '"' -> out.append("\\\"");
                case '\b' -> out.append("\\b");
                case '\f' -> out.append("\\f");
                case '\n' -> out.append("\\n");
                case '\r' -> out.append("\\r");
                case '\t' -> out.append("\\t");
                default -> {
                    if (c < 0x20)
                        out.append(String.format("\\u%04x", (int) c));
                    else
                        out.append(c);
                }
            }
        }
        return out.append('"').toString();
    }

    private void sendPayload(String payload) {
        try {
            HttpRequest request = HttpRequest.newBuilder().uri(URI.create(webhookUrl))
                    .timeout(Duration.ofSeconds(10)).header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload, StandardCharsets.UTF_8)).build();
            CompletableFuture.supplyAsync(() -> {
                try {
                    return httpClient.send(request, HttpResponse.BodyHandlers.ofString());
                } catch (Exception ex) {
                    throw new RuntimeException(ex);
                }
            }).thenAccept(response -> {
                if (response.statusCode() < 200 || response.statusCode() >= 300)
                    log.warn("Make.com status webhook returned HTTP {}", response.statusCode());
            }).exceptionally(error -> {
                log.warn("Unable to send order status update to Make.com: {}", error.getMessage());
                return null;
            });
        } catch (Exception ex) {
            log.warn("Unable to prepare Make.com order status webhook: {}", ex.getMessage());
        }
    }
}
