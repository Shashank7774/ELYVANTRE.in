package com.ecommerce.backend.settings;

import java.time.OffsetDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name = "store_settings")
public class StoreSettings {

    @Id
    private Long id = 1L;

    @Column(name = "announcement_enabled", nullable = false)
    private boolean announcementEnabled = true;

    @Column(name = "announcement_text_1", length = 200)
    private String announcementText1 = "Free delivery on orders above ₹999";
    @Column(name = "announcement_href_1", length = 200)
    private String announcementHref1 = "/shop";
    @Column(name = "announcement_cta_1", length = 60)
    private String announcementCta1 = "Shop now";

    @Column(name = "announcement_text_2", length = 200)
    private String announcementText2 = "New season collections for Men, Women, Boys, Girls & Baby";
    @Column(name = "announcement_href_2", length = 200)
    private String announcementHref2 = "/mens-wear";
    @Column(name = "announcement_cta_2", length = 60)
    private String announcementCta2 = "Explore";

    @Column(name = "announcement_text_3", length = 200)
    private String announcementText3 = "Up to 30% off selected styles in Deals & Offers";
    @Column(name = "announcement_href_3", length = 200)
    private String announcementHref3 = "/deals";
    @Column(name = "announcement_cta_3", length = 60)
    private String announcementCta3 = "View deals";

    @Column(name = "free_shipping_threshold", nullable = false)
    private Integer freeShippingThreshold = 999;

    @Column(name = "support_email", length = 200)
    private String supportEmail;

    @Column(name = "whatsapp_number", length = 30)
    private String whatsappNumber;

    @Column(name = "maintenance_banner_enabled", nullable = false)
    private boolean maintenanceBannerEnabled = false;

    @Column(name = "maintenance_message", length = 300)
    private String maintenanceMessage;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    public StoreSettings() {
    }

    @PrePersist
    @PreUpdate
    void touch() {
        this.updatedAt = OffsetDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public boolean isAnnouncementEnabled() { return announcementEnabled; }
    public void setAnnouncementEnabled(boolean announcementEnabled) { this.announcementEnabled = announcementEnabled; }
    public String getAnnouncementText1() { return announcementText1; }
    public void setAnnouncementText1(String announcementText1) { this.announcementText1 = announcementText1; }
    public String getAnnouncementHref1() { return announcementHref1; }
    public void setAnnouncementHref1(String announcementHref1) { this.announcementHref1 = announcementHref1; }
    public String getAnnouncementCta1() { return announcementCta1; }
    public void setAnnouncementCta1(String announcementCta1) { this.announcementCta1 = announcementCta1; }
    public String getAnnouncementText2() { return announcementText2; }
    public void setAnnouncementText2(String announcementText2) { this.announcementText2 = announcementText2; }
    public String getAnnouncementHref2() { return announcementHref2; }
    public void setAnnouncementHref2(String announcementHref2) { this.announcementHref2 = announcementHref2; }
    public String getAnnouncementCta2() { return announcementCta2; }
    public void setAnnouncementCta2(String announcementCta2) { this.announcementCta2 = announcementCta2; }
    public String getAnnouncementText3() { return announcementText3; }
    public void setAnnouncementText3(String announcementText3) { this.announcementText3 = announcementText3; }
    public String getAnnouncementHref3() { return announcementHref3; }
    public void setAnnouncementHref3(String announcementHref3) { this.announcementHref3 = announcementHref3; }
    public String getAnnouncementCta3() { return announcementCta3; }
    public void setAnnouncementCta3(String announcementCta3) { this.announcementCta3 = announcementCta3; }
    public Integer getFreeShippingThreshold() { return freeShippingThreshold; }
    public void setFreeShippingThreshold(Integer freeShippingThreshold) { this.freeShippingThreshold = freeShippingThreshold; }
    public String getSupportEmail() { return supportEmail; }
    public void setSupportEmail(String supportEmail) { this.supportEmail = supportEmail; }
    public String getWhatsappNumber() { return whatsappNumber; }
    public void setWhatsappNumber(String whatsappNumber) { this.whatsappNumber = whatsappNumber; }
    public boolean isMaintenanceBannerEnabled() { return maintenanceBannerEnabled; }
    public void setMaintenanceBannerEnabled(boolean maintenanceBannerEnabled) { this.maintenanceBannerEnabled = maintenanceBannerEnabled; }
    public String getMaintenanceMessage() { return maintenanceMessage; }
    public void setMaintenanceMessage(String maintenanceMessage) { this.maintenanceMessage = maintenanceMessage; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
}
