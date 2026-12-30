package com.ecommerce.backend.coupon;

import com.ecommerce.backend.coupon.dto.*;
import com.ecommerce.backend.user.UserRepository;

import jakarta.validation.Valid;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
public class CouponController {

    private final CouponService couponService;
    private final UserRepository userRepository;

    public CouponController(
            CouponService couponService,
            UserRepository userRepository) {
        this.couponService = couponService;
        this.userRepository = userRepository;
    }

    // ADMIN: GET ALL COUPONS

    @GetMapping("/api/admin/coupons")
    public Page<CouponResponse> getCoupons(
            @RequestParam(required = false) Boolean active,
            Pageable pageable) {

        if (active == null) {
            return couponService.getAll(pageable);
        }

        return couponService.getByStatus(active, pageable);
    }

    // ADMIN: GET COUPON

    @GetMapping("/api/admin/coupons/{id}")
    public CouponResponse getCoupon(
            @PathVariable Long id) {
        return couponService.getById(id);
    }

    // ADMIN: CREATE COUPON

    @PostMapping("/api/admin/coupons")
    public ResponseEntity<CouponResponse> createCoupon(
            @Valid @RequestBody CreateCouponRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(couponService.create(request));
    }

    // ADMIN: UPDATE COUPON

    @PutMapping("/api/admin/coupons/{id}")
    public CouponResponse updateCoupon(
            @PathVariable Long id,
            @Valid @RequestBody UpdateCouponRequest request) {

        return couponService.update(id, request);
    }

    // ADMIN: ACTIVATE / DEACTIVATE

    @PatchMapping("/api/admin/coupons/{id}/status")
    public CouponResponse updateStatus(
            @PathVariable Long id,
            @RequestParam boolean active) {

        return couponService.setActive(id, active);
    }

    // ADMIN: DELETE COUPON

    @DeleteMapping("/api/admin/coupons/{id}")
    public ResponseEntity<Void> deleteCoupon(
            @PathVariable Long id) {

        couponService.delete(id);

        return ResponseEntity.noContent().build();
    }

    // CUSTOMER: AVAILABLE COUPONS

    @GetMapping("/api/coupons/available")
    public Page<CouponResponse> getAvailableCoupons(
            Pageable pageable) {

        return couponService.getCurrentlyAvailable(pageable);
    }

    // CUSTOMER: VALIDATE COUPON

    @PostMapping("/api/coupons/validate")
    public CouponValidationResponse validateCoupon(
            @Valid @RequestBody ValidateCouponRequest request,
            Authentication authentication) {

        var user = userRepository
                .findByEmail(
                        authentication.getName().trim().toLowerCase())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Authenticated user not found"));

        return couponService.validateForCustomer(
                request.code(),
                request.cartSubtotal(),
                user.getId());
    }
}