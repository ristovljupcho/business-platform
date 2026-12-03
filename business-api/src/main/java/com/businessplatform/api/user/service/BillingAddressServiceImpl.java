package com.businessplatform.api.user.service;

import com.businessplatform.api.user.dto.BillingAddressRequest;
import com.businessplatform.api.user.dto.BillingAddressResponse;
import com.businessplatform.api.user.dto.UpdateBillingAddressRequest;
import com.businessplatform.api.user.mapper.BillingAddressMapper;
import com.businessplatform.api.user.model.BillingAddress;
import com.businessplatform.api.user.repository.BillingAddressRepository;
import com.businessplatform.api.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class BillingAddressServiceImpl implements BillingAddressService {

    private final BillingAddressRepository addresses;
    private final UserRepository users;
    private final UserService userService;
    private final BillingAddressMapper mapper;

    @Override
    @Transactional
    public BillingAddressResponse create(String userId, BillingAddressRequest request) {
        userService.ensureCustomer(userId);
        var address = new BillingAddress();
        address.setUser(users.getReferenceById(userId));
        mapper.apply(request, address);

        return mapper.toResponse(addresses.saveAndFlush(address));
    }

    @Override
    public List<BillingAddressResponse> findAll(String userId) {

        return addresses.findAllByUserIdOrderByIdAsc(userId).stream().map(mapper::toResponse).toList();
    }

    @Override
    @Transactional
    public BillingAddressResponse update(String userId, Long id, UpdateBillingAddressRequest request) {
        var address = getEntity(userId, id);
        if (!address.getVersion().equals(request.version())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This address changed. Reload it before saving.");
        }
        mapper.apply(request.address(), address);
        addresses.flush();

        return mapper.toResponse(address);
    }

    @Override
    @Transactional
    public void delete(String userId, Long id) {
        addresses.delete(getEntity(userId, id));
    }

    private BillingAddress getEntity(String userId, Long id) {

        return addresses.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Billing address not found."));
    }
}
