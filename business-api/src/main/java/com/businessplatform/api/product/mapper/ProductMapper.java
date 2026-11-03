package com.businessplatform.api.product.mapper;

import com.businessplatform.api.product.dto.CreateProductRequest;
import com.businessplatform.api.product.dto.ProductResponse;
import com.businessplatform.api.product.dto.UpdateProductRequest;
import com.businessplatform.api.product.model.Product;
import org.mapstruct.BeanMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

@Mapper(componentModel = "spring")
public interface ProductMapper {

    @BeanMapping(ignoreByDefault = true)
    @Mapping(target = "name", source = "name")
    @Mapping(target = "slug", source = "slug")
    @Mapping(target = "description", source = "description")
    @Mapping(target = "status", source = "status", defaultValue = "DRAFT")
    Product toEntity(CreateProductRequest request);

    ProductResponse toResponse(Product product);

    @BeanMapping(ignoreByDefault = true)
    @Mapping(target = "name", source = "name")
    @Mapping(target = "slug", source = "slug")
    @Mapping(target = "description", source = "description")
    @Mapping(target = "status", source = "status")
    void updateEntity(UpdateProductRequest request, @MappingTarget Product product);
}
