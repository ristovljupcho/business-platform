package com.businessplatform.api.productImage.mapper;

import com.businessplatform.api.productImage.dto.CreateProductImageRequest;
import com.businessplatform.api.productImage.dto.ProductImageResponse;
import com.businessplatform.api.productImage.dto.UpdateProductImageRequest;
import com.businessplatform.api.productImage.model.ProductImage;
import org.mapstruct.BeanMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

@Mapper(componentModel = "spring")
public interface ProductImageMapper {

    @BeanMapping(ignoreByDefault = true)
    @Mapping(target = "productId", source = "productId")
    @Mapping(target = "variantId", source = "variantId")
    @Mapping(target = "url", source = "url")
    @Mapping(target = "altText", source = "altText")
    @Mapping(target = "sortOrder", source = "sortOrder")
    ProductImage toEntity(CreateProductImageRequest request);

    ProductImageResponse toResponse(ProductImage entity);

    @BeanMapping(ignoreByDefault = true)
    @Mapping(target = "variantId", source = "variantId")
    @Mapping(target = "url", source = "url")
    @Mapping(target = "altText", source = "altText")
    @Mapping(target = "sortOrder", source = "sortOrder")
    void updateEntity(UpdateProductImageRequest request, @MappingTarget ProductImage entity);
}
