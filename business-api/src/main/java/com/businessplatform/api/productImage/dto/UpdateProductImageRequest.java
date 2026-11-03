package com.businessplatform.api.productImage.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record UpdateProductImageRequest(
        @Positive Long variantId,
        @NotBlank @Size(max = 2048) @Pattern(regexp = "https?://[^\\s]+") String url,
        @NotBlank @Size(max = 300) String altText,
        @NotNull @PositiveOrZero Integer sortOrder,
        @NotNull @PositiveOrZero Long version
) {
}
