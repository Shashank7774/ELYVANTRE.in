package com.ecommerce.backend.settings;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

@RestController
public class StoreSettingsController {

    public record StoreSettingsRequest(
            Boolean announcementEnabled,
            @Size(max = 200) String announcementText1,
            @Size(max = 200) String announcementHref1,
            @Size(max = 60) String announcementCta1,
            @Size(max = 200) String announcementText2,
            @Size(max = 200) String announcementHref2,
            @Size(max = 60) String announcementCta2,
            @Size(max = 200) String announcementText3,
            @Size(max = 200) String announcementHref3,
            @Size(max = 60) String announcementCta3,
            @Min(0) Integer freeShippingThreshold,
            @Size(max = 200) String supportEmail,
            @Size(max = 30) String whatsappNumber,
            Boolean maintenanceBannerEnabled,
            @Size(max = 300) String maintenanceMessage
    ) {}

    private final StoreSettingsRepository repository;

    public StoreSettingsController(StoreSettingsRepository repository) {
        this.repository = repository;
    }

    @GetMapping("/api/settings")
    public StoreSettings getPublicSettings() {
        return repository.findById(1L).orElseGet(StoreSettings::new);
    }

    @PutMapping("/api/admin/settings")
    public StoreSettings updateSettings(@Valid @RequestBody StoreSettingsRequest request) {
        StoreSettings settings = repository.findById(1L).orElseGet(() -> {
            StoreSettings created = new StoreSettings();
            created.setId(1L);
            return created;
        });

        settings.setAnnouncementEnabled(request.announcementEnabled() == null || request.announcementEnabled());
        settings.setAnnouncementText1(clean(request.announcementText1()));
        settings.setAnnouncementHref1(clean(request.announcementHref1()));
        settings.setAnnouncementCta1(clean(request.announcementCta1()));
        settings.setAnnouncementText2(clean(request.announcementText2()));
        settings.setAnnouncementHref2(clean(request.announcementHref2()));
        settings.setAnnouncementCta2(clean(request.announcementCta2()));
        settings.setAnnouncementText3(clean(request.announcementText3()));
        settings.setAnnouncementHref3(clean(request.announcementHref3()));
        settings.setAnnouncementCta3(clean(request.announcementCta3()));
        settings.setFreeShippingThreshold(request.freeShippingThreshold() == null ? 999 : request.freeShippingThreshold());
        settings.setSupportEmail(clean(request.supportEmail()));
        settings.setWhatsappNumber(clean(request.whatsappNumber()));
        settings.setMaintenanceBannerEnabled(Boolean.TRUE.equals(request.maintenanceBannerEnabled()));
        settings.setMaintenanceMessage(clean(request.maintenanceMessage()));

        return repository.save(settings);
    }

    private String clean(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
