
package com.ecommerce.backend.returns;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.HashSet;
import java.util.Set;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecommerce.backend.order.Order;
import com.ecommerce.backend.order.OrderRepository;
import com.ecommerce.backend.order.OrderStatus;
import com.ecommerce.backend.product.Product;
import com.ecommerce.backend.product.ProductRepository;
import com.ecommerce.backend.inventory.InventoryMovement;
import com.ecommerce.backend.inventory.InventoryMovementRepository;
import com.ecommerce.backend.inventory.InventoryMovementType;
import com.ecommerce.backend.returns.dto.CreateReturnRequest;
import com.ecommerce.backend.returns.dto.ReturnItemRequest;
import com.ecommerce.backend.returns.dto.ReceiveReturnRequest;
import com.ecommerce.backend.returns.dto.ReceiveReturnItemRequest;

@Service
public class ReturnService {

        private static final int RETURN_WINDOW_DAYS = 7;

        private final ReturnRepository returnRepository;
        private final OrderRepository orderRepository;
        private final ProductRepository productRepository;
        private final InventoryMovementRepository inventoryMovementRepository;

        public ReturnService(
                        ReturnRepository returnRepository,
                        OrderRepository orderRepository,
                        ProductRepository productRepository,
                        InventoryMovementRepository inventoryMovementRepository) {
                this.returnRepository = returnRepository;
                this.orderRepository = orderRepository;
                this.productRepository = productRepository;
                this.inventoryMovementRepository = inventoryMovementRepository;
        }

        // ==========================================
        // CUSTOMER: CREATE RETURN REQUEST
        // ==========================================

        // ==========================================
        // CUSTOMER: GET MY RETURN REQUESTS
        // ==========================================

        @Transactional(readOnly = true)
        public Page<ReturnRequest> getMyReturns(
                        String authenticatedEmail,
                        Pageable pageable) {

                if (authenticatedEmail == null ||
                                authenticatedEmail.isBlank()) {

                        throw new IllegalArgumentException(
                                        "Authenticated user is required.");
                }

                return returnRepository
                                .findByOrder_User_EmailIgnoreCaseOrderByRequestedAtDesc(
                                                authenticatedEmail.trim(),
                                                pageable);
        }

