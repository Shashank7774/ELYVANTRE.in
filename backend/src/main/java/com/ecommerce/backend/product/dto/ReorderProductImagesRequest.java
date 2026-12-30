
package com.ecommerce.backend.product.dto;

import java.util.List;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

public record ReorderProductImagesRequest(

        @NotEmpty(message = "Image order cannot be empty.") List<@NotNull(message = "Image ID cannot be null.") Long> imageIds

) {
}
