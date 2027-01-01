package com.ecommerce.backend.banner;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.ecommerce.backend.upload.ProductImageStorageService;
import com.ecommerce.backend.upload.ProductImageUploadResponse;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@RestController
public class BannerController {

    public record BannerRequest(
            @Size(max = 30) String placement,
            @Size(max = 120) String eyebrow,
            @NotBlank(message = "Title is required") @Size(max = 180) String title,
            @Size(max = 80) String highlightWord,
            @Size(max = 450) String subtitle,
            @NotBlank(message = "Image URL is required") @Size(max = 500) String imageUrl,
            @Size(max = 80) String ctaLabel,
            @Size(max = 250) String ctaHref,
            @Size(max = 80) String secondaryCtaLabel,
            @Size(max = 250) String secondaryCtaHref,
            Integer displayOrder,
            Boolean active
    ) {}

    private final BannerRepository bannerRepository;
    private final ProductImageStorageService storageService;

    public BannerController(
            BannerRepository bannerRepository,
            ProductImageStorageService storageService
    ) {
        this.bannerRepository = bannerRepository;
        this.storageService = storageService;
    }

    // PUBLIC: active storefront banners
    @GetMapping("/api/banners")
    public List<Banner> listPublicBanners(
            @RequestParam(defaultValue = "HERO") String placement
    ) {
        return bannerRepository.findByPlacementIgnoreCaseAndActiveTrueOrderByDisplayOrderAscIdAsc(
                placement.trim()
        );
    }

    // ADMIN: list all banners
    @GetMapping("/api/admin/banners")
    public List<Banner> listAllBanners() {
        return bannerRepository.findAllByOrderByPlacementAscDisplayOrderAscIdAsc();
    }

    // ADMIN: upload banner image (Cloudinary or local fallback)
    @PostMapping(value = "/api/admin/banners/upload-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ProductImageUploadResponse uploadBannerImage(@RequestParam("file") MultipartFile file) {
        return storageService.store(file, "elyvantre/banners");
    }

    // ADMIN: create banner
    @PostMapping("/api/admin/banners")
    public ResponseEntity<Banner> createBanner(@Valid @RequestBody BannerRequest request) {
        Banner banner = new Banner();
        applyRequest(banner, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(bannerRepository.save(banner));
    }

    // ADMIN: update banner
    @PutMapping("/api/admin/banners/{id}")
    public Banner updateBanner(
            @PathVariable Long id,
            @Valid @RequestBody BannerRequest request
    ) {
        Banner banner = bannerRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Banner not found."));
        applyRequest(banner, request);
        return bannerRepository.save(banner);
    }

    // ADMIN: toggle active status
    @PatchMapping("/api/admin/banners/{id}/toggle")
    public Banner toggleBanner(@PathVariable Long id) {
        Banner banner = bannerRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Banner not found."));
        banner.setActive(!banner.isActive());
        return bannerRepository.save(banner);
    }

    // ADMIN: delete banner
    @DeleteMapping("/api/admin/banners/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteBanner(@PathVariable Long id) {
        if (!bannerRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Banner not found.");
        }
        bannerRepository.deleteById(id);
    }

    private void applyRequest(Banner banner, BannerRequest request) {
        String placement = request.placement() == null || request.placement().isBlank()
                ? "HERO"
                : request.placement().trim().toUpperCase();
        if (!placement.equals("HERO") && !placement.equals("PROMO")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Placement must be HERO or PROMO.");
        }

        banner.setPlacement(placement);
        banner.setEyebrow(clean(request.eyebrow()));
        banner.setTitle(request.title().trim());
        banner.setHighlightWord(clean(request.highlightWord()));
        banner.setSubtitle(clean(request.subtitle()));
        banner.setImageUrl(request.imageUrl().trim());
        banner.setCtaLabel(clean(request.ctaLabel()));
        banner.setCtaHref(clean(request.ctaHref()));
        banner.setSecondaryCtaLabel(clean(request.secondaryCtaLabel()));
        banner.setSecondaryCtaHref(clean(request.secondaryCtaHref()));
        banner.setDisplayOrder(request.displayOrder() == null ? 0 : request.displayOrder());
        banner.setActive(request.active() == null || request.active());
    }

    private String clean(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
