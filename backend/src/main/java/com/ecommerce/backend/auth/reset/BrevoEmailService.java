package com.ecommerce.backend.auth.reset;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/**
 * Sends transactional OTP emails using Brevo's HTTPS REST API (port 443).
 * Using HTTPS instead of raw SMTP ensures reliable delivery on cloud hosts
 * such as Render Free Tier where outbound SMTP ports are blocked.
 */
@Service
public class BrevoEmailService {

    private static final Logger log = LoggerFactory.getLogger(BrevoEmailService.class);
    private static final String BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

    private final HttpClient httpClient;
    private final String apiKey;
    private final String senderEmail;
    private final String senderName;
    private final boolean devLogOtp;
    private final String siteUrl;

    public BrevoEmailService(
            @Value("${app.brevo.api-key:}") String apiKey,
            @Value("${app.brevo.sender-email:}") String senderEmail,
            @Value("${app.brevo.sender-name:ELYVANTRE}") String senderName,
            @Value("${app.mail.dev-log-otp:false}") boolean devLogOtp,
            @Value("${app.site.url:https://elyvantre-in.vercel.app}") String siteUrl
    ) {
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.senderEmail = senderEmail == null ? "" : senderEmail.trim();
        this.senderName = senderName == null || senderName.isBlank() ? "ELYVANTRE" : senderName.trim();
        this.devLogOtp = devLogOtp;
        this.siteUrl = (siteUrl == null || siteUrl.isBlank() ? "https://elyvantre-in.vercel.app" : siteUrl.trim())
                .replaceAll("/+$", "");
    }

    public void sendPasswordResetOtp(String toEmail, String firstName, String otp) {
        if (apiKey.isBlank() || senderEmail.isBlank()) {
            if (devLogOtp) {
                log.warn("[DEV ONLY] Brevo not configured. Password reset OTP for {}: {}", toEmail, otp);
                return;
            }
            log.error("Brevo email service is not configured (missing BREVO_API_KEY or BREVO_SENDER_EMAIL).");
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Email service is not configured yet. Please contact support."
            );
        }

        String safeName = (firstName == null || firstName.isBlank()) ? "there" : escapeHtml(firstName.trim());
        String htmlContent = """
                <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#faf9f7;color:#171717;border-radius:16px;border:1px solid #e7e1d7;">
                  <div style="text-align:center;margin-bottom:24px;">
                    <span style="display:inline-block;padding:8px 14px;background:#171717;color:#f3e6cc;border-radius:10px;font-weight:700;letter-spacing:3px;font-size:14px;">ELYVANTRE</span>
                  </div>
                  <h2 style="margin:0 0 12px;font-size:22px;color:#171717;">Reset your password</h2>
                  <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#525252;">
                    Hi %s, use the 6-digit verification code below to reset your ELYVANTRE password. This code expires in <strong>10 minutes</strong>.
                  </p>
                  <div style="text-align:center;margin:24px 0;padding:18px;background:#ffffff;border:1px dashed #c6a77a;border-radius:12px;">
                    <span style="font-family:monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#171717;">%s</span>
                  </div>
                  <p style="margin:0;font-size:12px;line-height:1.6;color:#737373;">
                    Never share this code with anyone. If you did not request a password reset, you can safely ignore this email.
                  </p>
                </div>
                """.formatted(safeName, otp);

