package com.businessplatform.api.product.dto;

import com.businessplatform.api.product.model.ProductStatus;

import java.time.Instant;

public record ProductResponse(
        Long id,
        String name,
        String slug,
        String description,
        ProductStatus status,
        Instant createdAt,
        Instant updatedAt,
        Long version,
        Long categoryId
) {
}
