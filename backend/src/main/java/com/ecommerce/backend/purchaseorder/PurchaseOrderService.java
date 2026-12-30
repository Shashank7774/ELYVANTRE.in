package com.ecommerce.backend.purchaseorder;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.data.domain.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.ecommerce.backend.product.Product;
import com.ecommerce.backend.product.ProductRepository;
import com.ecommerce.backend.supplier.Supplier;
import com.ecommerce.backend.supplier.SupplierRepository;
import com.ecommerce.backend.purchaseorder.dto.*;

@Service
public class PurchaseOrderService {

    private final PurchaseOrderRepository purchaseOrderRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;

    public PurchaseOrderService(
            PurchaseOrderRepository purchaseOrderRepository,
            SupplierRepository supplierRepository,
            ProductRepository productRepository) {
        this.purchaseOrderRepository = purchaseOrderRepository;
        this.supplierRepository = supplierRepository;
        this.productRepository = productRepository;
    }

    @Transactional
    public PurchaseOrderResponse create(CreatePurchaseOrderRequest request) {

        Supplier supplier = supplierRepository.findById(request.supplierId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Supplier not found"));

        PurchaseOrder po = new PurchaseOrder();
        po.setSupplier(supplier);
        po.setExpectedDeliveryDate(request.expectedDeliveryDate());
        po.setNotes(request.notes());
        po.setStatus(PurchaseOrderStatus.DRAFT);

        BigDecimal subtotal = BigDecimal.ZERO;

        for (PurchaseOrderItemRequest itemRequest : request.items()) {

            Product product = productRepository.findById(itemRequest.productId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Product not found: " + itemRequest.productId()));

            if (itemRequest.quantity() == null || itemRequest.quantity() <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Quantity must be greater than zero");
            }

            if (itemRequest.unitCost() == null
                    || itemRequest.unitCost().compareTo(BigDecimal.ZERO) <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Unit cost must be greater than zero");
            }

            BigDecimal lineTotal = itemRequest.unitCost()
                    .multiply(BigDecimal.valueOf(itemRequest.quantity()));

            PurchaseOrderItem item = new PurchaseOrderItem();
            item.setProduct(product);
            item.setQuantity(itemRequest.quantity());
            item.setUnitCost(itemRequest.unitCost());
            item.setLineTotal(lineTotal);

            po.addItem(item);
            subtotal = subtotal.add(lineTotal);
        }

        BigDecimal paidAmount = request.paidAmount() == null
                ? BigDecimal.ZERO
                : request.paidAmount();

        if (paidAmount.compareTo(BigDecimal.ZERO) < 0
                || paidAmount.compareTo(subtotal) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Paid amount must be between zero and the grand total");
        }

        po.setSubtotal(subtotal);
        po.setGrandTotal(subtotal);
        po.setPaidAmount(paidAmount);

        po.setPaymentStatus(resolvePaymentStatus(paidAmount, subtotal));

        PurchaseOrder saved = purchaseOrderRepository.save(po);

        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public Page<PurchaseOrderResponse> getAll(int page, int size) {

        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid pagination values");
        }

        Pageable pageable = PageRequest.of(
                page, size, Sort.by(Sort.Direction.DESC, "createdAt"));

        return purchaseOrderRepository.findAllWithDetails(pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public PurchaseOrderResponse getById(Long id) {

        PurchaseOrder po = purchaseOrderRepository.findDetailsById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Purchase order not found"));

        return toResponse(po);
    }

    private PaymentStatus resolvePaymentStatus(
            BigDecimal paid,
            BigDecimal total) {
        if (paid.compareTo(BigDecimal.ZERO) == 0) {
            return PaymentStatus.PENDING;
        }

        if (paid.compareTo(total) >= 0) {
            return PaymentStatus.PAID;
        }

        return PaymentStatus.PARTIAL;
    }

    private PurchaseOrderResponse toResponse(PurchaseOrder po) {

        List<PurchaseOrderItemResponse> items = po.getItems()
                .stream()
                .map(item -> new PurchaseOrderItemResponse(
                        item.getId(),
                        item.getProduct().getId(),
                        item.getProductName(),
                        item.getQuantity(),
                        item.getUnitCost(),
                        item.getLineTotal()))
                .toList();

        return new PurchaseOrderResponse(
                po.getId(),
                po.getPoNumber(),
                po.getSupplier().getId(),
                po.getSupplier().getName(),
                items,
                po.getSubtotal(),
                po.getGrandTotal(),
                po.getPaidAmount(),
                po.getGrandTotal().subtract(po.getPaidAmount()),
                po.getStatus(),
                po.getPaymentStatus(),
                po.getOrderDate(),
                po.getExpectedDeliveryDate(),
                po.getReceivedDate(),
                po.getNotes(),
                po.getCreatedAt());
    }
}