        @Transactional
        public ReturnRequest createReturnRequest(
                        CreateReturnRequest request,
                        String authenticatedEmail) {

                if (authenticatedEmail == null ||
                                authenticatedEmail.isBlank()) {

                        throw new IllegalArgumentException(
                                        "Authenticated user is required.");
                }

                if (request == null || request.orderId() == null) {

                        throw new IllegalArgumentException(
                                        "Order ID is required.");
                }

                if (request.items() == null ||
                                request.items().isEmpty()) {

                        throw new IllegalArgumentException(
                                        "At least one return item is required.");
                }

                if (request.reason() == null ||
                                request.reason().isBlank()) {

                        throw new IllegalArgumentException(
                                        "Return reason is required.");
                }

                Order order = orderRepository
                                .findById(request.orderId())
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Order not found."));

                // Verify order ownership
                if (order.getUser() == null ||
                                order.getUser().getEmail() == null ||
                                !order.getUser().getEmail().equalsIgnoreCase(
                                                authenticatedEmail.trim())) {

                        throw new IllegalArgumentException(
                                        "You are not allowed to return this order.");
                }

                // Only delivered orders are eligible
                if (order.getStatus() != OrderStatus.DELIVERED) {

                        throw new IllegalArgumentException(
                                        "Return is allowed only after order delivery.");
                }

                // Check actual delivery timestamp
                OffsetDateTime deliveredAt = order.getDeliveredAt();

                if (deliveredAt == null) {

                        throw new IllegalArgumentException(
                                        "Delivery timestamp is unavailable for this order.");
                }

                // Exact 7-day return window
                OffsetDateTime returnDeadline = deliveredAt.plusDays(RETURN_WINDOW_DAYS);

                if (OffsetDateTime.now().isAfter(returnDeadline)) {

                        throw new IllegalArgumentException(
                                        "Return window has expired. Returns are allowed only within 7 days of delivery.");
                }

                // Prevent multiple active/completed requests
                boolean existingReturn = returnRepository
                                .existsByOrderIdAndStatusIn(
                                                order.getId(),
                                                Set.of(
                                                                ReturnStatus.REQUESTED,
                                                                ReturnStatus.APPROVED,
                                                                ReturnStatus.RECEIVED,
                                                                ReturnStatus.REFUNDED));

                if (existingReturn) {

                        throw new IllegalArgumentException(
                                        "A return request already exists for this order.");
                }

                Set<Long> requestedProductIds = new HashSet<>();

                ReturnRequest returnRequest = new ReturnRequest();

                returnRequest.setOrder(order);
                returnRequest.setReason(request.reason().trim());
                returnRequest.setStatus(ReturnStatus.REQUESTED);
                returnRequest.setRefundStatus(RefundStatus.PENDING);

                BigDecimal totalRefund = BigDecimal.ZERO;

                for (ReturnItemRequest requestedItem : request.items()) {

                        if (requestedItem.productId() == null ||
                                        requestedItem.quantity() == null ||
                                        requestedItem.quantity() <= 0) {

                                throw new IllegalArgumentException(
                                                "Invalid return item.");
                        }

                        if (!requestedProductIds.add(
                                        requestedItem.productId())) {

                                throw new IllegalArgumentException(
                                                "Duplicate product in return request.");
                        }

                        var orderedItem = order.getItems()
                                        .stream()
                                        .filter(item -> item.getProductId() != null &&
                                                        item.getProductId().equals(
                                                                        requestedItem.productId()))
                                        .findFirst()
                                        .orElseThrow(() -> new IllegalArgumentException(
                                                        "Product does not belong to this order."));

                        if (requestedItem.quantity() > orderedItem.getQuantity()) {

                                throw new IllegalArgumentException(
                                                "Return quantity cannot exceed ordered quantity.");
                        }

                        BigDecimal itemRefund = orderedItem.getUnitPrice()
                                        .multiply(
                                                        BigDecimal.valueOf(
                                                                        requestedItem.quantity()));

                        ReturnItem returnItem = new ReturnItem();

                        returnItem.setProductId(
                                        orderedItem.getProductId());

                        returnItem.setProductName(
                                        orderedItem.getProductName());

                        returnItem.setQuantity(
                                        requestedItem.quantity());

                        returnItem.setReceivedQuantity(0);
                        returnItem.setSaleableQuantity(0);

                        returnItem.setUnitPrice(
                                        orderedItem.getUnitPrice());

                        returnItem.setRefundAmount(itemRefund);

                        returnRequest.addItem(returnItem);

                        totalRefund = totalRefund.add(itemRefund);
                }

                returnRequest.setRefundAmount(totalRefund);

                return returnRepository.save(returnRequest);
        }

        // ==========================================
        // ADMIN: GET ALL RETURNS
        // ==========================================

        @Transactional(readOnly = true)
        public Page<ReturnRequest> getAllReturns(
                        Pageable pageable) {

                return returnRepository
                                .findAllByOrderByRequestedAtDesc(pageable);
        }

        // ==========================================
        // ADMIN: GET RETURN BY ID
        // ==========================================

        @Transactional(readOnly = true)
        public ReturnRequest getReturnById(Long returnId) {

                return getReturnOrThrow(returnId);
        }

        // ==========================================
        // ADMIN: APPROVE RETURN
        // ==========================================

        @Transactional
        public ReturnRequest approveReturn(Long returnId) {

                ReturnRequest request = getReturnOrThrow(returnId);

                if (request.getStatus() != ReturnStatus.REQUESTED) {

                        throw new IllegalArgumentException(
                                        "Only requested returns can be approved.");
                }

                request.setStatus(ReturnStatus.APPROVED);
                request.setApprovedAt(LocalDateTime.now());

                // Stock is not increased on approval.
                return returnRepository.save(request);
        }

        // ==========================================
        // ADMIN: REJECT RETURN
        // ==========================================

        @Transactional
        public ReturnRequest rejectReturn(
                        Long returnId,
                        String adminNote) {

                ReturnRequest request = getReturnOrThrow(returnId);

                if (request.getStatus() != ReturnStatus.REQUESTED) {

                        throw new IllegalArgumentException(
                                        "Only requested returns can be rejected.");
                }

                request.setStatus(ReturnStatus.REJECTED);
                request.setAdminNote(adminNote);

                return returnRepository.save(request);
        }

        // ==========================================
        // ADMIN: RECEIVE RETURN & INSPECT ITEMS
        // ==========================================

