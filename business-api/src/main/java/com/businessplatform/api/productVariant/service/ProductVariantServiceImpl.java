package com.businessplatform.api.productVariant.service;

import com.businessplatform.api.product.repository.ProductRepository;
import com.businessplatform.api.product.util.ProductMessages;
import com.businessplatform.api.productVariant.dto.CreateProductVariantRequest;
import com.businessplatform.api.productVariant.dto.ProductVariantResponse;
import com.businessplatform.api.productVariant.dto.UpdateProductVariantRequest;
import com.businessplatform.api.productVariant.mapper.ProductVariantMapper;
import com.businessplatform.api.productVariant.model.ProductVariant;
import com.businessplatform.api.productVariant.repository.ProductVariantRepository;
import com.businessplatform.api.productVariant.util.ProductVariantMessages;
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
public class ProductVariantServiceImpl implements ProductVariantService {

    private final ProductVariantRepository repository;
    private final ProductVariantMapper mapper;
    private final ProductRepository productRepository;

    @Override
    @Transactional
    public ProductVariantResponse create(CreateProductVariantRequest request) {
        if (!productRepository.existsById(request.productId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, ProductMessages.productNotFound(request.productId()));
        }
        ProductVariant entity = repository.saveAndFlush(mapper.toEntity(request));

        return mapper.toResponse(entity);
    }

    @Override
    public List<ProductVariantResponse> findAll() {

        return repository.findAll(Sort.by("id")).stream().map(mapper::toResponse).toList();
    }

    @Override
    public ProductVariantResponse findById(Long id) {

        return mapper.toResponse(getEntity(id));
    }

    @Override
    @Transactional
    public ProductVariantResponse update(Long id, UpdateProductVariantRequest request) {
        ProductVariant entity = getEntity(id);
        if (!entity.getVersion().equals(request.version())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, ProductVariantMessages.changed(id));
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

    private ProductVariant getEntity(Long id) {

        return repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, ProductVariantMessages.notFound(id)));
    }
}
