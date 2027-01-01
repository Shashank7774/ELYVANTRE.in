package com.ecommerce.backend.stockalert;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.ecommerce.backend.auth.reset.BrevoEmailService;
import com.ecommerce.backend.product.ProductRepository;
import com.ecommerce.backend.stockalert.dto.StockAlertRequest;
import com.ecommerce.backend.stockalert.dto.StockAlertResponse;

import jakarta.validation.Valid;

@RestController
public class StockAlertController {

    private final StockAlertService stockAlertService;
    private final StockAlertRepository stockAlertRepository;
    private final ProductRepository productRepository;
    private final BrevoEmailService brevoEmailService;

    public StockAlertController(
            StockAlertService stockAlertService,
            StockAlertRepository stockAlertRepository,
            ProductRepository productRepository,
            BrevoEmailService brevoEmailService
    ) {
        this.stockAlertService = stockAlertService;
        this.stockAlertRepository = stockAlertRepository;
        this.productRepository = productRepository;
        this.brevoEmailService = brevoEmailService;
    }

    @PostMapping("/api/stock-alerts")
    public ResponseEntity<StockAlertResponse> subscribe(
            @Valid @RequestBody StockAlertRequest request
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(stockAlertService.subscribe(request));
    }

    @GetMapping("/api/admin/stock-alerts")
    public List<StockAlertResponse> listPendingAlerts() {
        return stockAlertService.listPendingAlerts();
    }

    @PostMapping("/api/admin/stock-alerts/{id}/notify")
    public ResponseEntity<java.util.Map<String, String>> notifySubscriber(@PathVariable Long id) {
        StockAlert alert = stockAlertRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Stock alert not found."));
        String slug = productRepository.findById(alert.getProductId())
                .map(com.ecommerce.backend.product.Product::getSlug)
                .orElse("");
        brevoEmailService.sendBackInStockEmail(
                alert.getEmail(),
                alert.getProductName(),
                slug,
                alert.getSize(),
                alert.getColor()
        );
        alert.setNotified(true);
        stockAlertRepository.save(alert);
        return ResponseEntity.ok(java.util.Map.of("message", "Back-in-stock email sent."));
    }
}
