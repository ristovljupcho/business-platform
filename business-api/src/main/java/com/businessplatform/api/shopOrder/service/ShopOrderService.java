package com.businessplatform.api.shopOrder.service;

import com.businessplatform.api.shopOrder.dto.CreateShopOrderRequest;
import com.businessplatform.api.shopOrder.dto.CustomerOrderResponse;
import com.businessplatform.api.shopOrder.dto.ShopOrderResponse;
import com.businessplatform.api.shopOrder.dto.UpdateShopOrderRequest;
import org.jspecify.annotations.Nullable;

import java.util.List;

public interface ShopOrderService {

    ShopOrderResponse create(CreateShopOrderRequest request);

    ShopOrderResponse create(CreateShopOrderRequest request, @Nullable String userId);

    List<ShopOrderResponse> findAll();

    ShopOrderResponse findById(Long id);

    List<CustomerOrderResponse> findAllForUser(String userId);

    ShopOrderResponse update(Long id, UpdateShopOrderRequest request);

    void delete(Long id);
}
