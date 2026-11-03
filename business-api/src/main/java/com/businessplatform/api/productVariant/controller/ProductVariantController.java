package com.businessplatform.api.productVariant.controller;

import com.businessplatform.api.productVariant.dto.CreateProductVariantRequest;
import com.businessplatform.api.productVariant.dto.ProductVariantResponse;
import com.businessplatform.api.productVariant.dto.UpdateProductVariantRequest;
import com.businessplatform.api.productVariant.service.ProductVariantService;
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
@RequestMapping("/api/productVariants")
@RequiredArgsConstructor
public class ProductVariantController {

    private final ProductVariantService service;

    @PostMapping
    public ResponseEntity<ProductVariantResponse> create(@Valid @RequestBody CreateProductVariantRequest request) {
        ProductVariantResponse response = service.create(request);

        return ResponseEntity.created(URI.create("/api/productVariants/" + response.id())).body(response);
    }

    @GetMapping
    public List<ProductVariantResponse> findAll() {

        return service.findAll();
    }

    @GetMapping("/{id}")
    public ProductVariantResponse findById(@PathVariable @Positive Long id) {

        return service.findById(id);
    }

    @PutMapping("/{id}")
    public ProductVariantResponse update(@PathVariable @Positive Long id,
                              @Valid @RequestBody UpdateProductVariantRequest request) {

        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable @Positive Long id) {
        service.delete(id);

        return ResponseEntity.noContent().build();
    }
}
