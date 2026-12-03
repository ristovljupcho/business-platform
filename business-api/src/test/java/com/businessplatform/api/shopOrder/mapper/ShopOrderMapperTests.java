package com.businessplatform.api.shopOrder.mapper;

import com.businessplatform.api.shopOrder.model.Order;
import com.businessplatform.api.user.model.User;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;

import static org.assertj.core.api.Assertions.assertThat;

class ShopOrderMapperTests {

    private final ShopOrderMapper mapper = Mappers.getMapper(ShopOrderMapper.class);

    @Test
    void guestOrderHasNoUserId() {
        Order order = new Order();
        order.setEmail("guest@example.com");

        var response = mapper.toResponse(order);

        assertThat(response.userId()).isNull();
        assertThat(response.email()).isEqualTo("guest@example.com");
    }

    @Test
    void accountOrderExposesUserIdAndPreservesEmailSnapshot() {
        User user = new User();
        user.setId("user_testCustomer");
        user.setEmail("new@example.com");
        Order order = new Order();
        order.setUser(user);
        order.setEmail("original@example.com");

        var response = mapper.toResponse(order);

        assertThat(response.userId()).isEqualTo("user_testCustomer");
        assertThat(response.email()).isEqualTo("original@example.com");
    }
}
