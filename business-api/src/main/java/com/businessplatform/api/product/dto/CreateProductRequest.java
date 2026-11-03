package com.businessplatform.api.product.dto;

import com.businessplatform.api.product.model.ProductStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record CreateProductRequest(
        @NotBlank @Size(max = 200) String name,
        @NotBlank @Size(max = 200) @Pattern(regexp = "^[a-z0-9]+(-[a-z0-9]+)*$") String slug,
        String description,
        ProductStatus status,
        @Positive Long categoryId
) {
}
