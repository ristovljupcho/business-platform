package com.businessplatform.api.productVariant.service;

import com.businessplatform.api.product.repository.ProductRepository;
import com.businessplatform.api.productVariant.dto.CreateProductVariantRequest;
import com.businessplatform.api.productVariant.mapper.ProductVariantMapper;
import com.businessplatform.api.productVariant.repository.ProductVariantRepository;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

class ProductVariantServiceTests {

    @Test
    void cannotCreateVariantWithoutAnExistingProduct() {
        var repository = mock(ProductVariantRepository.class);
        var service = new ProductVariantServiceImpl(repository,
                Mappers.getMapper(ProductVariantMapper.class), mock(ProductRepository.class));

        assertThatThrownBy(() -> service.create(new CreateProductVariantRequest(
                99L, "SHIRT-XL", "XL", "Blue", new BigDecimal("100.00"), 8, true)))
                .isInstanceOf(ResponseStatusException.class);
        verify(repository, never()).saveAndFlush(any());
    }
}
