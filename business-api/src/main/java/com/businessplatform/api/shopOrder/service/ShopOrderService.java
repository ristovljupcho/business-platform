package com.businessplatform.api.shopOrder.service;

import com.businessplatform.api.shopOrder.dto.CreateShopOrderRequest;
import com.businessplatform.api.shopOrder.dto.ShopOrderResponse;
import com.businessplatform.api.shopOrder.dto.UpdateShopOrderRequest;

import java.util.List;

public interface ShopOrderService {

    ShopOrderResponse create(CreateShopOrderRequest request);

    List<ShopOrderResponse> findAll();

    ShopOrderResponse findById(Long id);

    ShopOrderResponse update(Long id, UpdateShopOrderRequest request);

    void delete(Long id);
}
