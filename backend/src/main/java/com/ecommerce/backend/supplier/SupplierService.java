
package com.ecommerce.backend.supplier;

import com.ecommerce.backend.supplier.dto.SupplierRequest;
import com.ecommerce.backend.supplier.dto.SupplierResponse;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class SupplierService {

    private final SupplierRepository supplierRepository;

    public SupplierService(SupplierRepository supplierRepository) {
        this.supplierRepository = supplierRepository;
    }

    @Transactional
    public SupplierResponse create(SupplierRequest request) {
        Supplier supplier = new Supplier();
        applyRequest(supplier, request);
        return toResponse(supplierRepository.save(supplier));
    }

    @Transactional(readOnly = true)
    public Page<SupplierResponse> getAll(
            String search,
            int page,
            int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid pagination values.");
        }

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(Sort.Direction.DESC, "createdAt"));

        String normalizedSearch = search == null ? "" : search.trim();

        return supplierRepository
                .searchSuppliers(normalizedSearch, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public SupplierResponse getById(Long id) {
        return toResponse(findSupplier(id));
    }

    @Transactional
    public SupplierResponse update(
            Long id,
            SupplierRequest request) {
        Supplier supplier = findSupplier(id);
        applyRequest(supplier, request);

        return toResponse(supplierRepository.save(supplier));
    }

    @Transactional
    public void delete(Long id) {
        Supplier supplier = findSupplier(id);

        // Soft delete: preserve supplier history.
        supplier.setActive(false);
        supplierRepository.save(supplier);
    }

    private Supplier findSupplier(Long id) {
        return supplierRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Supplier not found."));
    }

    private void applyRequest(
            Supplier supplier,
            SupplierRequest request) {
        supplier.setName(request.name().trim());
        supplier.setCompanyName(clean(request.companyName()));
        supplier.setPhone(request.phone().trim());
        supplier.setEmail(clean(request.email()));
        supplier.setAddress(clean(request.address()));
        supplier.setCity(clean(request.city()));
        supplier.setState(clean(request.state()));
        supplier.setPincode(clean(request.pincode()));
        supplier.setGstNumber(clean(request.gstNumber()));

        if (request.active() != null) {
            supplier.setActive(request.active());
        }
    }

    private String clean(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private SupplierResponse toResponse(Supplier supplier) {
        return new SupplierResponse(
                supplier.getId(),
                supplier.getName(),
                supplier.getCompanyName(),
                supplier.getPhone(),
                supplier.getEmail(),
                supplier.getAddress(),
                supplier.getCity(),
                supplier.getState(),
                supplier.getPincode(),
                supplier.getGstNumber(),
                supplier.isActive(),
                supplier.getCreatedAt(),
                supplier.getUpdatedAt());
    }
}
