package com.businessplatform.api.productVariant.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record ProductVariantResponse(
        Long id,
        Long productId,
        String sku,
        String size,
        String color,
        BigDecimal price,
        Integer stockQuantity,
        Boolean active,
        Instant createdAt,
        Instant updatedAt,
        Long version
) {
}
