
package com.ecommerce.backend.purchaseorder;

import com.ecommerce.backend.inventory.InventoryMovement;
import com.ecommerce.backend.inventory.InventoryMovementRepository;
import com.ecommerce.backend.inventory.InventoryMovementType;
import com.ecommerce.backend.product.Product;
import com.ecommerce.backend.product.ProductRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;

@Service
public class PurchaseOrderReceivingService {

    private final PurchaseOrderRepository purchaseOrderRepository;
    private final ProductRepository productRepository;
    private final InventoryMovementRepository inventoryMovementRepository;

    public PurchaseOrderReceivingService(
            PurchaseOrderRepository purchaseOrderRepository,
            ProductRepository productRepository,
            InventoryMovementRepository inventoryMovementRepository) {
        this.purchaseOrderRepository = purchaseOrderRepository;
        this.productRepository = productRepository;
        this.inventoryMovementRepository = inventoryMovementRepository;
    }

    @Transactional
    public void markOrdered(Long purchaseOrderId) {
        PurchaseOrder po = purchaseOrderRepository.findDetailsById(purchaseOrderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Purchase order not found"));

        if (po.getStatus() != PurchaseOrderStatus.DRAFT) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only DRAFT purchase orders can be marked as ORDERED");
        }

        po.setStatus(PurchaseOrderStatus.ORDERED);
        purchaseOrderRepository.save(po);
    }

    @Transactional
    public void receivePurchaseOrder(Long purchaseOrderId) {
        PurchaseOrder po = purchaseOrderRepository.findDetailsById(purchaseOrderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Purchase order not found"));

        if (po.getStatus() != PurchaseOrderStatus.ORDERED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only ORDERED purchase orders can be received");
        }

        if (po.getItems() == null || po.getItems().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Purchase order has no items");
        }

        for (PurchaseOrderItem item : po.getItems()) {
            Product product = productRepository.findById(item.getProduct().getId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Product not found: " + item.getProduct().getId()));

            int previousStock = product.getStock() == null ? 0 : product.getStock();
            int quantity = item.getQuantity();
            int newStock = previousStock + quantity;

            product.setStock(newStock);
            productRepository.saveAndFlush(product);

            InventoryMovement movement = new InventoryMovement();
            movement.setProduct(product);
            movement.setType(InventoryMovementType.STOCK_ADDED);
            movement.setPreviousStock(previousStock);
            movement.setNewStock(newStock);
            movement.setQuantity(quantity);
            movement.setReason("Purchase Order " + po.getPoNumber() + " received");
            movement.setPerformedBy("ADMIN");

            inventoryMovementRepository.save(movement);
        }

        po.setStatus(PurchaseOrderStatus.RECEIVED);
        po.setReceivedDate(LocalDate.now());
        purchaseOrderRepository.save(po);
    }
}
