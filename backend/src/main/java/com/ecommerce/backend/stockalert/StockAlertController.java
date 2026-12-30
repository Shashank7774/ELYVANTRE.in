package com.ecommerce.backend.stockalert;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.ecommerce.backend.stockalert.dto.StockAlertRequest;
import com.ecommerce.backend.stockalert.dto.StockAlertResponse;

import jakarta.validation.Valid;

@RestController
public class StockAlertController {

    private final StockAlertService stockAlertService;

    public StockAlertController(StockAlertService stockAlertService) {
        this.stockAlertService = stockAlertService;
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
}
