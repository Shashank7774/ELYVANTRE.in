
package com.ecommerce.backend.product.dto;

import java.time.LocalDateTime;

public record ProductImageResponse(

        Long id,

        String imageUrl,

        Integer displayOrder,

        Boolean isPrimary,

        LocalDateTime createdAt

) {
}
