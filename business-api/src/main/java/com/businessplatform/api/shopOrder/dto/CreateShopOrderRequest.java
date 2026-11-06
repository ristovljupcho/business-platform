package com.businessplatform.api.shopOrder.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CreateShopOrderRequest(
        @NotBlank @Size(max = 100) String checkoutKey,
        @NotBlank @Size(max = 200) String recipientName,
        @NotBlank @Size(max = 50) String phone,
        @NotBlank @Email @Size(max = 254) String email,
        @NotBlank @Size(max = 300) String addressLine1,
        @Size(max = 300) String addressLine2,
        @NotBlank @Size(max = 100) String city,
        @NotBlank @Size(max = 20) String postalCode,
        @NotNull @Pattern(regexp = "[A-Z]{2}") String country,
        @Size(max = 2000) String notes,
        @NotEmpty @Size(max = 100) List<@NotNull @Valid OrderItemRequest> items
) {
}
