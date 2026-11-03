package com.businessplatform.api.productVariant.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record CreateProductVariantRequest(
        @NotNull @Positive Long productId,
        @NotBlank @Size(max = 100) String sku,
        @NotNull @Size(max = 50) String size,
        @NotNull @Size(max = 50) String color,
        @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal price,
        @NotNull @PositiveOrZero @Max(1000000000) Integer stockQuantity,
        @NotNull Boolean active
) {
}
