package com.ecommerce.backend.customer;

import java.math.BigDecimal;

import com.ecommerce.backend.customer.dto.CustomerStatsResponse;
import com.ecommerce.backend.customer.dto.CustomerDetailsResponse;
import com.ecommerce.backend.customer.dto.CustomerOrderResponse;
import com.ecommerce.backend.customer.dto.CustomerResponse;
import com.ecommerce.backend.order.Order;
import com.ecommerce.backend.order.OrderRepository;
import com.ecommerce.backend.order.OrderStatus;
import com.ecommerce.backend.user.User;
import com.ecommerce.backend.user.UserRepository;
import com.ecommerce.backend.user.UserRole;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;

    @Transactional(readOnly = true)
    public CustomerStatsResponse getCustomerStats() {

        long total = customerRepository.countByRole(
                UserRole.CUSTOMER);

        long returning = customerRepository.countReturningCustomers(
                UserRole.CUSTOMER);

        long newCustomers = total - returning;

        return new CustomerStatsResponse(
                total,
                newCustomers,
                returning);
    }

    public CustomerService(
            CustomerRepository customerRepository,
            UserRepository userRepository,
            OrderRepository orderRepository) {
        this.customerRepository = customerRepository;
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
    }

    @Transactional(readOnly = true)
    public Page<CustomerResponse> getCustomers(
            String search,
            int page,
            int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);

        String normalizedSearch = search == null || search.isBlank()
                ? ""
                : search.trim();

        Pageable pageable = PageRequest.of(
                safePage,
                safeSize,
                Sort.by(Sort.Direction.DESC, "createdAt"));

        return customerRepository
                .findCustomerSummaries(
                        UserRole.CUSTOMER,
                        normalizedSearch,
                        pageable)
                .map(item -> new CustomerResponse(
                        item.getId(),
                        item.getFirstName(),
                        item.getLastName(),
                        item.getEmail(),
                        item.getPhone(),
                        item.getTotalOrders(),
                        item.getLifetimeSpending(),
                        item.getCreatedAt()));
    }

    @Transactional(readOnly = true)
    public CustomerDetailsResponse getCustomerDetails(
            Long customerId,
            int page,
            int size) {
        User user = userRepository.findById(customerId)
                .filter(u -> u.getRole() == UserRole.CUSTOMER)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Customer not found"));

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 50);

        Pageable pageable = PageRequest.of(
                safePage,
                safeSize,
                Sort.by(Sort.Direction.DESC, "createdAt"));

        Page<Order> orderPage = orderRepository.findByUserIdOrderByCreatedAtDesc(
                customerId,
                pageable);

        Page<CustomerOrderResponse> orderResponses = orderPage.map(CustomerOrderResponse::new);

        long nonCancelledOrders = orderRepository.countByUserIdAndStatusNot(
                customerId,
                OrderStatus.CANCELLED);

        BigDecimal lifetimeSpending = orderRepository.calculateCustomerSpending(
                customerId,
                OrderStatus.CANCELLED);

        CustomerResponse customer = new CustomerResponse(
                user.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getEmail(),
                user.getPhone(),
                orderPage.getTotalElements(),
                lifetimeSpending,
                user.getCreatedAt());

        return new CustomerDetailsResponse(
                customer,
                orderResponses,
                nonCancelledOrders,
                lifetimeSpending);
    }
}