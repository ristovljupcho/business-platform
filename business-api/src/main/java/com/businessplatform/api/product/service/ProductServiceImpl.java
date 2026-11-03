package com.businessplatform.api.product.service;

import com.businessplatform.api.product.dto.CreateProductRequest;
import com.businessplatform.api.product.dto.ProductResponse;
import com.businessplatform.api.product.dto.UpdateProductRequest;
import com.businessplatform.api.product.mapper.ProductMapper;
import com.businessplatform.api.product.model.Product;
import com.businessplatform.api.product.repository.ProductRepository;
import com.businessplatform.api.product.util.ProductMessages;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProductServiceImpl implements ProductService {

    private final ProductRepository productRepository;
    private final ProductMapper productMapper;

    @Override
    @Transactional
    public ProductResponse create(CreateProductRequest request) {
        if (productRepository.existsBySlug(request.slug())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    ProductMessages.slugAlreadyExists(request.slug()));
        }
        Product product = productRepository.saveAndFlush(productMapper.toEntity(request));

        return productMapper.toResponse(product);
    }

    @Override
    public Page<ProductResponse> findAll(Pageable pageable) {

        return productRepository.findAll(pageable).map(productMapper::toResponse);
    }

    @Override
    public ProductResponse findById(Long id) {

        return productMapper.toResponse(getEntity(id));
    }

    @Override
    @Transactional
    public ProductResponse update(Long id, UpdateProductRequest request) {
        Product product = getEntity(id);
        if (!product.getVersion().equals(request.version())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    ProductMessages.productChanged(id));
        }
        if (productRepository.existsBySlugAndIdNot(request.slug(), id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    ProductMessages.slugAlreadyExists(request.slug()));
        }
        productMapper.updateEntity(request, product);
        productRepository.flush();

        return productMapper.toResponse(product);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        productRepository.delete(getEntity(id));
        productRepository.flush();
    }

    private Product getEntity(Long id) {

        return productRepository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, ProductMessages.productNotFound(id)));
    }
}
