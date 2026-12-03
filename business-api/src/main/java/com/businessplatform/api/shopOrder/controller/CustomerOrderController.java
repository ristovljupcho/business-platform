package com.businessplatform.api.shopOrder.controller;

import com.businessplatform.api.shopOrder.dto.CustomerOrderResponse;
import com.businessplatform.api.shopOrder.service.ShopOrderService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class CustomerOrderController {

    private final ShopOrderService service;

    @GetMapping("/api/account/orders")
    public List<CustomerOrderResponse> findAll(@AuthenticationPrincipal Jwt session) {

        return service.findAllForUser(session.getSubject());
    }
}
