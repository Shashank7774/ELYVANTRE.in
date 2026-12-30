
package com.ecommerce.backend.purchaseorder;

import com.ecommerce.backend.purchaseorder.dto.CreatePurchaseOrderRequest;
import com.ecommerce.backend.purchaseorder.dto.PurchaseOrderResponse;

import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/purchase-orders")
public class PurchaseOrderController {

    private final PurchaseOrderService purchaseOrderService;
    private final PurchaseOrderReceivingService receivingService;

    public PurchaseOrderController(
            PurchaseOrderService purchaseOrderService,
            PurchaseOrderReceivingService receivingService) {
        this.purchaseOrderService = purchaseOrderService;
        this.receivingService = receivingService;
    }

    @PostMapping
    public ResponseEntity<PurchaseOrderResponse> create(
            @Valid @RequestBody CreatePurchaseOrderRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(purchaseOrderService.create(request));
    }

    @GetMapping
    public ResponseEntity<Page<PurchaseOrderResponse>> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(purchaseOrderService.getAll(page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PurchaseOrderResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(purchaseOrderService.getById(id));
    }

    @PostMapping("/{id}/order")
    public ResponseEntity<PurchaseOrderResponse> markOrdered(@PathVariable Long id) {
        receivingService.markOrdered(id);
        return ResponseEntity.ok(purchaseOrderService.getById(id));
    }

    @PostMapping("/{id}/receive")
    public ResponseEntity<PurchaseOrderResponse> receive(@PathVariable Long id) {
        receivingService.receivePurchaseOrder(id);
        return ResponseEntity.ok(purchaseOrderService.getById(id));
    }
}
