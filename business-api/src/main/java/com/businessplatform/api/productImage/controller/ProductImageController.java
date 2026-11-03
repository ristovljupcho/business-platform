package com.businessplatform.api.productImage.controller;

import com.businessplatform.api.productImage.dto.CreateProductImageRequest;
import com.businessplatform.api.productImage.dto.ProductImageResponse;
import com.businessplatform.api.productImage.dto.UpdateProductImageRequest;
import com.businessplatform.api.productImage.service.ProductImageService;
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
@RequestMapping("/api/productImages")
@RequiredArgsConstructor
public class ProductImageController {

    private final ProductImageService service;

    @PostMapping
    public ResponseEntity<ProductImageResponse> create(@Valid @RequestBody CreateProductImageRequest request) {
        ProductImageResponse response = service.create(request);

        return ResponseEntity.created(URI.create("/api/productImages/" + response.id())).body(response);
    }

    @GetMapping
    public List<ProductImageResponse> findAll() {

        return service.findAll();
    }

    @GetMapping("/{id}")
    public ProductImageResponse findById(@PathVariable @Positive Long id) {

        return service.findById(id);
    }

    @PutMapping("/{id}")
    public ProductImageResponse update(@PathVariable @Positive Long id,
                              @Valid @RequestBody UpdateProductImageRequest request) {

        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable @Positive Long id) {
        service.delete(id);

        return ResponseEntity.noContent().build();
    }
}
