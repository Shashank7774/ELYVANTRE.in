
package com.ecommerce.backend.product.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AddProductImageRequest(

        @NotBlank(message = "Image URL is required.") @Size(max = 500, message = "Image URL must not exceed 500 characters.") String imageUrl

) {
}
