package com.businessplatform.api.shopOrder.repository;

import com.businessplatform.api.shopOrder.model.Order;
import jakarta.persistence.LockModeType;
import org.jspecify.annotations.NullMarked;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

@NullMarked
public interface ShopOrderRepository extends JpaRepository<Order, Long> {

    boolean existsByCheckoutKey(String checkoutKey);

    List<Order> findAllByArchivedFalseOrderByIdAsc();

    List<Order> findAllByUserIdAndArchivedFalseOrderByIdDesc(String userId);

    Optional<Order> findByIdAndArchivedFalse(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select shopOrder from Order shopOrder where shopOrder.id = :id and shopOrder.archived = false")
    Optional<Order> findByIdForUpdate(@Param("id") Long id);
}
