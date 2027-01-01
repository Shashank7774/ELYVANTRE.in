package com.ecommerce.backend.security;

import java.io.IOException;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Lightweight in-memory sliding-window rate limiter protecting sensitive
 * authentication and coupon-validation endpoints against brute force abuse.
 */
public class RateLimitFilter extends OncePerRequestFilter {

    private static final long WINDOW_MILLIS = 60_000L;

    private record Rule(int maxRequests, String label) {}

    private static final Map<String, Rule> RULES = Map.of(
            "POST:/api/auth/login", new Rule(10, "login"),
            "POST:/api/auth/register", new Rule(6, "register"),
            "POST:/api/coupons/validate", new Rule(20, "coupon"),
            "POST:/api/auth/forgot-password/send-otp", new Rule(5, "forgot-send"),
            "POST:/api/auth/forgot-password/verify-otp", new Rule(10, "forgot-verify"),
            "POST:/api/auth/forgot-password/reset-password", new Rule(6, "forgot-reset"),
            "POST:/api/newsletter/subscribe", new Rule(6, "newsletter"),
            "POST:/api/contact", new Rule(5, "contact")
    );

    private final Map<String, Deque<Long>> buckets = new ConcurrentHashMap<>();

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        String key = request.getMethod().toUpperCase() + ":" + request.getRequestURI();
        Rule rule = RULES.get(key);
        if (rule == null) {
            filterChain.doFilter(request, response);
            return;
        }

        String clientIp = extractClientIp(request);
        String bucketKey = rule.label() + ":" + clientIp;
        long now = Instant.now().toEpochMilli();
        long cutoff = now - WINDOW_MILLIS;

        boolean allowed;
        long retryAfterSeconds = 60;

        Deque<Long> deque = buckets.computeIfAbsent(bucketKey, k -> new ArrayDeque<>());
        synchronized (deque) {
            while (!deque.isEmpty() && deque.peekFirst() <= cutoff) {
                deque.pollFirst();
            }
            if (deque.size() < rule.maxRequests()) {
                deque.addLast(now);
                allowed = true;
            } else {
                long oldest = deque.peekFirst() != null ? deque.peekFirst() : now;
                retryAfterSeconds = Math.max(1L, ((oldest + WINDOW_MILLIS) - now + 999L) / 1000L);
                allowed = false;
            }
        }

        if (!allowed) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setHeader("Retry-After", String.valueOf(retryAfterSeconds));
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write(
                    "{\"message\":\"Too many requests. Please try again in " + retryAfterSeconds + " seconds.\"}"
            );
            return;
        }

        filterChain.doFilter(request, response);
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        String remote = request.getRemoteAddr();
        return remote == null ? "unknown" : remote;
    }
}
