package com.businessplatform.api.shopOrder.util;

public final class ShopOrderMessages {

    public static final String DUPLICATE_CHECKOUT = "An order already exists for this checkout key.";
    public static final String DUPLICATE_VARIANT = "Each variant can appear only once in an order.";
    public static final String ITEMS_NOT_EDITABLE = "Order items can only be edited while the order remains placed and unpaid.";
    public static final String INVALID_STATUS_CHANGE = "The requested order status change is not allowed.";
    public static final String INVALID_PAYMENT_CHANGE = "Cash on delivery can be marked paid only for a completed order; a recorded payment cannot be reversed.";
    public static final String CANNOT_DELETE = "Completed or paid orders cannot be deleted.";

    private ShopOrderMessages() {
    }

    public static String notFound(Long id) {

        return "ShopOrder with id " + id + " not found.";
    }

    public static String changed(Long id) {

        return "ShopOrder with id " + id + " was changed. Reload it before saving.";
    }

    public static String unavailableVariant(Long id) {

        return "ProductVariant with id " + id + " is not available for purchase.";
    }

    public static String insufficientStock(Long id) {

        return "ProductVariant with id " + id + " has insufficient stock for this order.";
    }

    public static String stockLimit(Long id) {

        return "ProductVariant with id " + id + " cannot restore stock beyond the supported limit.";
    }
}