        String payload = """
                {
                  "sender": {"name": "%s", "email": "%s"},
                  "to": [{"email": "%s"}],
                  "subject": "Your ELYVANTRE Password Reset Code",
                  "htmlContent": "%s"
                }
                """.formatted(
                escapeJson(senderName),
                escapeJson(senderEmail),
                escapeJson(toEmail),
                escapeJson(htmlContent)
        );

        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(BREVO_API_URL))
                    .timeout(Duration.ofSeconds(15))
                    .header("accept", "application/json")
                    .header("content-type", "application/json")
                    .header("api-key", apiKey)
                    .POST(HttpRequest.BodyPublishers.ofString(payload, StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.error("Brevo API returned status {} for OTP email: {}", response.statusCode(), response.body());
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Unable to send OTP email right now. Please try again shortly."
                );
            }
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("Failed to send OTP email via Brevo", ex);
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to send OTP email right now. Please try again shortly."
            );
        }
    }

    public void sendOrderPlacedEmail(com.ecommerce.backend.order.Order order) {
        if (apiKey.isBlank() || senderEmail.isBlank() || order == null || order.getEmail() == null) {
            return;
        }
        try {
            String safeName = escapeHtml(order.getFirstName() == null ? "there" : order.getFirstName());
            String html = """
                    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:32px 24px;background:#faf9f7;color:#171717;border-radius:16px;border:1px solid #e7e1d7;">
                      <div style="text-align:center;margin-bottom:20px;">
                        <span style="display:inline-block;padding:8px 14px;background:#171717;color:#f3e6cc;border-radius:10px;font-weight:700;letter-spacing:3px;font-size:14px;">ELYVANTRE</span>
                      </div>
                      <h2 style="margin:0 0 10px;font-size:22px;">Order Confirmed!</h2>
                      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#525252;">
                        Hi %s, thank you for shopping with ELYVANTRE. Your order <strong>%s</strong> has been placed successfully.
                      </p>
                      <div style="background:#ffffff;border:1px solid #e7e1d7;border-radius:12px;padding:16px;margin:16px 0;font-size:14px;">
                        <p style="margin:0 0 6px;"><strong>Order Number:</strong> %s</p>
                        <p style="margin:0 0 6px;"><strong>Payment Method:</strong> %s</p>
                        <p style="margin:0;"><strong>Total Amount:</strong> ₹%s</p>
                      </div>
                      <div style="text-align:center;margin-top:24px;">
                        <a href="%s/account/orders" style="display:inline-block;background:#171717;color:#f3e6cc;text-decoration:none;padding:12px 24px;border-radius:999px;font-size:13px;font-weight:700;">Track Your Order</a>
                      </div>
                    </div>
                    """.formatted(
                    safeName,
                    escapeHtml(order.getOrderNumber()),
                    escapeHtml(order.getOrderNumber()),
                    escapeHtml(String.valueOf(order.getPaymentMethod())),
                    order.getTotal() == null ? "0.00" : order.getTotal().toPlainString(),
                    siteUrl
            );
            sendEmailQuietly(order.getEmail(), "Order Confirmed: " + order.getOrderNumber(), html);
        } catch (Exception ex) {
            log.warn("Non-fatal: failed to send order placed email for {}", order.getOrderNumber(), ex);
        }
    }

    public void sendOrderStatusEmail(com.ecommerce.backend.order.Order order) {
        if (apiKey.isBlank() || senderEmail.isBlank() || order == null || order.getEmail() == null) {
            return;
        }
        try {
            String safeName = escapeHtml(order.getFirstName() == null ? "there" : order.getFirstName());
            String status = String.valueOf(order.getStatus());
            String trackingLine = (order.getTrackingId() != null && !order.getTrackingId().isBlank())
                    ? "<p style=\"margin:6px 0 0;\"><strong>Tracking ID:</strong> " + escapeHtml(order.getTrackingId()) + "</p>"
                    : "";
            String html = """
                    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:32px 24px;background:#faf9f7;color:#171717;border-radius:16px;border:1px solid #e7e1d7;">
                      <div style="text-align:center;margin-bottom:20px;">
                        <span style="display:inline-block;padding:8px 14px;background:#171717;color:#f3e6cc;border-radius:10px;font-weight:700;letter-spacing:3px;font-size:14px;">ELYVANTRE</span>
                      </div>
                      <h2 style="margin:0 0 10px;font-size:22px;">Order Status Updated: %s</h2>
                      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#525252;">
                        Hi %s, your order <strong>%s</strong> is now <strong>%s</strong>.
                      </p>
                      <div style="background:#ffffff;border:1px solid #e7e1d7;border-radius:12px;padding:16px;margin:16px 0;font-size:14px;">
                        <p style="margin:0;"><strong>Order Number:</strong> %s</p>
                        %s
                      </div>
                      <div style="text-align:center;margin-top:24px;">
                        <a href="%s/account/orders" style="display:inline-block;background:#171717;color:#f3e6cc;text-decoration:none;padding:12px 24px;border-radius:999px;font-size:13px;font-weight:700;">View Order Details</a>
                      </div>
                    </div>
                    """.formatted(
                    escapeHtml(status),
                    safeName,
                    escapeHtml(order.getOrderNumber()),
                    escapeHtml(status),
                    escapeHtml(order.getOrderNumber()),
                    trackingLine,
                    siteUrl
            );
            sendEmailQuietly(order.getEmail(), "Order " + order.getOrderNumber() + " — " + status, html);
        } catch (Exception ex) {
            log.warn("Non-fatal: failed to send order status email for {}", order.getOrderNumber(), ex);
        }
    }

    public void sendBackInStockEmail(String toEmail, String productName, String productSlug, String size, String color) {
        if (apiKey.isBlank() || senderEmail.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Brevo email service is not configured."
            );
        }
        String variantInfo = (size != null && !size.isBlank()) || (color != null && !color.isBlank())
                ? " (" + String.join(" / ", java.util.stream.Stream.of(size, color)
                        .filter(v -> v != null && !v.isBlank()).toList()) + ")"
                : "";
        String url = siteUrl + "/products/" + (productSlug == null ? "" : productSlug);
        String html = """
                <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#faf9f7;color:#171717;border-radius:16px;border:1px solid #e7e1d7;">
                  <div style="text-align:center;margin-bottom:20px;">
                    <span style="display:inline-block;padding:8px 14px;background:#171717;color:#f3e6cc;border-radius:10px;font-weight:700;letter-spacing:3px;font-size:14px;">ELYVANTRE</span>
                  </div>
                  <h2 style="margin:0 0 12px;font-size:22px;">It's Back in Stock!</h2>
                  <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#525252;">
                    Great news — <strong>%s%s</strong> is available again. Grab it before it sells out!
                  </p>
                  <div style="text-align:center;margin-top:24px;">
                    <a href="%s" style="display:inline-block;background:#171717;color:#f3e6cc;text-decoration:none;padding:12px 24px;border-radius:999px;font-size:13px;font-weight:700;">Shop Now</a>
                  </div>
                </div>
                """.formatted(escapeHtml(productName), escapeHtml(variantInfo), url);

        String payload = """
                {
                  "sender": {"name": "%s", "email": "%s"},
                  "to": [{"email": "%s"}],
                  "subject": "Back in Stock: %s",
                  "htmlContent": "%s"
                }
                """.formatted(
                escapeJson(senderName),
                escapeJson(senderEmail),
                escapeJson(toEmail),
                escapeJson(productName),
                escapeJson(html)
        );

        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(BREVO_API_URL))
                    .timeout(Duration.ofSeconds(15))
                    .header("accept", "application/json")
                    .header("content-type", "application/json")
                    .header("api-key", apiKey)
                    .POST(HttpRequest.BodyPublishers.ofString(payload, StandardCharsets.UTF_8))
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to deliver back-in-stock email.");
            }
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to deliver back-in-stock email.");
        }
    }

    private void sendEmailQuietly(String toEmail, String subject, String htmlContent) throws Exception {
        String payload = """
                {
                  "sender": {"name": "%s", "email": "%s"},
                  "to": [{"email": "%s"}],
                  "subject": "%s",
                  "htmlContent": "%s"
                }
                """.formatted(
                escapeJson(senderName),
                escapeJson(senderEmail),
                escapeJson(toEmail),
                escapeJson(subject),
                escapeJson(htmlContent)
        );
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(BREVO_API_URL))
                .timeout(Duration.ofSeconds(12))
                .header("accept", "application/json")
                .header("content-type", "application/json")
                .header("api-key", apiKey)
                .POST(HttpRequest.BodyPublishers.ofString(payload, StandardCharsets.UTF_8))
                .build();
        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            log.warn("Brevo returned {} for email '{}': {}", response.statusCode(), subject, response.body());
        }
    }

    private String escapeJson(String value) {
        return value
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\r", "")
                .replace("\n", "\\n");
    }

    private String escapeHtml(String value) {
        return value
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
