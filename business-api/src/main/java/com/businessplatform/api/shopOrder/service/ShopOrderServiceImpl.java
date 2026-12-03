package com.businessplatform.api.shopOrder.service;

import com.businessplatform.api.product.model.Product;
import com.businessplatform.api.product.model.ProductStatus;
import com.businessplatform.api.product.repository.ProductRepository;
import com.businessplatform.api.product.util.ProductMessages;
import com.businessplatform.api.productVariant.model.ProductVariant;
import com.businessplatform.api.productVariant.repository.ProductVariantRepository;
import com.businessplatform.api.productVariant.util.ProductVariantMessages;
import com.businessplatform.api.shopOrder.config.ShopSettings;
import com.businessplatform.api.shopOrder.dto.CreateShopOrderRequest;
import com.businessplatform.api.shopOrder.dto.CustomerOrderResponse;
import com.businessplatform.api.shopOrder.dto.OrderItemRequest;
import com.businessplatform.api.shopOrder.dto.ShopOrderResponse;
import com.businessplatform.api.shopOrder.dto.UpdateShopOrderRequest;
import com.businessplatform.api.shopOrder.mapper.ShopOrderMapper;
import com.businessplatform.api.shopOrder.model.OrderItem;
import com.businessplatform.api.shopOrder.model.OrderStatus;
import com.businessplatform.api.shopOrder.model.PaymentStatus;
import com.businessplatform.api.shopOrder.model.Order;
import com.businessplatform.api.shopOrder.repository.ShopOrderRepository;
import com.businessplatform.api.shopOrder.util.ShopOrderMessages;
import com.businessplatform.api.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.function.Function;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.TreeSet;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ShopOrderServiceImpl implements ShopOrderService {

    private final ShopOrderRepository repository;
    private final ProductVariantRepository variantRepository;
    private final ProductRepository productRepository;
    private final ShopOrderMapper mapper;
    private final ShopSettings settings;
    private final UserRepository users;

    @Override
    @Transactional
    public ShopOrderResponse create(CreateShopOrderRequest request) {

        return create(request, null);
    }

    @Override
    @Transactional
    public ShopOrderResponse create(CreateShopOrderRequest request, @Nullable String userId) {
        if (repository.existsByCheckoutKey(request.checkoutKey())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, ShopOrderMessages.DUPLICATE_CHECKOUT);
        }
        Order order = mapper.toEntity(request);
        if (userId != null) {
            order.setUser(users.getReferenceById(userId));
        }
        order.setOrderNumber(UUID.randomUUID().toString());
        order.setCurrency(settings.currency());
        order.setShippingFee(settings.shippingFee());
        replaceItems(order, request.items());
        repository.saveAndFlush(order);

        return mapper.toResponse(order);
    }

    @Override
    public List<ShopOrderResponse> findAll() {

        return repository.findAllByArchivedFalseOrderByIdAsc().stream().map(mapper::toResponse).toList();
    }

    @Override
    public ShopOrderResponse findById(Long id) {
        Order order = repository.findByIdAndArchivedFalse(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, ShopOrderMessages.notFound(id)));

        return mapper.toResponse(order);
    }

    @Override
    public List<CustomerOrderResponse> findAllForUser(String userId) {

        return repository.findAllByUserIdAndArchivedFalseOrderByIdDesc(userId).stream()
                .map(mapper::toCustomerResponse).toList();
    }

    @Override
    @Transactional
    public ShopOrderResponse update(Long id, UpdateShopOrderRequest request) {
        Order order = getEntityForUpdate(id);
        if (!order.getVersion().equals(request.version())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, ShopOrderMessages.changed(id));
        }
        validateTransition(order, request.status(), request.paymentStatus());
        if (request.items() != null) {
            if (order.getStatus() != OrderStatus.PLACED || request.status() != OrderStatus.PLACED
                    || order.getPaymentStatus() != PaymentStatus.UNPAID) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, ShopOrderMessages.ITEMS_NOT_EDITABLE);
            }
            replaceItems(order, request.items());
        }
        if (request.status() == OrderStatus.CANCELLED && order.getStatus() != OrderStatus.CANCELLED) {
            restoreStock(order);
        }
        order.setStatus(request.status());
        order.setPaymentStatus(request.paymentStatus());
        order.setNotes(request.notes());
        // Item edits must also advance the aggregate version, even if the total is unchanged.
        order.setUpdatedAt(Instant.now());
        repository.flush();

        return mapper.toResponse(order);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Order order = getEntityForUpdate(id);
        if (order.getStatus() == OrderStatus.COMPLETED || order.getPaymentStatus() == PaymentStatus.PAID) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, ShopOrderMessages.CANNOT_DELETE);
        }
        if (order.getStatus() != OrderStatus.CANCELLED) {
            restoreStock(order);
            order.setStatus(OrderStatus.CANCELLED);
        }
        order.setArchived(true);
        repository.flush();
    }

    private Order getEntityForUpdate(Long id) {

        return repository.findByIdForUpdate(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, ShopOrderMessages.notFound(id)));
    }

    private void validateTransition(Order order, OrderStatus status, PaymentStatus paymentStatus) {
        boolean allowed = order.getStatus() == status || switch (order.getStatus()) {
            case PLACED -> status == OrderStatus.CONFIRMED || status == OrderStatus.CANCELLED;
            case CONFIRMED -> status == OrderStatus.COMPLETED || status == OrderStatus.CANCELLED;
            case COMPLETED, CANCELLED -> false;
        };
        if (!allowed) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, ShopOrderMessages.INVALID_STATUS_CHANGE);
        }
        if ((paymentStatus == PaymentStatus.PAID && status != OrderStatus.COMPLETED)
                || (order.getPaymentStatus() == PaymentStatus.PAID && paymentStatus != PaymentStatus.PAID)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, ShopOrderMessages.INVALID_PAYMENT_CHANGE);
        }
    }

    /** Reconciles available stock and preserves snapshots for variants already in the order. */
    private void replaceItems(Order order, List<OrderItemRequest> requests) {
        Map<Long, OrderItem> existing = order.getItems().stream()
                .collect(Collectors.toMap(OrderItem::getVariantId, Function.identity()));
        Map<Long, OrderItemRequest> desired = new HashMap<>();
        for (OrderItemRequest request : requests) {
            if (desired.putIfAbsent(request.variantId(), request) != null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, ShopOrderMessages.DUPLICATE_VARIANT);
            }
        }
        TreeSet<Long> ids = new TreeSet<>(existing.keySet());
        ids.addAll(desired.keySet());
        // Lock variants in ID order so simultaneous checkouts cannot oversell or deadlock each other.
        for (Long id : ids) {
            ProductVariant variant = getVariantForUpdate(id);
            OrderItem oldItem = existing.get(id);
            OrderItemRequest request = desired.get(id);
            int oldQuantity = oldItem == null ? 0 : oldItem.getQuantity();
            int quantity = request == null ? 0 : request.quantity();
            long remaining = (long) variant.getStockQuantity() + oldQuantity - quantity;
            if (remaining < 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, ShopOrderMessages.insufficientStock(id));
            }
            if (remaining > Integer.MAX_VALUE) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, ShopOrderMessages.stockLimit(id));
            }
            if (quantity > oldQuantity) {
                Product product = getProduct(variant.getProductId());
                if (!Boolean.TRUE.equals(variant.getActive()) || product.getStatus() != ProductStatus.ACTIVE) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, ShopOrderMessages.unavailableVariant(id));
                }
            }
            variant.setStockQuantity((int) remaining);
            if (request != null) {
                OrderItem item = oldItem;
                if (item == null) {
                    item = snapshot(order, variant);
                    order.getItems().add(item);
                }
                item.setQuantity(quantity);
                item.setLineTotal(item.getUnitPrice().multiply(BigDecimal.valueOf(quantity)));
            }
        }
        order.getItems().removeIf(item -> !desired.containsKey(item.getVariantId()));
        BigDecimal subtotal = order.getItems().stream().map(OrderItem::getLineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        order.setSubtotal(subtotal);
        order.setTotal(subtotal.add(order.getShippingFee()));
    }

    private OrderItem snapshot(Order order, ProductVariant variant) {
        Product product = getProduct(variant.getProductId());
        OrderItem item = new OrderItem();
        item.setOrder(order);
        item.setVariantId(variant.getId());
        item.setProductName(product.getName());
        item.setVariantDescription(variant.getSize() + " / " + variant.getColor());
        item.setSku(variant.getSku());
        item.setUnitPrice(variant.getPrice());

        return item;
    }

    private void restoreStock(Order order) {
        for (OrderItem item : order.getItems().stream()
                .sorted(java.util.Comparator.comparing(OrderItem::getVariantId)).toList()) {
            ProductVariant variant = getVariantForUpdate(item.getVariantId());
            long quantity = (long) variant.getStockQuantity() + item.getQuantity();
            if (quantity > Integer.MAX_VALUE) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, ShopOrderMessages.stockLimit(variant.getId()));
            }
            variant.setStockQuantity((int) quantity);
        }
    }

    private ProductVariant getVariantForUpdate(Long id) {

        return variantRepository.findByIdForUpdate(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, ProductVariantMessages.notFound(id)));
    }

    private Product getProduct(Long id) {

        return productRepository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, ProductMessages.productNotFound(id)));
    }
}
