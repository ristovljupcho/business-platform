package com.businessplatform.api.category.service;

import com.businessplatform.api.category.dto.CategoryResponse;
import com.businessplatform.api.category.dto.CreateCategoryRequest;
import com.businessplatform.api.category.dto.UpdateCategoryRequest;

import java.util.List;

public interface CategoryService {

    CategoryResponse create(CreateCategoryRequest request);

    List<CategoryResponse> findAll();

    CategoryResponse findById(Long id);

    CategoryResponse update(Long id, UpdateCategoryRequest request);

    void delete(Long id);
}
