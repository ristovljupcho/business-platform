package com.businessplatform.api.user.controller;

import com.businessplatform.api.user.dto.BillingAddressRequest;
import com.businessplatform.api.user.dto.BillingAddressResponse;
import com.businessplatform.api.user.dto.UpdateBillingAddressRequest;
import com.businessplatform.api.user.service.BillingAddressService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/account/billingAddresses")
@RequiredArgsConstructor
public class BillingAddressController {

    private final BillingAddressService service;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BillingAddressResponse create(@AuthenticationPrincipal Jwt session,
                                         @Valid @RequestBody BillingAddressRequest request) {

        return service.create(session.getSubject(), request);
    }

    @GetMapping
    public List<BillingAddressResponse> findAll(@AuthenticationPrincipal Jwt session) {

        return service.findAll(session.getSubject());
    }

    @PutMapping("/{id}")
    public BillingAddressResponse update(@AuthenticationPrincipal Jwt session, @PathVariable @Positive Long id,
                                         @Valid @RequestBody UpdateBillingAddressRequest request) {

        return service.update(session.getSubject(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt session, @PathVariable @Positive Long id) {
        service.delete(session.getSubject(), id);
    }
}
