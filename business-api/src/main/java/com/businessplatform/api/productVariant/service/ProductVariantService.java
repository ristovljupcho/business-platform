package com.businessplatform.api.productVariant.service;

import com.businessplatform.api.productVariant.dto.CreateProductVariantRequest;
import com.businessplatform.api.productVariant.dto.ProductVariantResponse;
import com.businessplatform.api.productVariant.dto.UpdateProductVariantRequest;

import java.util.List;

public interface ProductVariantService {

    ProductVariantResponse create(CreateProductVariantRequest request);

    List<ProductVariantResponse> findAll();

    ProductVariantResponse findById(Long id);

    ProductVariantResponse update(Long id, UpdateProductVariantRequest request);

    void delete(Long id);
}
