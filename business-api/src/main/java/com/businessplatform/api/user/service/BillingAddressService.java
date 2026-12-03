package com.businessplatform.api.user.service;

import com.businessplatform.api.user.dto.BillingAddressRequest;
import com.businessplatform.api.user.dto.BillingAddressResponse;
import com.businessplatform.api.user.dto.UpdateBillingAddressRequest;

import java.util.List;

public interface BillingAddressService {

    BillingAddressResponse create(String userId, BillingAddressRequest request);

    List<BillingAddressResponse> findAll(String userId);

    BillingAddressResponse update(String userId, Long id, UpdateBillingAddressRequest request);

    void delete(String userId, Long id);
}
