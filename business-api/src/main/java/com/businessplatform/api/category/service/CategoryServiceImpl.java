package com.businessplatform.api.category.service;

import com.businessplatform.api.category.dto.CategoryResponse;
import com.businessplatform.api.category.dto.CreateCategoryRequest;
import com.businessplatform.api.category.dto.UpdateCategoryRequest;
import com.businessplatform.api.category.mapper.CategoryMapper;
import com.businessplatform.api.category.model.Category;
import com.businessplatform.api.category.repository.CategoryRepository;
import com.businessplatform.api.category.util.CategoryMessages;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CategoryServiceImpl implements CategoryService {

    private final CategoryRepository repository;
    private final CategoryMapper mapper;

    @Override
    @Transactional
    public CategoryResponse create(CreateCategoryRequest request) {
        Category entity = repository.saveAndFlush(mapper.toEntity(request));

        return mapper.toResponse(entity);
    }

    @Override
    public List<CategoryResponse> findAll() {

        return repository.findAll(Sort.by("id")).stream().map(mapper::toResponse).toList();
    }

    @Override
    public CategoryResponse findById(Long id) {

        return mapper.toResponse(getEntity(id));
    }

    @Override
    @Transactional
    public CategoryResponse update(Long id, UpdateCategoryRequest request) {
        Category entity = getEntity(id);
        if (!entity.getVersion().equals(request.version())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, CategoryMessages.changed(id));
        }
        mapper.updateEntity(request, entity);
        repository.flush();

        return mapper.toResponse(entity);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        repository.delete(getEntity(id));
        repository.flush();
    }

    private Category getEntity(Long id) {

        return repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, CategoryMessages.notFound(id)));
    }
}
