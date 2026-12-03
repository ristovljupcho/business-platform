package com.businessplatform.api.user.service;

import com.businessplatform.api.user.dto.BillingAddressRequest;
import com.businessplatform.api.user.dto.UpdateBillingAddressRequest;
import com.businessplatform.api.user.mapper.BillingAddressMapper;
import com.businessplatform.api.user.repository.BillingAddressRepository;
import com.businessplatform.api.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

class BillingAddressServiceTests {

    @Test
    void updateAndDeleteRequireAnAddressOwnedByTheCurrentCustomer() {
        var addresses = mock(BillingAddressRepository.class);
        var service = new BillingAddressServiceImpl(addresses, mock(UserRepository.class),
                mock(UserService.class), mock(BillingAddressMapper.class));
        when(addresses.findByIdAndUserId(42L, "user_customer")).thenReturn(Optional.empty());
        var request = new UpdateBillingAddressRequest(0L,
                new BillingAddressRequest("Customer", "Street 1", null, "Skopje", "1000", "MK"));

        assertThatExceptionOfType(ResponseStatusException.class)
                .isThrownBy(() -> service.update("user_customer", 42L, request))
                .satisfies(error -> assertThat(error.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
        assertThatExceptionOfType(ResponseStatusException.class)
                .isThrownBy(() -> service.delete("user_customer", 42L))
                .satisfies(error -> assertThat(error.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
        verify(addresses, times(2)).findByIdAndUserId(42L, "user_customer");
        verifyNoMoreInteractions(addresses);
    }
}
