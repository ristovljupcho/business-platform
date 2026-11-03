package com.businessplatform.api.productImage.service;

import com.businessplatform.api.productImage.dto.CreateProductImageRequest;
import com.businessplatform.api.productImage.dto.ProductImageResponse;
import com.businessplatform.api.productImage.dto.UpdateProductImageRequest;

import java.util.List;

public interface ProductImageService {

    ProductImageResponse create(CreateProductImageRequest request);

    List<ProductImageResponse> findAll();

    ProductImageResponse findById(Long id);

    ProductImageResponse update(Long id, UpdateProductImageRequest request);

    void delete(Long id);
}
