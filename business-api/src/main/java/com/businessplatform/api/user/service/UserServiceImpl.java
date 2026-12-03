package com.businessplatform.api.user.service;

import com.businessplatform.api.user.repository.UserRepository;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.Objects;

@Service
public class UserServiceImpl implements UserService {

    private final UserRepository users;
    private final RestClient clerk;
    private final String secretKey;

    public UserServiceImpl(UserRepository users, @Value("${shop.clerk.secret-key}") String secretKey) {
        this.users = users;
        this.secretKey = secretKey;
        var requestFactory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build());
        requestFactory.setReadTimeout(Duration.ofSeconds(10));
        this.clerk = RestClient.builder().baseUrl("https://api.clerk.com/v1")
                .defaultHeader("Clerk-API-Version", "2026-05-12")
                .requestFactory(requestFactory)
                .build();
    }

    @Override
    @Transactional
    public void ensureCustomer(String userId) {
        if (users.existsById(userId)) {
            return;
        }
        if (secretKey.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Account setup is unavailable.");
        }
        ClerkUser profile;
        try {
            profile = clerk.get().uri("/users/{id}", userId)
                    .headers(headers -> headers.setBearerAuth(secretKey))
                    .retrieve().body(ClerkUser.class);
        } catch (RestClientException failure) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Unable to load your account details.", failure);
        }
        if (profile == null || !userId.equals(profile.id()) || profile.emails() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Unable to load your account details.");
        }
        String email = profile.emails().stream()
                .filter(entry -> Objects.equals(entry.id(), profile.primaryEmailId())
                        && entry.verification() != null && "verified".equals(entry.verification().status()))
                .map(ClerkEmail::address)
                .filter(address -> address != null && !address.isBlank())
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Verify your primary email address."));
        String name = (Objects.toString(profile.firstName(), "") + " " + Objects.toString(profile.lastName(), "")).strip();
        try {
            users.insertCustomer(userId, name.isEmpty() ? email.substring(0, Math.min(email.length(), 200)) : name,
                    email);
        } catch (DataIntegrityViolationException failure) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This account could not be linked. Contact the shop for help.", failure);
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record ClerkUser(String id, @JsonProperty("first_name") String firstName,
                             @JsonProperty("last_name") String lastName,
                             @JsonProperty("primary_email_address_id") String primaryEmailId,
                             @JsonProperty("email_addresses") List<ClerkEmail> emails) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record ClerkEmail(String id, @JsonProperty("email_address") String address, Verification verification) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record Verification(String status) {
    }
}
