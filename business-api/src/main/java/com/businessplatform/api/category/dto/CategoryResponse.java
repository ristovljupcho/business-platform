package com.businessplatform.api.category.dto;

import java.time.Instant;

public record CategoryResponse(
        Long id,
        String name,
        String slug,
        Instant createdAt,
        Instant updatedAt,
        Long version
) {
}
