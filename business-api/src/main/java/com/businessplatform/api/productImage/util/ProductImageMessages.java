package com.businessplatform.api.productImage.util;

public final class ProductImageMessages {

    private ProductImageMessages() {
    }

    public static String notFound(Long id) {

        return "ProductImage with id " + id + " not found.";
    }

    public static String changed(Long id) {

        return "ProductImage with id " + id + " was changed. Reload it before saving.";
    }

    public static final String VARIANT_PRODUCT_MISMATCH = "The image variant must belong to the image product.";
}
