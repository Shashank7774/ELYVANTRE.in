package com.ecommerce.backend.newsletter;

import java.time.OffsetDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(
        name = "newsletter_subscribers",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_newsletter_email", columnNames = "email")
        }
)
public class NewsletterSubscriber {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 255)
    private String email;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "subscribed_at", nullable = false)
    private OffsetDateTime subscribedAt;

    public NewsletterSubscriber() {
    }

    public NewsletterSubscriber(String email) {
        this.email = email;
        this.active = true;
    }

    @PrePersist
    void onCreate() {
        this.subscribedAt = OffsetDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public OffsetDateTime getSubscribedAt() {
        return subscribedAt;
    }
}
