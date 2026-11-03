package com.businessplatform.api.shopOrder.controller;

import com.businessplatform.api.shopOrder.dto.CreateShopOrderRequest;
import com.businessplatform.api.shopOrder.dto.ShopOrderResponse;
import com.businessplatform.api.shopOrder.dto.UpdateShopOrderRequest;
import com.businessplatform.api.shopOrder.service.ShopOrderService;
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
@RequestMapping("/api/shopOrders")
@RequiredArgsConstructor
public class ShopOrderController {

    private final ShopOrderService service;

    @PostMapping
    public ResponseEntity<ShopOrderResponse> create(@Valid @RequestBody CreateShopOrderRequest request) {
        ShopOrderResponse response = service.create(request);

        return ResponseEntity.created(URI.create("/api/shopOrders/" + response.id())).body(response);
    }

    @GetMapping
    public List<ShopOrderResponse> findAll() {

        return service.findAll();
    }

    @GetMapping("/{id}")
    public ShopOrderResponse findById(@PathVariable @Positive Long id) {

        return service.findById(id);
    }

    @PutMapping("/{id}")
    public ShopOrderResponse update(@PathVariable @Positive Long id,
                              @Valid @RequestBody UpdateShopOrderRequest request) {

        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable @Positive Long id) {
        service.delete(id);

        return ResponseEntity.noContent().build();
    }
}
