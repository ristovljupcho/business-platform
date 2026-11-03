package com.businessplatform.api.common.util;

public final class ErrorMessages {

    public static final String DATA_CONSTRAINT_CONFLICT =
            "The operation conflicts with existing data. Check for duplicates or related records.";
    public static final String CONCURRENT_CHANGE =
            "The record was changed by another request. Reload it before trying again.";
    public static final String UNEXPECTED_ERROR =
            "An unexpected error occurred. Please try again later.";

    private ErrorMessages() {
    }
}
