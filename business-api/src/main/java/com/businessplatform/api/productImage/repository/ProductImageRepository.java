package com.businessplatform.api.productImage.repository;

import com.businessplatform.api.productImage.model.ProductImage;
import org.jspecify.annotations.NullMarked;
import org.springframework.data.jpa.repository.JpaRepository;

@NullMarked
public interface ProductImageRepository extends JpaRepository<ProductImage, Long> {
}
