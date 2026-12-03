package com.businessplatform.api.user.dto;

public record BillingAddressResponse(
        Long id,
        String fullName,
        String addressLine1,
        String addressLine2,
        String city,
        String postalCode,
        String country,
        Long version
) {
}
