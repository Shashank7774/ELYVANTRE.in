package com.ecommerce.backend.coupon;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecommerce.backend.coupon.dto.*;
import com.ecommerce.backend.order.Order;
import com.ecommerce.backend.user.User;

@Service
public class CouponService {

    private final CouponRepository couponRepository;
    private final CouponRedemptionRepository redemptionRepository;

    public CouponService(
            CouponRepository couponRepository,
            CouponRedemptionRepository redemptionRepository) {
        this.couponRepository = couponRepository;
        this.redemptionRepository = redemptionRepository;
    }

    // CREATE COUPON

    @Transactional
    public CouponResponse create(CreateCouponRequest request) {

        validateDefinition(
                request.type(),
                request.discountValue(),
                request.maximumDiscount(),
                request.minimumOrderAmount(),
                request.totalUsageLimit(),
                request.perCustomerUsageLimit(),
                request.startAt(),
                request.expiresAt());

        String code = normalize(request.code());

        if (couponRepository.existsByCodeIgnoreCase(code)) {
            throw new IllegalArgumentException(
                    "Coupon code already exists");
        }

        Coupon coupon = new Coupon();

        coupon.setCode(code);
        coupon.setDescription(request.description());
        coupon.setType(request.type());
        coupon.setDiscountValue(request.discountValue());
        coupon.setMaximumDiscount(request.maximumDiscount());
        coupon.setMinimumOrderAmount(request.minimumOrderAmount());
        coupon.setTotalUsageLimit(request.totalUsageLimit());
        coupon.setPerCustomerUsageLimit(request.perCustomerUsageLimit());
        coupon.setStartAt(request.startAt());
        coupon.setExpiresAt(request.expiresAt());
        coupon.setActive(request.active() == null || request.active());

        return toResponse(couponRepository.save(coupon));
    }

    // UPDATE COUPON

    @Transactional
    public CouponResponse update(
            Long id,
            UpdateCouponRequest request) {

        validateDefinition(
                request.type(),
                request.discountValue(),
                request.maximumDiscount(),
                request.minimumOrderAmount(),
                request.totalUsageLimit(),
                request.perCustomerUsageLimit(),
                request.startAt(),
                request.expiresAt());

        Coupon coupon = couponRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new IllegalArgumentException("Coupon not found"));

        String code = normalize(request.code());

        couponRepository.findByCodeIgnoreCase(code)
                .ifPresent(existing -> {
                    if (!existing.getId().equals(id)) {
                        throw new IllegalArgumentException(
                                "Coupon code already exists");
                    }
                });

        if (request.totalUsageLimit() < coupon.getUsedCount()) {
            throw new IllegalArgumentException(
                    "Usage limit cannot be less than already used count");
        }

        coupon.setCode(code);
        coupon.setDescription(request.description());
        coupon.setType(request.type());
        coupon.setDiscountValue(request.discountValue());
        coupon.setMaximumDiscount(request.maximumDiscount());
        coupon.setMinimumOrderAmount(request.minimumOrderAmount());
        coupon.setTotalUsageLimit(request.totalUsageLimit());
        coupon.setPerCustomerUsageLimit(request.perCustomerUsageLimit());
        coupon.setStartAt(request.startAt());
        coupon.setExpiresAt(request.expiresAt());
        coupon.setActive(request.active());

