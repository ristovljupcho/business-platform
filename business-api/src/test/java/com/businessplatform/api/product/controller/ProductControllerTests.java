package com.businessplatform.api.product.controller;

import com.businessplatform.api.common.exception.GlobalExceptionHandler;
import com.businessplatform.api.common.util.ErrorMessages;
import com.businessplatform.api.product.dto.ProductResponse;
import com.businessplatform.api.product.model.ProductStatus;
import com.businessplatform.api.product.service.ProductService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ProductControllerTests {

    private ProductService service;
    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        service = mock(ProductService.class);
        mvc = MockMvcBuilders.standaloneSetup(new ProductController(service))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void returnsCreatedProductAndLocation() throws Exception {
        when(service.create(any())).thenReturn(new ProductResponse(
                1L, "Nike shirt", "nike-shirt", null, ProductStatus.DRAFT, null, null, 0L, null));

        mvc.perform(post("/api/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Nike shirt","slug":"nike-shirt"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "/api/products/1"))
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    void returnsPlainArrayForProductList() throws Exception {
        when(service.findAll()).thenReturn(List.of());

        mvc.perform(get("/api/products"))
                .andExpect(status().isOk())
                .andExpect(content().json("[]"));
    }

    @Test
    void rejectsInvalidCreateBeforeCallingService() throws Exception {
        mvc.perform(post("/api/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":" ","slug":"Invalid Slug"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(400));

        verifyNoInteractions(service);
    }

    @Test
    void requiresVersionForUpdate() throws Exception {
        mvc.perform(put("/api/products/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Nike shirt","slug":"nike-shirt","status":"ACTIVE"}
                                """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(service);
    }

    @Test
    void preservesNotFoundStatusAndBusinessMessage() throws Exception {
        when(service.findById(99L)).thenThrow(
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Product with id 99 not found."));

        mvc.perform(get("/api/products/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Product with id 99 not found."));
    }

    @Test
    void mapsDatabaseConflictsWithoutExposingDatabaseDetails() throws Exception {
        when(service.findById(1L)).thenThrow(new DataIntegrityViolationException("private SQL details"));

        mvc.perform(get("/api/products/1"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(ErrorMessages.DATA_CONSTRAINT_CONFLICT));
    }

    @Test
    void mapsConcurrentChangesToConflict() throws Exception {
        when(service.findById(1L)).thenThrow(new OptimisticLockingFailureException("stale version"));

        mvc.perform(get("/api/products/1"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(ErrorMessages.CONCURRENT_CHANGE));
    }

    @Test
    void hidesUnexpectedExceptionDetails() throws Exception {
        when(service.findById(1L)).thenThrow(new IllegalStateException("private internal details"));

        mvc.perform(get("/api/products/1"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.detail").value(ErrorMessages.UNEXPECTED_ERROR));
    }

    @Test
    void preservesFrameworkErrorsInsteadOfReturningInternalServerError() throws Exception {
        mvc.perform(post("/api/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{invalid"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        verifyNoInteractions(service);
    }
}
