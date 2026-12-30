
package com.ecommerce.backend.replacement;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import com.ecommerce.backend.replacement.dto.CreateReplacementRequest;
import com.ecommerce.backend.replacement.dto.DispatchReplacementRequest;
import com.ecommerce.backend.replacement.dto.ReplacementResponse;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
@Validated
public class ReplacementController {

    private final ReplacementService replacementService;

    public ReplacementController(ReplacementService replacementService) {
        this.replacementService = replacementService;
    }

    // CUSTOMER: Submit replacement request
    @PostMapping("/replacements")
    public ResponseEntity<ReplacementResponse> createReplacement(
            @Valid @RequestBody CreateReplacementRequest request,
            Authentication authentication) {
        ReplacementRequest replacement = replacementService.createReplacementRequest(
                authentication.getName(),
                request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ReplacementResponse.from(replacement));
    }

    // CUSTOMER: View own replacement requests
    @GetMapping("/replacements/my")
    public ResponseEntity<Page<ReplacementResponse>> getMyReplacements(
            @PageableDefault(size = 10) Pageable pageable,
            Authentication authentication) {
        Page<ReplacementResponse> response = replacementService
                .getMyReplacements(authentication.getName(), pageable)
                .map(ReplacementResponse::from);

        return ResponseEntity.ok(response);
    }

    // ADMIN: View all replacement requests
    @GetMapping("/admin/replacements")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Page<ReplacementResponse>> getAllReplacements(
            @PageableDefault(size = 20) Pageable pageable) {
        Page<ReplacementResponse> response = replacementService
                .getAllReplacements(pageable)
                .map(ReplacementResponse::from);

        return ResponseEntity.ok(response);
    }

    // ADMIN: View replacement details
    @GetMapping("/admin/replacements/{replacementId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ReplacementResponse> getReplacementById(
            @PathVariable Long replacementId) {
        return ResponseEntity.ok(
                ReplacementResponse.from(
                        replacementService.getReplacementById(replacementId)));
    }

    // ADMIN: Approve replacement
    @PatchMapping("/admin/replacements/{replacementId}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ReplacementResponse> approveReplacement(
            @PathVariable Long replacementId,
            @RequestParam(required = false) String adminNote) {
        return ResponseEntity.ok(
                ReplacementResponse.from(
                        replacementService.approveReplacement(
                                replacementId,
                                adminNote)));
    }

    // ADMIN: Reject replacement
    @PatchMapping("/admin/replacements/{replacementId}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ReplacementResponse> rejectReplacement(
            @PathVariable Long replacementId,
            @RequestParam(required = false) String adminNote) {
        return ResponseEntity.ok(
                ReplacementResponse.from(
                        replacementService.rejectReplacement(
                                replacementId,
                                adminNote)));
    }

    // ADMIN: Dispatch replacement
    @PostMapping("/admin/replacements/{replacementId}/dispatch")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ReplacementResponse> dispatchReplacement(
            @PathVariable Long replacementId,
            @Valid @RequestBody DispatchReplacementRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(
                ReplacementResponse.from(
                        replacementService.dispatchReplacement(
                                replacementId,
                                request,
                                authentication.getName())));
    }

    // ADMIN: Mark replacement delivered
    @PatchMapping("/admin/replacements/{replacementId}/delivered")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ReplacementResponse> markDelivered(
            @PathVariable Long replacementId) {
        return ResponseEntity.ok(
                ReplacementResponse.from(
                        replacementService.markDelivered(replacementId)));
    }
}
