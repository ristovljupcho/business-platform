package com.businessplatform.api.shopOrder.mapper;

import com.businessplatform.api.shopOrder.dto.CreateShopOrderRequest;
import com.businessplatform.api.shopOrder.dto.OrderItemResponse;
import com.businessplatform.api.shopOrder.dto.ShopOrderResponse;
import com.businessplatform.api.shopOrder.model.OrderItem;
import com.businessplatform.api.shopOrder.model.ShopOrder;
import org.mapstruct.BeanMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface ShopOrderMapper {

    @BeanMapping(ignoreByDefault = true)
    @Mapping(target = "checkoutKey", source = "checkoutKey")
    @Mapping(target = "recipientName", source = "recipientName")
    @Mapping(target = "phone", source = "phone")
    @Mapping(target = "email", source = "email")
    @Mapping(target = "addressLine1", source = "addressLine1")
    @Mapping(target = "addressLine2", source = "addressLine2")
    @Mapping(target = "city", source = "city")
    @Mapping(target = "postalCode", source = "postalCode")
    @Mapping(target = "country", source = "country")
    @Mapping(target = "notes", source = "notes")
    ShopOrder toEntity(CreateShopOrderRequest request);

    @Mapping(target = "userId", source = "user.id")
    ShopOrderResponse toResponse(ShopOrder order);

    OrderItemResponse toResponse(OrderItem item);
}
