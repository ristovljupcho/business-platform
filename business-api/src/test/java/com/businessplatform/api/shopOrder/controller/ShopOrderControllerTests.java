package com.businessplatform.api.shopOrder.controller;

import com.businessplatform.api.common.exception.GlobalExceptionHandler;
import com.businessplatform.api.shopOrder.service.ShopOrderService;
import com.businessplatform.api.user.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ShopOrderControllerTests {

    @Test
    void requiresAValidGuestEmailBeforeCheckout() throws Exception {
        var service = mock(ShopOrderService.class);
        var mvc = MockMvcBuilders.standaloneSetup(new ShopOrderController(service, mock(UserService.class)))
                .setControllerAdvice(new GlobalExceptionHandler()).build();

        for (String email : new String[]{"null", "\"\"", "\"   \"", "\"invalid\""}) {
            mvc.perform(post("/api/shopOrders").contentType(MediaType.APPLICATION_JSON).content("""
                            {
                              "checkoutKey": "checkout-1",
                              "recipientName": "Customer",
                              "phone": "+38970000000",
                              "email": %s,
                              "addressLine1": "Street 1",
                              "city": "Skopje",
                              "postalCode": "1000",
                              "country": "MK",
                              "items": [{"variantId": 2, "quantity": 1}]
                            }
                            """.formatted(email)))
                    .andExpect(status().isBadRequest());
        }

        verifyNoInteractions(service);
    }

    @Test
    void validatesNestedOrderItemsBeforeCheckout() throws Exception {
        var service = mock(ShopOrderService.class);
        var mvc = MockMvcBuilders.standaloneSetup(new ShopOrderController(service, mock(UserService.class)))
                .setControllerAdvice(new GlobalExceptionHandler()).build();

        mvc.perform(post("/api/shopOrders").contentType(MediaType.APPLICATION_JSON).content("""
                        {
                          "checkoutKey": "checkout-1",
                          "recipientName": "Customer",
                          "phone": "+38970000000",
                          "email": "guest@example.com",
                          "addressLine1": "Street 1",
                          "city": "Skopje",
                          "postalCode": "1000",
                          "country": "MK",
                          "items": [{"variantId": 2, "quantity": 0}]
                        }
                        """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(service);
    }
}
