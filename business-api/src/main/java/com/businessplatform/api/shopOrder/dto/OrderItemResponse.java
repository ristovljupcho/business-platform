package com.businessplatform.api.shopOrder.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record OrderItemResponse(
        Long id,
        Long variantId,
        String productName,
        String variantDescription,
        String sku,
        BigDecimal unitPrice,
        Integer quantity,
        BigDecimal lineTotal,
        Instant createdAt,
        Instant updatedAt,
        Long version
) {
}
