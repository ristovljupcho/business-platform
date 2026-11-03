package com.businessplatform.api.product.service;

import com.businessplatform.api.product.dto.CreateProductRequest;
import com.businessplatform.api.product.dto.ProductResponse;
import com.businessplatform.api.product.dto.UpdateProductRequest;

import java.util.List;

public interface ProductService {

    ProductResponse create(CreateProductRequest request);

    List<ProductResponse> findAll();

    ProductResponse findById(Long id);

    ProductResponse update(Long id, UpdateProductRequest request);

    void delete(Long id);
}
