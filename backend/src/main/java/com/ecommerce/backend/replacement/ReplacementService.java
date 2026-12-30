
package com.ecommerce.backend.replacement;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecommerce.backend.inventory.InventoryMovement;
import com.ecommerce.backend.inventory.InventoryMovementRepository;
import com.ecommerce.backend.inventory.InventoryMovementType;
import com.ecommerce.backend.product.Product;
import com.ecommerce.backend.product.ProductRepository;
import com.ecommerce.backend.returns.ReturnItem;
import com.ecommerce.backend.returns.ReturnRepository;
import com.ecommerce.backend.returns.ReturnRequest;
import com.ecommerce.backend.returns.ReturnStatus;
import com.ecommerce.backend.replacement.dto.CreateReplacementRequest;
import com.ecommerce.backend.replacement.dto.DispatchReplacementRequest;
import com.ecommerce.backend.replacement.dto.ReplacementItemRequest;

@Service
public class ReplacementService {

    private final ReplacementRepository replacementRepository;
    private final ReturnRepository returnRepository;
    private final ProductRepository productRepository;
    private final InventoryMovementRepository inventoryMovementRepository;

    public ReplacementService(
            ReplacementRepository replacementRepository,
            ReturnRepository returnRepository,
            ProductRepository productRepository,
            InventoryMovementRepository inventoryMovementRepository) {
        this.replacementRepository = replacementRepository;
        this.returnRepository = returnRepository;
        this.productRepository = productRepository;
        this.inventoryMovementRepository = inventoryMovementRepository;
    }