        return toResponse(couponRepository.save(coupon));
    }

    // GET ALL COUPONS

    @Transactional(readOnly = true)
    public Page<CouponResponse> getAll(Pageable pageable) {

        return couponRepository
                .findAllByOrderByCreatedAtDesc(pageable)
                .map(this::toResponse);
    }

    // GET COUPON BY ID

    @Transactional(readOnly = true)
    public CouponResponse getById(Long id) {

        Coupon coupon = couponRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Coupon not found"));

        return toResponse(coupon);
    }

    // GET ACTIVE / INACTIVE COUPONS

    @Transactional(readOnly = true)
    public Page<CouponResponse> getByStatus(
            boolean active,
            Pageable pageable) {

        return couponRepository
                .findByActiveOrderByCreatedAtDesc(active, pageable)
                .map(this::toResponse);
    }

    // CUSTOMER AVAILABLE COUPONS

    @Transactional(readOnly = true)
    public Page<CouponResponse> getCurrentlyAvailable(
            Pageable pageable) {

        return couponRepository
                .findAvailableNow(LocalDateTime.now(), pageable)
                .map(this::toResponse);
    }

    // ACTIVATE / DEACTIVATE

    @Transactional
    public CouponResponse setActive(
            Long id,
            boolean active) {

        Coupon coupon = couponRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new IllegalArgumentException("Coupon not found"));

        coupon.setActive(active);

        return toResponse(couponRepository.save(coupon));
    }

    // DELETE COUPON

    @Transactional
    public void delete(Long id) {

        Coupon coupon = couponRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new IllegalArgumentException("Coupon not found"));

        if (coupon.getUsedCount() > 0 ||
                redemptionRepository.countByCouponId(id) > 0) {
            throw new IllegalArgumentException(
                    "Coupon has redemption history. Deactivate it instead.");
        }

        couponRepository.delete(coupon);
    }

    // VALIDATE COUPON FOR CHECKOUT PREVIEW

    @Transactional(readOnly = true)
    public CouponValidationResponse validateForCustomer(
            String code,
            BigDecimal subtotal,
            Long userId) {

        Coupon coupon = couponRepository
                .findByCodeIgnoreCase(normalize(code))
                .orElseThrow(() -> new IllegalArgumentException("Invalid coupon code"));

        validateEligibility(coupon, subtotal, userId);

        BigDecimal discount = calculateDiscount(coupon, subtotal);

        return new CouponValidationResponse(
                true,
                coupon.getCode(),
                "Coupon applied successfully",
                money(subtotal),
                discount,
                money(subtotal.subtract(discount)));
    }

    // LOCK COUPON DURING ORDER PLACEMENT

    @Transactional
    public CouponQuote lockAndCalculate(
            String code,
            BigDecimal subtotal,
            Long userId) {

        if (code == null || code.isBlank()) {
            return null;
        }

        Coupon coupon = couponRepository
                .findByCodeForUpdate(normalize(code))
                .orElseThrow(() -> new IllegalArgumentException("Invalid coupon code"));

        validateEligibility(coupon, subtotal, userId);

        return new CouponQuote(
                coupon,
                calculateDiscount(coupon, subtotal));
    }

    // RECORD SUCCESSFUL COUPON USAGE

    @Transactional
    public void recordRedemption(
            CouponQuote quote,
            User user,
            Order order) {

        if (quote == null) {
            return;
        }

        Coupon coupon = quote.coupon();

        if (coupon.getUsedCount() >= coupon.getTotalUsageLimit()) {
            throw new IllegalArgumentException(
                    "Coupon usage limit reached");
        }

        coupon.setUsedCount(coupon.getUsedCount() + 1);

        couponRepository.save(coupon);

        CouponRedemption redemption = new CouponRedemption();

        redemption.setCoupon(coupon);
        redemption.setUser(user);
        redemption.setOrder(order);

        redemptionRepository.save(redemption);
    }

    // CHECK COUPON ELIGIBILITY

    private void validateEligibility(
            Coupon coupon,
            BigDecimal subtotal,
            Long userId) {

        LocalDateTime now = LocalDateTime.now();

        if (!coupon.isActive()) {
            throw new IllegalArgumentException("Coupon is inactive");
        }

        if (now.isBefore(coupon.getStartAt())) {
            throw new IllegalArgumentException(
                    "Coupon is not active yet");
        }

        if (now.isAfter(coupon.getExpiresAt())) {
            throw new IllegalArgumentException("Coupon has expired");
        }

        if (coupon.getUsedCount() >= coupon.getTotalUsageLimit()) {
            throw new IllegalArgumentException(
                    "Coupon usage limit reached");
        }

        if (subtotal == null ||
                subtotal.compareTo(coupon.getMinimumOrderAmount()) < 0) {
            throw new IllegalArgumentException(
                    "Minimum order amount is ₹"
                            + coupon.getMinimumOrderAmount());
        }

        long customerUses = redemptionRepository.countByCouponIdAndUserId(
                coupon.getId(),
                userId);

        if (customerUses >= coupon.getPerCustomerUsageLimit()) {
            throw new IllegalArgumentException(
                    "You have already used this coupon maximum times");
        }
    }

    // CALCULATE DISCOUNT

    private BigDecimal calculateDiscount(
            Coupon coupon,
            BigDecimal subtotal) {

        BigDecimal discount;

        if (coupon.getType() == CouponType.PERCENTAGE) {

            discount = subtotal
                    .multiply(coupon.getDiscountValue())
                    .divide(
                            new BigDecimal("100"),
                            2,
                            RoundingMode.HALF_UP);

        } else {

            discount = coupon.getDiscountValue();
        }

        if (coupon.getMaximumDiscount() != null) {
            discount = discount.min(coupon.getMaximumDiscount());
        }

        return money(
                discount.min(subtotal).max(BigDecimal.ZERO));
    }

    // VALIDATE COUPON CONFIGURATION

    private void validateDefinition(
            CouponType type,
            BigDecimal value,
            BigDecimal maxDiscount,
            BigDecimal minimum,
            Integer totalLimit,
            Integer perCustomerLimit,
            LocalDateTime start,
            LocalDateTime expiry) {

        if (type == null || value == null || value.signum() <= 0) {
            throw new IllegalArgumentException(
                    "Invalid discount type or value");
        }

        if (type == CouponType.PERCENTAGE &&
                value.compareTo(new BigDecimal("100")) > 0) {
            throw new IllegalArgumentException(
                    "Percentage discount cannot exceed 100");
        }

        if (maxDiscount != null && maxDiscount.signum() < 0) {
            throw new IllegalArgumentException(
                    "Maximum discount cannot be negative");
        }

        if (minimum == null || minimum.signum() < 0) {
            throw new IllegalArgumentException(
                    "Invalid minimum order amount");
        }

        if (totalLimit == null || totalLimit < 1 ||
                perCustomerLimit == null || perCustomerLimit < 1) {
            throw new IllegalArgumentException(
                    "Usage limits must be at least 1");
        }

        if (start == null ||
                expiry == null ||
                !expiry.isAfter(start)) {
            throw new IllegalArgumentException(
                    "Expiry must be after start date");
        }
    }

    private String normalize(String code) {

        if (code == null || code.isBlank()) {
            throw new IllegalArgumentException(
                    "Coupon code is required");
        }

        return code.trim().toUpperCase();
    }

    private BigDecimal money(BigDecimal value) {

        return value.setScale(2, RoundingMode.HALF_UP);
    }

    private CouponResponse toResponse(Coupon c) {

        return new CouponResponse(
                c.getId(),
                c.getCode(),
                c.getDescription(),
                c.getType(),
                c.getDiscountValue(),
                c.getMaximumDiscount(),
                c.getMinimumOrderAmount(),
                c.getTotalUsageLimit(),
                c.getPerCustomerUsageLimit(),
                c.getUsedCount(),
                c.getStartAt(),
                c.getExpiresAt(),
                c.isActive(),
                c.getCreatedAt(),
                c.getUpdatedAt());
    }

    public record CouponQuote(
            Coupon coupon,
            BigDecimal discountAmount) {
    }
}