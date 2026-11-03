package com.businessplatform.api.productImage.service;

import com.businessplatform.api.product.repository.ProductRepository;
import com.businessplatform.api.productImage.dto.CreateProductImageRequest;
import com.businessplatform.api.productImage.mapper.ProductImageMapper;
import com.businessplatform.api.productImage.repository.ProductImageRepository;
import com.businessplatform.api.productVariant.model.ProductVariant;
import com.businessplatform.api.productVariant.repository.ProductVariantRepository;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ProductImageServiceTests {

    @Test
    void rejectsVariantFromAnotherProduct() {
        var repository = mock(ProductImageRepository.class);
        var products = mock(ProductRepository.class);
        var variants = mock(ProductVariantRepository.class);
        var service = new ProductImageServiceImpl(repository, Mappers.getMapper(ProductImageMapper.class), products, variants);
        ProductVariant variant = new ProductVariant();
        variant.setProductId(99L);
        when(products.existsById(1L)).thenReturn(true);
        when(variants.findById(2L)).thenReturn(Optional.of(variant));

        assertThatThrownBy(() -> service.create(
                new CreateProductImageRequest(1L, 2L, "https://example.com/image.jpg", "Blue shirt", 0)))
                .isInstanceOf(ResponseStatusException.class);
        verify(repository, never()).saveAndFlush(any());
    }
}