    // CUSTOMER: Create replacement request
    @Transactional
    public ReplacementRequest createReplacementRequest(
            String authenticatedEmail,
            CreateReplacementRequest request) {
        if (authenticatedEmail == null || authenticatedEmail.isBlank()) {
            throw new IllegalArgumentException("Authenticated user is required.");
        }

        if (request == null || request.returnRequestId() == null) {
            throw new IllegalArgumentException("Return request ID is required.");
        }

        ReturnRequest returnRequest = returnRepository
                .findByIdForUpdate(request.returnRequestId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Return request not found."));

        if (returnRequest.getOrder() == null
                || returnRequest.getOrder().getUser() == null
                || !authenticatedEmail.trim().equalsIgnoreCase(
                        returnRequest.getOrder().getUser().getEmail())) {
            throw new IllegalArgumentException(
                    "You are not authorized to request replacement for this return.");
        }

        if (returnRequest.getStatus() != ReturnStatus.RECEIVED) {
            throw new IllegalStateException(
                    "Replacement can be requested only after the returned product is received.");
        }

        if (replacementRepository.existsByReturnRequest_Id(
                returnRequest.getId())) {
            throw new IllegalStateException(
                    "A replacement request already exists for this return.");
        }

        if (request.items() == null || request.items().isEmpty()) {
            throw new IllegalArgumentException(
                    "Select at least one product for replacement.");
        }

        Set<Long> selectedProductIds = new HashSet<>();
        ReplacementRequest replacement = new ReplacementRequest();
        replacement.setReturnRequest(returnRequest);
        replacement.setCustomerReason(request.reason());

        for (ReplacementItemRequest selected : request.items()) {
            if (selected == null
                    || selected.productId() == null
                    || selected.quantity() == null
                    || selected.quantity() < 1) {
                throw new IllegalArgumentException(
                        "Invalid replacement item or quantity.");
            }

            if (!selectedProductIds.add(selected.productId())) {
                throw new IllegalArgumentException(
                        "Duplicate products are not allowed in one replacement request.");
            }

            ReturnItem returnItem = returnRequest.getItems().stream()
                    .filter(item -> item.getProductId().equals(
                            selected.productId()))
                    .findFirst()
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Selected product does not belong to this return request."));

            int saleableQuantity = returnItem.getSaleableQuantity() == null
                    ? 0
                    : returnItem.getSaleableQuantity();

            if (selected.quantity() > saleableQuantity) {
                throw new IllegalArgumentException(
                        "Replacement quantity cannot exceed the saleable returned quantity for "
                                + returnItem.getProductName() + ".");
            }

            ReplacementItem replacementItem = new ReplacementItem();
            replacementItem.setReturnItem(returnItem);
            replacementItem.setProductId(returnItem.getProductId());
            replacementItem.setProductName(returnItem.getProductName());
            replacementItem.setQuantity(selected.quantity());

            replacement.addItem(replacementItem);
        }

        replacement.setStatus(ReplacementStatus.REQUESTED);
        return replacementRepository.save(replacement);
    }

    // CUSTOMER: Get logged-in customer's replacements
    @Transactional(readOnly = true)
    public Page<ReplacementRequest> getMyReplacements(
            String authenticatedEmail,
            Pageable pageable) {
        if (authenticatedEmail == null || authenticatedEmail.isBlank()) {
            throw new IllegalArgumentException("Authenticated user is required.");
        }

        return replacementRepository
                .findByReturnRequest_Order_User_EmailIgnoreCaseOrderByRequestedAtDesc(
                        authenticatedEmail.trim(),
                        pageable);
    }

    // ADMIN: Get all replacement requests
    @Transactional(readOnly = true)
    public Page<ReplacementRequest> getAllReplacements(Pageable pageable) {
        return replacementRepository.findAllByOrderByRequestedAtDesc(pageable);
    }

    // ADMIN: Get one replacement request
    @Transactional(readOnly = true)
    public ReplacementRequest getReplacementById(Long replacementId) {
        return replacementRepository.findById(replacementId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Replacement request not found."));
    }

    // ADMIN: Approve replacement
    @Transactional
    public ReplacementRequest approveReplacement(
            Long replacementId,
            String adminNote) {
        ReplacementRequest replacement = replacementRepository
                .findByIdForUpdate(replacementId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Replacement request not found."));

        if (replacement.getStatus() != ReplacementStatus.REQUESTED) {
            throw new IllegalStateException(
                    "Only requested replacements can be approved.");
        }

        replacement.setStatus(ReplacementStatus.APPROVED);
        replacement.setApprovedAt(LocalDateTime.now());
        replacement.setAdminNote(adminNote);

        return replacementRepository.save(replacement);
    }

    // ADMIN: Reject replacement
    @Transactional
    public ReplacementRequest rejectReplacement(
            Long replacementId,
            String adminNote) {
        ReplacementRequest replacement = replacementRepository
                .findByIdForUpdate(replacementId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Replacement request not found."));

        if (replacement.getStatus() != ReplacementStatus.REQUESTED) {
            throw new IllegalStateException(
                    "Only requested replacements can be rejected.");
        }

        replacement.setStatus(ReplacementStatus.REJECTED);
        replacement.setRejectedAt(LocalDateTime.now());
        replacement.setAdminNote(adminNote);

        return replacementRepository.save(replacement);
    }

    // ADMIN: Dispatch replacement and deduct stock
    
    // ADMIN: Dispatch replacement and deduct stock
    @Transactional
    public ReplacementRequest dispatchReplacement(
            Long replacementId,
            DispatchReplacementRequest request,
            String performedBy) {

        ReplacementRequest replacement = replacementRepository
                .findByIdForUpdate(replacementId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Replacement request not found."));

        if (replacement.getStatus() != ReplacementStatus.APPROVED) {
            throw new IllegalStateException(
                    "Only approved replacements can be dispatched.");
        }

        if (request == null
                || request.courierName() == null
                || request.courierName().isBlank()
                || request.trackingNumber() == null
                || request.trackingNumber().isBlank()) {
            throw new IllegalArgumentException(
                    "Courier name and tracking number are required.");
        }

        // Validate all items before deducting any stock.
        for (ReplacementItem item : replacement.getItems()) {

            if (item.getQuantity() == null || item.getQuantity() <= 0) {
                throw new IllegalArgumentException(
                        "Invalid replacement quantity.");
            }

            Product product = productRepository.findById(item.getProductId())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Product not found: " + item.getProductName()));

            Integer currentStock = productRepository.findStockById(
                    product.getId());

            if (currentStock == null || currentStock < item.getQuantity()) {
                throw new IllegalStateException(
                        "Insufficient stock for: " + item.getProductName());
            }
        }

        // Atomically deduct stock and record accurate inventory movement.
        for (ReplacementItem item : replacement.getItems()) {

            Product product = productRepository.findById(item.getProductId())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Product not found: " + item.getProductName()));

            int quantity = item.getQuantity();

            int updatedRows = productRepository.decrementStockIfAvailable(
                    product.getId(),
                    quantity);

            if (updatedRows == 0) {
                throw new IllegalStateException(
                        "Insufficient stock for: " + item.getProductName());
            }

            // IMPORTANT:
            // Read fresh stock directly from database.
            // Do not use product.getStock() after bulk update.
            Integer newStockValue = productRepository.findStockById(
                    product.getId());

            if (newStockValue == null) {
                throw new IllegalStateException(
                        "Unable to read updated stock for: "
                                + item.getProductName());
            }

            int newStock = newStockValue;
            int previousStock = newStock + quantity;

            InventoryMovement movement = new InventoryMovement();
            movement.setProduct(product);
            movement.setType(InventoryMovementType.STOCK_REMOVED);
            movement.setPreviousStock(previousStock);
            movement.setNewStock(newStock);
            movement.setQuantity(quantity);
            movement.setReason(
                    "Replacement dispatch: "
                            + replacement.getReplacementNumber());
            movement.setPerformedBy(performedBy);

            inventoryMovementRepository.save(movement);
        }

        replacement.setCourierName(request.courierName().trim());
        replacement.setTrackingNumber(request.trackingNumber().trim());
        replacement.setTrackingUrl(
                request.trackingUrl() == null
                        ? null
                        : request.trackingUrl().trim());

        replacement.setDispatchedAt(LocalDateTime.now());
        replacement.setStatus(ReplacementStatus.DISPATCHED);

        return replacementRepository.save(replacement);
    }

    // ADMIN: Mark replacement as delivered
    @Transactional
    public ReplacementRequest markDelivered(Long replacementId) {
        ReplacementRequest replacement = replacementRepository
                .findByIdForUpdate(replacementId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Replacement request not found."));

        if (replacement.getStatus() != ReplacementStatus.DISPATCHED) {
            throw new IllegalStateException(
                    "Only dispatched replacements can be marked delivered.");
        }

        replacement.setStatus(ReplacementStatus.DELIVERED);
        replacement.setDeliveredAt(LocalDateTime.now());

        return replacementRepository.save(replacement);
    }
}
