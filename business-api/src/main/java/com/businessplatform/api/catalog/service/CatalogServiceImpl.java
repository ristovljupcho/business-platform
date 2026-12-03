package com.businessplatform.api.catalog.service;

import com.businessplatform.api.catalog.dto.CatalogResponse;
import com.businessplatform.api.category.service.CategoryService;
import com.businessplatform.api.product.dto.ProductResponse;
import com.businessplatform.api.product.model.ProductStatus;
import com.businessplatform.api.product.service.ProductService;
import com.businessplatform.api.productImage.service.ProductImageService;
import com.businessplatform.api.productVariant.dto.ProductVariantResponse;
import com.businessplatform.api.productVariant.service.ProductVariantService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Objects;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class CatalogServiceImpl implements CatalogService {

    private final ProductService products;
    private final CategoryService categories;
    private final ProductVariantService variants;
    private final ProductImageService images;

    @Override
    public CatalogResponse findAll() {
        var published = products.findAll().stream()
                .filter(product -> product.status() == ProductStatus.ACTIVE)
                .toList();
        var productIds = published.stream().map(ProductResponse::id).collect(Collectors.toSet());
        var categoryIds = published.stream().map(ProductResponse::categoryId)
                .filter(Objects::nonNull).collect(Collectors.toSet());
        var activeVariants = variants.findAll().stream()
                .filter(variant -> Boolean.TRUE.equals(variant.active()) && productIds.contains(variant.productId()))
                .toList();
        var variantIds = activeVariants.stream().map(ProductVariantResponse::id).collect(Collectors.toSet());

        return new CatalogResponse(published,
                categories.findAll().stream().filter(category -> categoryIds.contains(category.id())).toList(),
                activeVariants,
                images.findAll().stream().filter(image -> productIds.contains(image.productId())
                        && (image.variantId() == null || variantIds.contains(image.variantId()))).toList());
    }
}
