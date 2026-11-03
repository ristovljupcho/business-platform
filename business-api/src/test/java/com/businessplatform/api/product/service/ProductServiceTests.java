package com.businessplatform.api.product.service;

import com.businessplatform.api.category.repository.CategoryRepository;
import com.businessplatform.api.product.dto.CreateProductRequest;
import com.businessplatform.api.product.dto.UpdateProductRequest;
import com.businessplatform.api.product.mapper.ProductMapper;
import com.businessplatform.api.product.model.Product;
import com.businessplatform.api.product.model.ProductStatus;
import com.businessplatform.api.product.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ProductServiceTests {

    private ProductRepository repository;
    private ProductService service;
    private CategoryRepository categories;

    @BeforeEach
    void setUp() {
        repository = mock(ProductRepository.class);
        categories = mock(CategoryRepository.class);
        service = new ProductServiceImpl(repository, Mappers.getMapper(ProductMapper.class), categories);
    }

    @Test
    void createsDraftWhenStatusIsOmitted() {
        when(repository.saveAndFlush(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.create(new CreateProductRequest("Nike shirt", "nike-shirt", null, null, null));

        assertThat(response.status()).isEqualTo(ProductStatus.DRAFT);
        assertThat(response.name()).isEqualTo("Nike shirt");
    }

    @Test
    void rejectsDuplicateSlugBeforeSaving() {
        when(repository.existsBySlug("nike-shirt")).thenReturn(true);

        assertThatThrownBy(() -> service.create(
                new CreateProductRequest("Nike shirt", "nike-shirt", null, null, null)))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        exception -> assertThat(exception.getStatusCode()).isEqualTo(HttpStatus.CONFLICT));
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void rejectsMissingCategoryBeforeSavingProduct() {
        assertThatThrownBy(() -> service.create(
                new CreateProductRequest("Nike shirt", "nike-shirt", null, null, 99L)))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        exception -> assertThat(exception.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void returnsNotFoundForMissingProduct() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.findById(99L))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        exception -> assertThat(exception.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void rejectsStaleUpdateWithoutChangingProduct() {
        Product product = existingProduct();
        when(repository.findById(1L)).thenReturn(Optional.of(product));

        assertThatThrownBy(() -> service.update(1L,
                new UpdateProductRequest("Changed", "changed", null, ProductStatus.ACTIVE, 1L, null)))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        exception -> assertThat(exception.getStatusCode()).isEqualTo(HttpStatus.CONFLICT));
        assertThat(product.getName()).isEqualTo("Original");
        verify(repository, never()).flush();
    }

    @Test
    void updatesEditableFieldsWithoutOverwritingIdentityOrAuditFields() {
        Product product = existingProduct();
        when(repository.findById(1L)).thenReturn(Optional.of(product));

        var response = service.update(1L,
                new UpdateProductRequest("Changed", "changed", null, ProductStatus.ACTIVE, 2L, null));

        assertThat(response.id()).isEqualTo(1L);
        assertThat(response.name()).isEqualTo("Changed");
        assertThat(response.description()).isNull();
        assertThat(response.createdAt()).isEqualTo(Instant.EPOCH);
        assertThat(response.version()).isEqualTo(2L);
        verify(repository).flush();
    }

    @Test
    void deletesExistingProduct() {
        Product product = existingProduct();
        when(repository.findById(1L)).thenReturn(Optional.of(product));

        service.delete(1L);

        verify(repository).delete(product);
        verify(repository).flush();
    }

    private Product existingProduct() {
        Product product = new Product();
        product.setId(1L);
        product.setName("Original");
        product.setDescription("Original description");
        product.setVersion(2L);
        product.setCreatedAt(Instant.EPOCH);

        return product;
    }
}
