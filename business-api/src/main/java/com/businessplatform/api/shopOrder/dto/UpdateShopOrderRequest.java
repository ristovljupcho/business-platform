package com.businessplatform.api.shopOrder.dto;

import com.businessplatform.api.shopOrder.model.OrderStatus;
import com.businessplatform.api.shopOrder.model.PaymentStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.util.List;

public record UpdateShopOrderRequest(
        @NotNull OrderStatus status,
        @NotNull PaymentStatus paymentStatus,
        @Size(max = 2000) String notes,
        @Size(min = 1, max = 100) List<@NotNull @Valid OrderItemRequest> items,
        @NotNull @PositiveOrZero Long version
) {
}
