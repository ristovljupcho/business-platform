package com.businessplatform.api.user.mapper;

import com.businessplatform.api.user.dto.BillingAddressRequest;
import com.businessplatform.api.user.dto.BillingAddressResponse;
import com.businessplatform.api.user.model.BillingAddress;
import org.mapstruct.BeanMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

@Mapper(componentModel = "spring")
public interface BillingAddressMapper {

    @BeanMapping(ignoreByDefault = true)
    @Mapping(target = "fullName", source = "fullName")
    @Mapping(target = "addressLine1", source = "addressLine1")
    @Mapping(target = "addressLine2", source = "addressLine2")
    @Mapping(target = "city", source = "city")
    @Mapping(target = "postalCode", source = "postalCode")
    @Mapping(target = "country", source = "country")
    void apply(BillingAddressRequest request, @MappingTarget BillingAddress address);

    BillingAddressResponse toResponse(BillingAddress address);
}
