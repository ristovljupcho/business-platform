package com.businessplatform.api.catalog.dto;

import com.businessplatform.api.category.dto.CategoryResponse;
import com.businessplatform.api.product.dto.ProductResponse;
import com.businessplatform.api.productImage.dto.ProductImageResponse;
import com.businessplatform.api.productVariant.dto.ProductVariantResponse;

import java.util.List;

public record CatalogResponse(
        List<ProductResponse> products,
        List<CategoryResponse> categories,
        List<ProductVariantResponse> variants,
        List<ProductImageResponse> images
) {
}
