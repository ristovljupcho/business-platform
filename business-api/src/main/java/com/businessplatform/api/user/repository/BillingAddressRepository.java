package com.businessplatform.api.user.repository;

import com.businessplatform.api.user.model.BillingAddress;
import org.jspecify.annotations.NullMarked;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

@NullMarked
public interface BillingAddressRepository extends JpaRepository<BillingAddress, Long> {

    List<BillingAddress> findAllByUserIdOrderByIdAsc(String userId);

    Optional<BillingAddress> findByIdAndUserId(Long id, String userId);
}
