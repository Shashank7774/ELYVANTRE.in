package com.ecommerce.backend.stockalert;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.ecommerce.backend.product.Product;
import com.ecommerce.backend.product.ProductRepository;
import com.ecommerce.backend.stockalert.dto.StockAlertRequest;
import com.ecommerce.backend.stockalert.dto.StockAlertResponse;

@Service
public class StockAlertService {

    private final StockAlertRepository stockAlertRepository;
    private final ProductRepository productRepository;

    public StockAlertService(
            StockAlertRepository stockAlertRepository,
            ProductRepository productRepository
    ) {
        this.stockAlertRepository = stockAlertRepository;
        this.productRepository = productRepository;
    }

    @Transactional
    public StockAlertResponse subscribe(StockAlertRequest request) {
        Product product = productRepository
                .findById(request.productId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Product not found."
                ));

        String normalizedEmail = request.email().trim().toLowerCase();
        boolean exists = stockAlertRepository
                .existsByProductIdAndVariantIdAndEmailIgnoreCaseAndNotifiedFalse(
                        product.getId(),
                        request.variantId(),
                        normalizedEmail
                );
        if (exists) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "You are already subscribed for this back-in-stock alert."
            );
        }

        StockAlert alert = new StockAlert();
        alert.setProductId(product.getId());
        alert.setProductName(product.getName());
        alert.setVariantId(request.variantId());
        alert.setSize(request.size() == null || request.size().isBlank() ? null : request.size().trim());
        alert.setColor(request.color() == null || request.color().isBlank() ? null : request.color().trim());
        alert.setEmail(normalizedEmail);

        return toResponse(stockAlertRepository.save(alert));
    }

    @Transactional(readOnly = true)
    public List<StockAlertResponse> listPendingAlerts() {
        return stockAlertRepository
                .findByNotifiedFalseOrderByCreatedAtDesc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private StockAlertResponse toResponse(StockAlert a) {
        return new StockAlertResponse(
                a.getId(),
                a.getProductId(),
                a.getProductName(),
                a.getVariantId(),
                a.getSize(),
                a.getColor(),
                a.getEmail(),
                a.isNotified(),
                a.getCreatedAt()
        );
    }
}
