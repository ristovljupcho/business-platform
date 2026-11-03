package com.businessplatform.api.productImage.service;

import com.businessplatform.api.product.repository.ProductRepository;
import com.businessplatform.api.product.util.ProductMessages;
import com.businessplatform.api.productImage.dto.CreateProductImageRequest;
import com.businessplatform.api.productImage.dto.ProductImageResponse;
import com.businessplatform.api.productImage.dto.UpdateProductImageRequest;
import com.businessplatform.api.productImage.mapper.ProductImageMapper;
import com.businessplatform.api.productImage.model.ProductImage;
import com.businessplatform.api.productImage.repository.ProductImageRepository;
import com.businessplatform.api.productImage.util.ProductImageMessages;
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
public class ProductImageServiceImpl implements ProductImageService {

    private final ProductImageRepository repository;
    private final ProductImageMapper mapper;
    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;

    @Override
    @Transactional
    public ProductImageResponse create(CreateProductImageRequest request) {
        if (!productRepository.existsById(request.productId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, ProductMessages.productNotFound(request.productId()));
        }
        validateVariant(request.productId(), request.variantId());
        ProductImage entity = repository.saveAndFlush(mapper.toEntity(request));

        return mapper.toResponse(entity);
    }

    @Override
    public List<ProductImageResponse> findAll() {

        return repository.findAll(Sort.by("id")).stream().map(mapper::toResponse).toList();
    }

    @Override
    public ProductImageResponse findById(Long id) {

        return mapper.toResponse(getEntity(id));
    }

    @Override
    @Transactional
    public ProductImageResponse update(Long id, UpdateProductImageRequest request) {
        ProductImage entity = getEntity(id);
        if (!entity.getVersion().equals(request.version())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, ProductImageMessages.changed(id));
        }
        validateVariant(entity.getProductId(), request.variantId());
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

    private ProductImage getEntity(Long id) {

        return repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, ProductImageMessages.notFound(id)));
    }

    private void validateVariant(Long productId, Long variantId) {
        if (variantId == null) {

            return;
        }
        var variant = variantRepository.findById(variantId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, ProductVariantMessages.notFound(variantId)));
        if (!variant.getProductId().equals(productId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, ProductImageMessages.VARIANT_PRODUCT_MISMATCH);
        }
    }
}
