
package com.ecommerce.backend.returns;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

import com.ecommerce.backend.returns.dto.CreateReturnRequest;
import com.ecommerce.backend.returns.dto.RejectReturnRequest;
import com.ecommerce.backend.returns.dto.ReturnResponse;
import com.ecommerce.backend.returns.dto.ReceiveReturnRequest;

@RestController
@RequestMapping("/api")
public class ReturnController {

        private final ReturnService returnService;

        public ReturnController(ReturnService returnService) {
                this.returnService = returnService;
        }

        // ==========================================
        // CUSTOMER: CREATE RETURN REQUEST
        // ==========================================

        @PostMapping("/returns")
        public ResponseEntity<ReturnResponse> createReturn(
                        @Valid @RequestBody CreateReturnRequest request,
                        Authentication authentication) {

                ReturnRequest created = returnService.createReturnRequest(
                                request,
                                authentication.getName());

                return ResponseEntity
                                .status(HttpStatus.CREATED)
                                .body(ReturnResponse.from(created));
        }

        // ==========================================
        // ADMIN: GET ALL RETURNS
        // ==========================================

        @GetMapping("/admin/returns")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<Page<ReturnResponse>> getAllReturns(
                        @PageableDefault(size = 10) Pageable pageable) {

                Page<ReturnResponse> response = returnService.getAllReturns(pageable)
                                .map(ReturnResponse::from);

                return ResponseEntity.ok(response);
        }

        // ==========================================
        // ADMIN: GET RETURN DETAILS
        // ==========================================

        @GetMapping("/admin/returns/{returnId}")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<ReturnResponse> getReturnById(
                        @PathVariable Long returnId) {

                ReturnRequest request = returnService.getReturnById(returnId);

                return ResponseEntity.ok(
                                ReturnResponse.from(request));
        }

        // ==========================================
        // CUSTOMER: GET MY RETURN REQUESTS
        // ==========================================

        @GetMapping("/returns/my")
        public ResponseEntity<Page<ReturnResponse>> getMyReturns(
                        @PageableDefault(size = 10) Pageable pageable,
                        Authentication authentication) {

                Page<ReturnResponse> response = returnService
                                .getMyReturns(authentication.getName(), pageable)
                                .map(ReturnResponse::from);

                return ResponseEntity.ok(response);
        }

        // ==========================================
        // ADMIN: APPROVE RETURN
        // ==========================================

        @PatchMapping("/admin/returns/{returnId}/approve")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<ReturnResponse> approveReturn(
                        @PathVariable Long returnId) {

                ReturnRequest updated = returnService.approveReturn(returnId);

                return ResponseEntity.ok(
                                ReturnResponse.from(updated));
        }

        // ==========================================
        // ADMIN: REJECT RETURN
        // ==========================================

        @PatchMapping("/admin/returns/{returnId}/reject")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<ReturnResponse> rejectReturn(
                        @PathVariable Long returnId,
                        @Valid @RequestBody(required = false) RejectReturnRequest request) {

                String adminNote = request == null ? null : request.adminNote();

                ReturnRequest updated = returnService.rejectReturn(
                                returnId,
                                adminNote);

                return ResponseEntity.ok(
                                ReturnResponse.from(updated));
        }

        // ==========================================
        // ADMIN: RECEIVE RETURN & RESTOCK
        // ==========================================

        @PostMapping("/admin/returns/{returnId}/receive")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<ReturnResponse> receiveReturn(
                        @PathVariable Long returnId,
                        @Valid @RequestBody ReceiveReturnRequest request,
                        Authentication authentication) {

                ReturnRequest updated = returnService.receiveReturn(
                                returnId,
                                request,
                                authentication.getName());

                return ResponseEntity.ok(
                                ReturnResponse.from(updated));
        }
}
