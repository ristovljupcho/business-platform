package com.businessplatform.api.category.mapper;

import com.businessplatform.api.category.dto.CategoryResponse;
import com.businessplatform.api.category.dto.CreateCategoryRequest;
import com.businessplatform.api.category.dto.UpdateCategoryRequest;
import com.businessplatform.api.category.model.Category;
import org.mapstruct.BeanMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

@Mapper(componentModel = "spring")
public interface CategoryMapper {

    @BeanMapping(ignoreByDefault = true)
    @Mapping(target = "name", source = "name")
    @Mapping(target = "slug", source = "slug")
    Category toEntity(CreateCategoryRequest request);

    CategoryResponse toResponse(Category entity);

    @BeanMapping(ignoreByDefault = true)
    @Mapping(target = "name", source = "name")
    @Mapping(target = "slug", source = "slug")
    void updateEntity(UpdateCategoryRequest request, @MappingTarget Category entity);
}
