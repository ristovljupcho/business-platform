package com.businessplatform.api.common.config;

import com.businessplatform.api.user.model.User;
import com.businessplatform.api.user.model.UserRole;
import com.businessplatform.api.user.repository.UserRepository;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.junit.jupiter.web.SpringJUnitWebConfig;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;

import java.util.Optional;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringJUnitWebConfig(SecurityConfigurationTests.TestConfiguration.class)
@TestPropertySource(properties = {"shop.clerk.issuer=", "shop.clerk.authorized-parties="})
class SecurityConfigurationTests {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    @Qualifier("springSecurityFilterChain")
    private Filter security;

    @Autowired
    private UserRepository users;

    @Autowired
    private JwtDecoder decoder;

    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
        var admin = new User();
        admin.setId("user_staff");
        admin.setRole(UserRole.ADMIN);
        when(users.findById(admin.getId())).thenReturn(Optional.of(admin));
        when(decoder.decode("staff")).thenReturn(session("staff", admin.getId()));
        when(decoder.decode("customer")).thenReturn(session("customer", "user_customer"));
        when(decoder.decode("invalid")).thenThrow(new BadJwtException("invalid"));
    }

    @Test
    void guestsCanBrowseAndOrderButOnlyAdminsCanReadManagementData() throws Exception {
        mvc.perform(get("/api/catalog")).andExpect(status().isOk());
        mvc.perform(post("/api/shopOrders")).andExpect(status().isOk());
        mvc.perform(post("/api/shopOrders").header("Authorization", "Bearer invalid"))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/shopOrders")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/shopOrders").header("Authorization", "Bearer customer"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/shopOrders").header("Authorization", "Bearer staff"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/account/orders")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/account/orders").header("Authorization", "Bearer customer"))
                .andExpect(status().isOk());
    }

    private Jwt session(String token, String subject) {

        return Jwt.withTokenValue(token).header("alg", "RS256").subject(subject).build();
    }

    @Configuration
    @EnableWebMvc
    @EnableWebSecurity
    @Import({SecurityConfiguration.class, Routes.class})
    static class TestConfiguration {

        @Bean
        UserRepository users() {

            return mock(UserRepository.class);
        }

        @Bean
        @Primary
        JwtDecoder testDecoder() {

            return mock(JwtDecoder.class);
        }
    }

    @RestController
    static class Routes {

        @GetMapping({"/api/catalog", "/api/shopOrders", "/api/account/orders"})
        void read() {
        }

        @PostMapping("/api/shopOrders")
        void checkout() {
        }
    }
}
