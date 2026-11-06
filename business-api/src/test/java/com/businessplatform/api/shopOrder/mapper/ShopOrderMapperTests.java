package com.businessplatform.api.shopOrder.mapper;

import com.businessplatform.api.shopOrder.model.ShopOrder;
import com.businessplatform.api.user.model.User;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;

import static org.assertj.core.api.Assertions.assertThat;

class ShopOrderMapperTests {

    private final ShopOrderMapper mapper = Mappers.getMapper(ShopOrderMapper.class);

    @Test
    void guestOrderHasNoUserId() {
        ShopOrder order = new ShopOrder();
        order.setEmail("guest@example.com");

        var response = mapper.toResponse(order);

        assertThat(response.userId()).isNull();
        assertThat(response.email()).isEqualTo("guest@example.com");
    }

    @Test
    void accountOrderExposesUserIdAndPreservesEmailSnapshot() {
        User user = new User();
        user.setId(42L);
        user.setEmail("new@example.com");
        ShopOrder order = new ShopOrder();
        order.setUser(user);
        order.setEmail("original@example.com");

        var response = mapper.toResponse(order);

        assertThat(response.userId()).isEqualTo(42L);
        assertThat(response.email()).isEqualTo("original@example.com");
    }
}
