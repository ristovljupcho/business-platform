package com.businessplatform.api.category.service;

import com.businessplatform.api.category.dto.CreateCategoryRequest;
import com.businessplatform.api.category.dto.UpdateCategoryRequest;
import com.businessplatform.api.category.mapper.CategoryMapper;
import com.businessplatform.api.category.model.Category;
import com.businessplatform.api.category.repository.CategoryRepository;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CategoryServiceTests {

    @Test
    void createsCategoryAndMapsResponse() {
        var repository = mock(CategoryRepository.class);
        var service = new CategoryServiceImpl(repository, Mappers.getMapper(CategoryMapper.class));
        when(repository.saveAndFlush(any(Category.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.create(new CreateCategoryRequest("Shirts", "shirts"));

        assertThat(response.name()).isEqualTo("Shirts");
        assertThat(response.slug()).isEqualTo("shirts");
    }

    @Test
    void staleUpdateDoesNotChangeCategory() {
        var repository = mock(CategoryRepository.class);
        var service = new CategoryServiceImpl(repository, Mappers.getMapper(CategoryMapper.class));
        Category category = new Category();
        category.setName("Original");
        category.setVersion(2L);
        when(repository.findById(1L)).thenReturn(Optional.of(category));

        assertThatThrownBy(() -> service.update(1L, new UpdateCategoryRequest("Changed", "changed", 1L)))
                .isInstanceOf(ResponseStatusException.class);
        assertThat(category.getName()).isEqualTo("Original");
        verify(repository, never()).flush();
    }
}
