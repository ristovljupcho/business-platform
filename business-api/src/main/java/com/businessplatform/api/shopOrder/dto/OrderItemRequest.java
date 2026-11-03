package com.businessplatform.api.shopOrder.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record OrderItemRequest(
        @NotNull @Positive Long variantId,
        @NotNull @Positive @Max(100000) Integer quantity
) {
}
