package com.businessplatform.api.product.service;

import com.businessplatform.api.product.dto.CreateProductRequest;
import com.businessplatform.api.product.dto.ProductResponse;
import com.businessplatform.api.product.dto.UpdateProductRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface ProductService {

    ProductResponse create(CreateProductRequest request);

    Page<ProductResponse> findAll(Pageable pageable);

    ProductResponse findById(Long id);

    ProductResponse update(Long id, UpdateProductRequest request);

    void delete(Long id);
}
