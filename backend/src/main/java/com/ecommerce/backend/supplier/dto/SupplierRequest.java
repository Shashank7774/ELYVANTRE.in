
package com.ecommerce.backend.supplier.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SupplierRequest(

        @NotBlank(message = "Supplier name is required") @Size(max = 120) String name,

        @Size(max = 150) String companyName,

        @NotBlank(message = "Phone number is required") @Size(max = 20) String phone,

        @Email(message = "Enter a valid email address") @Size(max = 150) String email,

        @Size(max = 250) String address,

        @Size(max = 80) String city,

        @Size(max = 80) String state,

        @Size(max = 10) String pincode,

        @Size(max = 20) String gstNumber,

        Boolean active) {
}
