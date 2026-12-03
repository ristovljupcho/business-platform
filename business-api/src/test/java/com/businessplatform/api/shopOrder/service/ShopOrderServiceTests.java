package com.businessplatform.api.shopOrder.service;

import com.businessplatform.api.product.model.Product;
import com.businessplatform.api.product.model.ProductStatus;
import com.businessplatform.api.product.repository.ProductRepository;
import com.businessplatform.api.productVariant.model.ProductVariant;
import com.businessplatform.api.productVariant.repository.ProductVariantRepository;
import com.businessplatform.api.shopOrder.config.ShopSettings;
import com.businessplatform.api.shopOrder.dto.CreateShopOrderRequest;
import com.businessplatform.api.shopOrder.dto.OrderItemRequest;
import com.businessplatform.api.shopOrder.dto.UpdateShopOrderRequest;
import com.businessplatform.api.shopOrder.mapper.ShopOrderMapper;
import com.businessplatform.api.shopOrder.model.OrderItem;
import com.businessplatform.api.shopOrder.model.OrderStatus;
import com.businessplatform.api.shopOrder.model.PaymentStatus;
import com.businessplatform.api.shopOrder.model.Order;
import com.businessplatform.api.shopOrder.repository.ShopOrderRepository;
import com.businessplatform.api.user.model.User;
import com.businessplatform.api.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class ShopOrderServiceTests {

    private ShopOrderRepository orders;
    private ProductVariantRepository variants;
    private ProductRepository products;
    private UserRepository users;
    private ShopOrderService service;
    private ProductVariant variant;

    @BeforeEach
    void setUp() {
        orders = mock(ShopOrderRepository.class);
        variants = mock(ProductVariantRepository.class);
        products = mock(ProductRepository.class);
        users = mock(UserRepository.class);
        service = new ShopOrderServiceImpl(orders, variants, products,
                Mappers.getMapper(ShopOrderMapper.class), new ShopSettings("MKD", new BigDecimal("50.00")), users);
        Product product = new Product();
        product.setId(1L);
        product.setName("Nike shirt");
        product.setStatus(ProductStatus.ACTIVE);
        when(products.findById(1L)).thenReturn(Optional.of(product));
        variant = new ProductVariant();
        variant.setId(2L);
        variant.setProductId(1L);
        variant.setSku("NIKE-XL-BLUE");
        variant.setSize("XL");
        variant.setColor("Blue");
        variant.setPrice(new BigDecimal("100.00"));
        variant.setStockQuantity(8);
        when(variants.findByIdForUpdate(2L)).thenReturn(Optional.of(variant));
    }

    @Test
    void signedInCheckoutAssignsTheProvidedAccount() {
        var user = new User();
        user.setId("user_customer");
        when(users.getReferenceById(user.getId())).thenReturn(user);

        var response = service.create(request(List.of(new OrderItemRequest(2L, 1))), user.getId());

        assertThat(response.userId()).isEqualTo(user.getId());
    }

    @Test
    void createsUnpaidOrderWithPriceSnapshotsAndServerCalculatedTotals() {
        var response = service.create(request(List.of(new OrderItemRequest(2L, 3))));

        assertThat(variant.getStockQuantity()).isEqualTo(5);
        assertThat(response.paymentStatus()).isEqualTo(PaymentStatus.UNPAID);
        assertThat(response.subtotal()).isEqualByComparingTo("300.00");
        assertThat(response.total()).isEqualByComparingTo("350.00");
        assertThat(response.items().getFirst().productName()).isEqualTo("Nike shirt");
        assertThat(response.items().getFirst().unitPrice()).isEqualByComparingTo("100.00");
    }

    @Test
    void rejectsInsufficientStockWithoutSaving() {
        assertThatThrownBy(() -> service.create(request(List.of(new OrderItemRequest(2L, 9)))))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        exception -> assertThat(exception.getStatusCode()).isEqualTo(HttpStatus.CONFLICT));
        assertThat(variant.getStockQuantity()).isEqualTo(8);
        verify(orders, never()).saveAndFlush(any());
    }

    @Test
    void rejectsDuplicateVariantsBeforeChangingStock() {
        assertThatThrownBy(() -> service.create(request(List.of(
                new OrderItemRequest(2L, 1), new OrderItemRequest(2L, 2)))))
                .isInstanceOf(ResponseStatusException.class);
        verify(variants, never()).findByIdForUpdate(any());
    }

    @Test
    void rejectsRepeatedCheckoutKey() {
        when(orders.existsByCheckoutKey("checkout-1")).thenReturn(true);

        assertThatThrownBy(() -> service.create(request(List.of(new OrderItemRequest(2L, 1)))))
                .isInstanceOf(ResponseStatusException.class);
        verifyNoInteractions(variants);
    }

    @Test
    void doesNotSellInactiveVariants() {
        variant.setActive(false);

        assertThatThrownBy(() -> service.create(request(List.of(new OrderItemRequest(2L, 1)))))
                .isInstanceOf(ResponseStatusException.class);
        assertThat(variant.getStockQuantity()).isEqualTo(8);
    }

    @Test
    void cancellationRestoresStockOnce() {
        Order order = existingOrder();
        service.update(10L, update(OrderStatus.CANCELLED, PaymentStatus.UNPAID, null));
        assertThat(variant.getStockQuantity()).isEqualTo(10);

        service.update(10L, update(OrderStatus.CANCELLED, PaymentStatus.UNPAID, null));

        assertThat(variant.getStockQuantity()).isEqualTo(10);
        assertThat(order.getStatus()).isEqualTo(OrderStatus.CANCELLED);
    }

    @Test
    void itemEditsReconcileStockAndKeepOriginalPrices() {
        Order order = existingOrder();
        variant.setPrice(new BigDecimal("900.00"));

        var response = service.update(10L, update(OrderStatus.PLACED, PaymentStatus.UNPAID,
                List.of(new OrderItemRequest(2L, 3))));

        assertThat(variant.getStockQuantity()).isEqualTo(7);
        assertThat(response.subtotal()).isEqualByComparingTo("300.00");
        assertThat(response.items().getFirst().unitPrice()).isEqualByComparingTo("100.00");
        assertThat(order.getUpdatedAt()).isNotNull();
    }

    @Test
    void rejectsStaleUpdatesBeforeChangingStock() {
        existingOrder();

        assertThatThrownBy(() -> service.update(10L,
                new UpdateShopOrderRequest(OrderStatus.CANCELLED, PaymentStatus.UNPAID, null, null, 99L)))
                .isInstanceOf(ResponseStatusException.class);
        verifyNoInteractions(variants);
    }

    @Test
    void replacingItemsRestoresRemovedStockAndReservesNewVariant() {
        existingOrder();
        ProductVariant replacement = new ProductVariant();
        replacement.setId(3L);
        replacement.setProductId(1L);
        replacement.setSku("NIKE-S-GREEN");
        replacement.setSize("S");
        replacement.setColor("Green");
        replacement.setPrice(new BigDecimal("50.00"));
        replacement.setStockQuantity(8);
        when(variants.findByIdForUpdate(3L)).thenReturn(Optional.of(replacement));

        var response = service.update(10L, update(OrderStatus.PLACED, PaymentStatus.UNPAID,
                List.of(new OrderItemRequest(3L, 2))));

        assertThat(variant.getStockQuantity()).isEqualTo(10);
        assertThat(replacement.getStockQuantity()).isEqualTo(6);
        assertThat(response.items()).hasSize(1);
        assertThat(response.items().getFirst().variantId()).isEqualTo(3L);
        assertThat(response.total()).isEqualByComparingTo("150.00");
    }

    @Test
    void confirmationDoesNotMarkCashOnDeliveryPaid() {
        existingOrder();

        var response = service.update(10L, update(OrderStatus.CONFIRMED, PaymentStatus.UNPAID, null));

        assertThat(response.paymentStatus()).isEqualTo(PaymentStatus.UNPAID);
        verifyNoInteractions(variants);
    }

    @Test
    void rejectsPaymentBeforeCompletionAndStatusReversal() {
        Order order = existingOrder();
        assertThatThrownBy(() -> service.update(10L, update(OrderStatus.CONFIRMED, PaymentStatus.PAID, null)))
                .isInstanceOf(ResponseStatusException.class);
        order.setStatus(OrderStatus.COMPLETED);

        assertThatThrownBy(() -> service.update(10L, update(OrderStatus.CANCELLED, PaymentStatus.UNPAID, null)))
                .isInstanceOf(ResponseStatusException.class);
        assertThatThrownBy(() -> service.delete(10L)).isInstanceOf(ResponseStatusException.class);
    }

    @Test
    void completionAndManualPaymentDoNotChangeReservedStock() {
        Order order = existingOrder();
        order.setStatus(OrderStatus.CONFIRMED);
        var completed = service.update(10L, update(OrderStatus.COMPLETED, PaymentStatus.UNPAID, null));
        assertThat(completed.paymentStatus()).isEqualTo(PaymentStatus.UNPAID);

        var paid = service.update(10L, update(OrderStatus.COMPLETED, PaymentStatus.PAID, null));

        assertThat(paid.paymentStatus()).isEqualTo(PaymentStatus.PAID);
        assertThat(variant.getStockQuantity()).isEqualTo(8);
        verifyNoInteractions(variants);
    }

    @Test
    void deletionArchivesAndRestoresStockWithoutRemovingHistory() {
        Order order = existingOrder();

        service.delete(10L);

        assertThat(order.isArchived()).isTrue();
        assertThat(order.getStatus()).isEqualTo(OrderStatus.CANCELLED);
        assertThat(order.getItems()).hasSize(1);
        assertThat(variant.getStockQuantity()).isEqualTo(10);
        verify(orders, never()).delete(any());
    }

    private Order existingOrder() {
        Order order = new Order();
        order.setId(10L);
        order.setVersion(0L);
        order.setShippingFee(new BigDecimal("50.00"));
        OrderItem item = new OrderItem();
        item.setOrder(order);
        item.setVariantId(2L);
        item.setQuantity(2);
        item.setUnitPrice(new BigDecimal("100.00"));
        item.setLineTotal(new BigDecimal("200.00"));
        order.getItems().add(item);
        when(orders.findByIdForUpdate(10L)).thenReturn(Optional.of(order));

        return order;
    }

    private CreateShopOrderRequest request(List<OrderItemRequest> items) {

        return new CreateShopOrderRequest("checkout-1", "Customer", "+38970000000", "guest@example.com",
                "Street 1", null, "Skopje", "1000", "MK", null, items);
    }

    private UpdateShopOrderRequest update(OrderStatus status, PaymentStatus payment, List<OrderItemRequest> items) {

        return new UpdateShopOrderRequest(status, payment, null, items, 0L);
    }
}