        @Transactional
        public ReturnRequest receiveReturn(
                        Long returnId,
                        ReceiveReturnRequest receiveRequest,
                        String performedBy) {

                if (receiveRequest == null ||
                                receiveRequest.items() == null ||
                                receiveRequest.items().isEmpty()) {

                        throw new IllegalArgumentException(
                                        "At least one received item is required.");
                }

                ReturnRequest request = returnRepository
                                .findByIdForUpdate(returnId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Return request not found."));

                if (request.getStatus() != ReturnStatus.APPROVED) {

                        throw new IllegalArgumentException(
                                        "Only approved returns can be received.");
                }

                Set<Long> receivedProductIds = new HashSet<>();

                for (ReceiveReturnItemRequest receivedItem : receiveRequest.items()) {

                        if (receivedItem.productId() == null ||
                                        receivedItem.receivedQuantity() == null ||
                                        receivedItem.receivedQuantity() <= 0 ||
                                        receivedItem.saleableQuantity() == null ||
                                        receivedItem.saleableQuantity() < 0) {

                                throw new IllegalArgumentException(
                                                "Invalid received item.");
                        }

                        int quantityToReceive = receivedItem.receivedQuantity();

                        int saleableToAdd = receivedItem.saleableQuantity();

                        // Saleable quantity cannot exceed received quantity
                        if (saleableToAdd > quantityToReceive) {

                                throw new IllegalArgumentException(
                                                "Saleable quantity cannot exceed received quantity.");
                        }

                        if (!receivedProductIds.add(
                                        receivedItem.productId())) {

                                throw new IllegalArgumentException(
                                                "Duplicate product in received items.");
                        }

                        ReturnItem returnItem = request.getItems()
                                        .stream()
                                        .filter(item -> item.getProductId().equals(
                                                        receivedItem.productId()))
                                        .findFirst()
                                        .orElseThrow(() -> new IllegalArgumentException(
                                                        "Product does not belong to this return request."));

                        int alreadyReceived = returnItem.getReceivedQuantity() == null
                                        ? 0
                                        : returnItem.getReceivedQuantity();

                        int alreadySaleable = returnItem.getSaleableQuantity() == null
                                        ? 0
                                        : returnItem.getSaleableQuantity();

                        int remainingQuantity = returnItem.getQuantity() - alreadyReceived;

                        if (quantityToReceive > remainingQuantity) {

                                throw new IllegalArgumentException(
                                                "Received quantity exceeds remaining return quantity.");
                        }

                        // Find product
                        Product product = productRepository
                                        .findById(returnItem.getProductId())
                                        .orElseThrow(() -> new IllegalArgumentException(
                                                        "Product not found: "
                                                                        + returnItem.getProductId()));

                        // Only saleable products return to stock
                        if (saleableToAdd > 0) {

                                int previousStock = product.getStock() == null
                                                ? 0
                                                : product.getStock();

                                int newStock = Math.addExact(
                                                previousStock,
                                                saleableToAdd);

                                product.setStock(newStock);

                                productRepository.save(product);

                                InventoryMovement movement = new InventoryMovement();

                                movement.setProduct(product);
                                movement.setType(
                                                InventoryMovementType.STOCK_ADDED);

                                movement.setPreviousStock(previousStock);
                                movement.setNewStock(newStock);
                                movement.setQuantity(saleableToAdd);

                                movement.setReason(
                                                "Saleable customer return received: "
                                                                + request.getReturnNumber());

                                movement.setPerformedBy(performedBy);

                                inventoryMovementRepository.save(movement);
                        }

                        // Update cumulative received and saleable quantities
                        returnItem.setReceivedQuantity(
                                        alreadyReceived + quantityToReceive);

                        returnItem.setSaleableQuantity(
                                        alreadySaleable + saleableToAdd);
                }

                // Check whether every item has been fully received
                boolean allItemsReceived = request.getItems()
                                .stream()
                                .allMatch(item -> item.getReceivedQuantity() != null &&
                                                item.getReceivedQuantity().equals(
                                                                item.getQuantity()));

                if (allItemsReceived) {

                        request.setStatus(ReturnStatus.RECEIVED);

                        request.setReceivedAt(
                                        LocalDateTime.now());
                }

                // Refund remains separate from physical receiving.
                return returnRepository.save(request);
        }

        // ==========================================
        // FIND RETURN
        // ==========================================

        private ReturnRequest getReturnOrThrow(Long returnId) {

                if (returnId == null) {

                        throw new IllegalArgumentException(
                                        "Return ID is required.");
                }

                return returnRepository
                                .findById(returnId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Return request not found."));
        }
}
