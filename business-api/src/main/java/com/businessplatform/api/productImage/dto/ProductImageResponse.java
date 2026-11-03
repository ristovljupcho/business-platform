package com.businessplatform.api.productImage.dto;

import java.time.Instant;

public record ProductImageResponse(
        Long id,
        Long productId,
        Long variantId,
        String url,
        String altText,
        Integer sortOrder,
        Instant createdAt,
        Instant updatedAt,
        Long version
) {
}
