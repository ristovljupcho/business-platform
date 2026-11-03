package com.businessplatform.api.productVariant.mapper;

import com.businessplatform.api.productVariant.dto.CreateProductVariantRequest;
import com.businessplatform.api.productVariant.dto.ProductVariantResponse;
import com.businessplatform.api.productVariant.dto.UpdateProductVariantRequest;
import com.businessplatform.api.productVariant.model.ProductVariant;
import org.mapstruct.BeanMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

@Mapper(componentModel = "spring")
public interface ProductVariantMapper {

    @BeanMapping(ignoreByDefault = true)
    @Mapping(target = "productId", source = "productId")
    @Mapping(target = "sku", source = "sku")
    @Mapping(target = "size", source = "size")
    @Mapping(target = "color", source = "color")
    @Mapping(target = "price", source = "price")
    @Mapping(target = "stockQuantity", source = "stockQuantity")
    @Mapping(target = "active", source = "active")
    ProductVariant toEntity(CreateProductVariantRequest request);

    ProductVariantResponse toResponse(ProductVariant entity);

    @BeanMapping(ignoreByDefault = true)
    @Mapping(target = "sku", source = "sku")
    @Mapping(target = "size", source = "size")
    @Mapping(target = "color", source = "color")
    @Mapping(target = "price", source = "price")
    @Mapping(target = "stockQuantity", source = "stockQuantity")
    @Mapping(target = "active", source = "active")
    void updateEntity(UpdateProductVariantRequest request, @MappingTarget ProductVariant entity);
}
