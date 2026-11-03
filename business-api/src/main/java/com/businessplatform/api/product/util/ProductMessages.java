package com.businessplatform.api.product.util;

public final class ProductMessages {

    private ProductMessages() {
    }

    public static String slugAlreadyExists(String slug) {

        return "Product with slug '" + slug + "' already exists.";
    }

    public static String productChanged(Long id) {

        return "Product with id " + id + " was changed. Reload it before saving.";
    }

    public static String productNotFound(Long id) {

        return "Product with id " + id + " not found.";
    }
}
