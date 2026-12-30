package com.ecommerce.backend.coupon;

import java.time.LocalDateTime;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

public interface CouponRepository
    extends JpaRepository<Coupon, Long> {

  Optional<Coupon> findByCodeIgnoreCase(String code);

  boolean existsByCodeIgnoreCase(String code);

  Page<Coupon> findAllByOrderByCreatedAtDesc(
      Pageable pageable);

  Page<Coupon> findByActiveOrderByCreatedAtDesc(
      boolean active,
      Pageable pageable);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("""
          SELECT c FROM Coupon c
          WHERE UPPER(c.code) = UPPER(:code)
      """)
  Optional<Coupon> findByCodeForUpdate(
      @Param("code") String code);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("""
          SELECT c FROM Coupon c
          WHERE c.id = :id
      """)
  Optional<Coupon> findByIdForUpdate(
      @Param("id") Long id);

  @Query("""
          SELECT c FROM Coupon c
          WHERE c.active = true
          AND c.startAt <= :now
          AND c.expiresAt >= :now
          AND c.usedCount < c.totalUsageLimit
          ORDER BY c.expiresAt ASC
      """)
  Page<Coupon> findAvailableNow(
      @Param("now") LocalDateTime now,
      Pageable pageable);
}