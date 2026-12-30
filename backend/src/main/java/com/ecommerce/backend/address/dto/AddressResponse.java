package com.ecommerce.backend.address.dto;

import java.time.OffsetDateTime;

public record AddressResponse(
        Long id,
        String label,
        String recipientName,
        String phone,
        String addressLine,
        String city,
        String state,
        String pincode,
        boolean isDefault,
        OffsetDateTime updatedAt
) {
}
