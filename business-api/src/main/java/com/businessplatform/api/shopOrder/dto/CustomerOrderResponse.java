package com.businessplatform.api.shopOrder.dto;

import com.businessplatform.api.shopOrder.model.OrderStatus;
import com.businessplatform.api.shopOrder.model.PaymentStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record CustomerOrderResponse(
        Long id,
        String orderNumber,
        OrderStatus status,
        PaymentStatus paymentStatus,
        BigDecimal total,
        String currency,
        Instant createdAt,
        List<OrderItemResponse> items
) {
}
