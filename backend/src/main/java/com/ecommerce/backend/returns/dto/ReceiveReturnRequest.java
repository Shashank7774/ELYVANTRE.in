package com.ecommerce.backend.returns.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;

public record ReceiveReturnRequest(

        @NotEmpty(message = "At least one received item is required.") List<@Valid ReceiveReturnItemRequest> items

) {
}