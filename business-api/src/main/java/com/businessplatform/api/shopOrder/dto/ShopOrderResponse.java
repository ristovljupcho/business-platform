package com.businessplatform.api.shopOrder.dto;

import com.businessplatform.api.shopOrder.model.OrderStatus;
import com.businessplatform.api.shopOrder.model.PaymentMethod;
import com.businessplatform.api.shopOrder.model.PaymentStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record ShopOrderResponse(
        Long id,
        String userId,
        String orderNumber,
        String checkoutKey,
        OrderStatus status,
        PaymentMethod paymentMethod,
        PaymentStatus paymentStatus,
        String currency,
        BigDecimal subtotal,
        BigDecimal shippingFee,
        BigDecimal total,
        String recipientName,
        String phone,
        String email,
        String addressLine1,
        String addressLine2,
        String city,
        String postalCode,
        String country,
        String notes,
        List<OrderItemResponse> items,
        Instant createdAt,
        Instant updatedAt,
        Long version
) {
}
