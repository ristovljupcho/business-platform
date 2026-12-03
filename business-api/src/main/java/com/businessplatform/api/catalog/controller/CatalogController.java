package com.businessplatform.api.catalog.controller;

import com.businessplatform.api.catalog.dto.CatalogResponse;
import com.businessplatform.api.catalog.service.CatalogService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/catalog")
@RequiredArgsConstructor
public class CatalogController {

    private final CatalogService service;

    @GetMapping
    public CatalogResponse findAll() {

        return service.findAll();
    }
}
