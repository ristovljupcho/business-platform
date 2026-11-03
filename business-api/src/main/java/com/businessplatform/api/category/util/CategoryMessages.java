package com.businessplatform.api.category.util;

public final class CategoryMessages {

    private CategoryMessages() {
    }

    public static String notFound(Long id) {

        return "Category with id " + id + " not found.";
    }

    public static String changed(Long id) {

        return "Category with id " + id + " was changed. Reload it before saving.";
    }
}
