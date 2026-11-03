package com.businessplatform.api.product.controller;

import com.businessplatform.api.product.dto.CreateProductRequest;
import com.businessplatform.api.product.dto.ProductResponse;
import com.businessplatform.api.product.dto.UpdateProductRequest;
import com.businessplatform.api.product.service.ProductService;
import jakarta.validation.constraints.Positive;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;

    @PostMapping
    public ResponseEntity<ProductResponse> create(@Valid @RequestBody CreateProductRequest request) {
        ProductResponse product = productService.create(request);

        return ResponseEntity.created(URI.create("/api/products/" + product.id())).body(product);
    }

    @GetMapping
    public List<ProductResponse> findAll() {

        return productService.findAll();
    }

    @GetMapping("/{id}")
    public ProductResponse findById(@PathVariable @Positive Long id) {

        return productService.findById(id);
    }

    @PutMapping("/{id}")
    public ProductResponse update(@PathVariable @Positive Long id,
                                  @Valid @RequestBody UpdateProductRequest request) {

        return productService.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable @Positive Long id) {
        productService.delete(id);

        return ResponseEntity.noContent().build();
    }
}
