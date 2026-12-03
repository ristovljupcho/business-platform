package com.businessplatform.api.user.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

public record UpdateBillingAddressRequest(
        @NotNull @PositiveOrZero Long version,
        @NotNull @Valid BillingAddressRequest address
) {
}
