package com.businessplatform.api.productVariant.util;

public final class ProductVariantMessages {

    private ProductVariantMessages() {
    }

    public static String notFound(Long id) {

        return "ProductVariant with id " + id + " not found.";
    }

    public static String changed(Long id) {

        return "ProductVariant with id " + id + " was changed. Reload it before saving.";
    }
}
