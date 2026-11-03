package com.businessplatform.api.product.dto;

import com.businessplatform.api.product.model.ProductStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record UpdateProductRequest(
        @NotBlank @Size(max = 200) String name,
        @NotBlank @Size(max = 200) @Pattern(regexp = "^[a-z0-9]+(-[a-z0-9]+)*$") String slug,
        String description,
        @NotNull ProductStatus status,
        @NotNull @PositiveOrZero Long version,
        @Positive Long categoryId
) {
}
