
package com.ecommerce.backend.supplier.dto;

import java.time.LocalDateTime;

public record SupplierResponse(
        Long id,
        String name,
        String companyName,
        String phone,
        String email,
        String address,
        String city,
        String state,
        String pincode,
        String gstNumber,
        boolean active,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {
}
