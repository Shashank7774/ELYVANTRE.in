package com.ecommerce.backend.security;

import java.util.Arrays;
import java.util.List;

import jakarta.servlet.http.HttpServletResponse;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;

import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;

import org.springframework.security.config.http.SessionCreationPolicy;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final CustomUserDetailsService userDetailsService;
    private final String allowedOrigins;
    private final boolean cookieSecure;
    private final String cookieSameSite;

    public SecurityConfig(
            CustomUserDetailsService userDetailsService,
            @Value("${app.cors.allowed-origins:http://localhost:3000}")
            String allowedOrigins,
            @Value("${app.cookie.secure:false}")
            boolean cookieSecure,
            @Value("${app.cookie.same-site:Lax}")
            String cookieSameSite
    ) {
        this.userDetailsService =
                userDetailsService;
        this.allowedOrigins =
                allowedOrigins;
        this.cookieSecure =
                cookieSecure;
        this.cookieSameSite =
                cookieSameSite;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http
    ) throws Exception {

        CookieCsrfTokenRepository csrfTokenRepository =
                CookieCsrfTokenRepository.withHttpOnlyFalse();
        csrfTokenRepository.setCookieCustomizer(cookie -> {
            cookie.secure(cookieSecure);
            cookie.sameSite(cookieSameSite);
            cookie.path("/");
        });

        CsrfTokenRequestAttributeHandler csrfRequestHandler =
                new CsrfTokenRequestAttributeHandler();

        http
            .addFilterBefore(
                    new RateLimitFilter(),
                    UsernamePasswordAuthenticationFilter.class
            )

            // ==========================================
            // CORS
            // ==========================================

            .cors(cors ->
                    cors.configurationSource(
                            corsConfigurationSource()
                    )
            )

            // ==========================================
            // CSRF
            // ==========================================

            .csrf(csrf ->
                    csrf
                        .csrfTokenRepository(
                                csrfTokenRepository
                        )
                        .csrfTokenRequestHandler(
                                csrfRequestHandler
                        )
            )

            // ==========================================
            // SESSION
            // ==========================================

            .sessionManagement(session ->
                    session.sessionCreationPolicy(
                            SessionCreationPolicy.IF_REQUIRED
                    )
            )

            // ==========================================
            // EXCEPTION HANDLING
            // ==========================================

            .exceptionHandling(exception ->
                    exception.authenticationEntryPoint(
                            restAuthenticationEntryPoint()
                    )
            )

            // ==========================================
            // AUTHORIZATION
            // ==========================================

            .authorizeHttpRequests(auth -> {

                // --------------------------------------
                // Public Authentication APIs
                // --------------------------------------

                auth.requestMatchers(
                        "/api/auth/login",
                        "/api/auth/register",
                        "/api/auth/csrf",
                        "/api/auth/forgot-password/**"
                ).permitAll();

                // --------------------------------------
                // Authenticated Customer APIs
                // --------------------------------------

                auth.requestMatchers(
                        "/api/auth/me"
                ).authenticated();

                auth.requestMatchers(
                        "/api/auth/logout"
                ).authenticated();

                // --------------------------------------
                // Public Product APIs & Uploaded Media
                // --------------------------------------

                auth.requestMatchers(
                        HttpMethod.GET,
                        "/api/health"
                ).permitAll();

                auth.requestMatchers(
                        HttpMethod.HEAD,
                        "/api/health"
                ).permitAll();

                auth.requestMatchers(
                        HttpMethod.GET,
                        "/api/products/**"
                ).permitAll();

                auth.requestMatchers(
                        HttpMethod.GET,
                        "/api/banners/**",
                        "/api/settings",
                        "/api/questions/product/**"
                ).permitAll();

                auth.requestMatchers(
                        HttpMethod.GET,
                        "/uploads/products/**"
                ).permitAll();

                // --------------------------------------
                // Public Review & Coupon Read APIs
                // --------------------------------------

                auth.requestMatchers(
                        HttpMethod.GET,
                        "/api/reviews/product/**"
                ).permitAll();

                auth.requestMatchers(
                        HttpMethod.GET,
                        "/api/coupons/available"
                ).permitAll();

                auth.requestMatchers(
                        HttpMethod.POST,
                        "/api/stock-alerts",
                        "/api/newsletter/subscribe",
                        "/api/contact",
                        "/api/orders/track",
                        "/api/questions"
                ).permitAll();

                // --------------------------------------
                // Customer Review Write APIs
                // --------------------------------------

                auth.requestMatchers(
                        "/api/reviews/**"
                ).authenticated();

                // --------------------------------------
                // ADMIN ONLY APIs
                // --------------------------------------
                //
                // Only users having ROLE_ADMIN
                // can access these endpoints.
                //
                // CUSTOMER -> 403 Forbidden
                // ADMIN    -> allowed
                //
                // --------------------------------------

                auth.requestMatchers(
                        "/api/admin/**"
                ).hasRole("ADMIN");

                // --------------------------------------
                // Customer Wishlist, Order, Return,
                // Replacement & Coupon Validation APIs
                // --------------------------------------

                auth.requestMatchers(
                        "/api/wishlist/**"
                ).authenticated();

                auth.requestMatchers(
                        "/api/addresses/**"
                ).authenticated();

                auth.requestMatchers(
                        "/api/cart/**"
                ).authenticated();

                auth.requestMatchers(
                        "/api/orders/**"
                ).authenticated();

                auth.requestMatchers(
                        "/api/returns/**"
                ).authenticated();

                auth.requestMatchers(
                        "/api/replacements/**"
                ).authenticated();

                auth.requestMatchers(
                        "/api/coupons/validate"
                ).authenticated();

                // --------------------------------------
                // Fail-closed for all other endpoints
                // --------------------------------------

                auth.anyRequest().authenticated();
            });

        return http.build();
    }

    // ==========================================
    // CORS Configuration
    // ==========================================

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration =
                new CorsConfiguration();

        List<String> origins =
                Arrays.stream(allowedOrigins.split(","))
                        .map(String::trim)
                        .filter(origin -> !origin.isEmpty())
                        .toList();

        configuration.setAllowedOrigins(
                origins.isEmpty()
                        ? List.of("http://localhost:3000")
                        : origins
        );

        configuration.setAllowCredentials(
                true
        );

        configuration.setAllowedMethods(
                java.util.List.of(
                        "GET",
                        "POST",
                        "PUT",
                        "PATCH",
                        "DELETE",
                        "OPTIONS"
                )
        );

        configuration.setAllowedHeaders(
                java.util.List.of(
                        "Content-Type",
                        "X-XSRF-TOKEN",
                        "X-Requested-With",
                        "Accept",
                        "Origin"
                )
        );

        configuration.setExposedHeaders(
                java.util.List.of(
                        "Set-Cookie"
                )
        );

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration(
                "/**",
                configuration
        );

        return source;
    }

    // ==========================================
    // Authentication Entry Point
    // ==========================================

    @Bean
    public AuthenticationEntryPoint
    restAuthenticationEntryPoint() {

        return (
                request,
                response,
                exception
        ) -> response.sendError(
                HttpServletResponse.SC_UNAUTHORIZED,
                "Authentication required."
        );
    }

    // ==========================================
    // Authentication Manager
    // ==========================================

    @Bean
    public AuthenticationManager
    authenticationManager(
            AuthenticationConfiguration configuration
    ) throws Exception {

        return configuration.getAuthenticationManager();
    }

    // ==========================================
    // Authentication Provider
    // ==========================================

    @Bean
    public DaoAuthenticationProvider
    authenticationProvider() {

        DaoAuthenticationProvider provider =
                new DaoAuthenticationProvider(
                        userDetailsService
                );

        provider.setPasswordEncoder(
                passwordEncoder()
        );

        return provider;
    }

    // ==========================================
    // Password Encoder
    // ==========================================

    @Bean
    public PasswordEncoder passwordEncoder() {

        return new BCryptPasswordEncoder();
    }
}