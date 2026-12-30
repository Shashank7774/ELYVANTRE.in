package com.ecommerce.backend.customer;

import com.ecommerce.backend.customer.dto.CustomerDetailsResponse;
import com.ecommerce.backend.customer.dto.CustomerResponse;

import com.ecommerce.backend.customer.dto.CustomerStatsResponse;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/customers")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @GetMapping("/stats")
    public CustomerStatsResponse getCustomerStats() {
        return customerService.getCustomerStats();
    }

    @GetMapping
    public Page<CustomerResponse> getCustomers(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return customerService.getCustomers(search, page, size);
    }

    @GetMapping("/{customerId}")
    public CustomerDetailsResponse getCustomerDetails(
            @PathVariable Long customerId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return customerService.getCustomerDetails(
                customerId,
                page,
                size);
    }
}