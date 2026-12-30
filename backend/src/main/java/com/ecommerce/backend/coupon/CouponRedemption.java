package com.ecommerce.backend.coupon;

import java.time.LocalDateTime;

import com.ecommerce.backend.order.Order;
import com.ecommerce.backend.user.User;

import jakarta.persistence.*;

@Entity
@Table(name = "coupon_redemptions", indexes = {
        @Index(name = "idx_coupon_user", columnList = "coupon_id,user_id")
})
public class CouponRedemption {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "coupon_id", nullable = false)
    private Coupon coupon;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @Column(nullable = false)
    private LocalDateTime redeemedAt;

    @PrePersist
    public void onCreate() {
        redeemedAt = LocalDateTime.now();
    }

    public void setCoupon(Coupon coupon) {
        this.coupon = coupon;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public void setOrder(Order order) {
        this.order = order;
    }
}