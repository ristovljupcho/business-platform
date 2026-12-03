package com.businessplatform.api.common.config;

import com.businessplatform.api.user.repository.UserRepository;
import jakarta.servlet.DispatcherType;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.web.SecurityFilterChain;

import java.util.Arrays;
import java.util.List;

@Configuration
public class SecurityConfiguration {

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, UserRepository users) {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(requests -> requests
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/catalog").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/shopOrders").permitAll()
                        .requestMatchers("/api/me", "/api/account/**").authenticated()
                        .requestMatchers("/api/shopOrders", "/api/shopOrders/**", "/api/categories",
                                "/api/categories/**", "/api/products", "/api/products/**", "/api/productVariants",
                                "/api/productVariants/**", "/api/productImages", "/api/productImages/**").hasRole("ADMIN")
                        .anyRequest().denyAll())
                .oauth2ResourceServer(resource -> resource.jwt(jwt -> jwt.jwtAuthenticationConverter(token -> {
                    var authorities = users.findById(token.getSubject())
                            .map(user -> List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name())))
                            .orElseGet(List::of);

                    return new JwtAuthenticationToken(token, authorities);
                })));

        return http.build();
    }

    @Bean
    JwtDecoder clerkJwtDecoder(@Value("${shop.clerk.issuer}") String issuer,
                              @Value("${shop.clerk.authorized-parties}") String authorizedParties) {
        if (issuer.isBlank()) {
            return token -> {
                throw new BadJwtException("Clerk authentication is unavailable.");
            };
        }

        String clerkIssuer = issuer.strip().replaceAll("/+$", "");
        List<String> origins = Arrays.stream(authorizedParties.split(",")).map(String::strip)
                .filter(origin -> !origin.isEmpty()).toList();
        if (origins.isEmpty()) {
            throw new IllegalStateException("Configure CLERK_AUTHORIZED_PARTIES when using Clerk.");
        }

        NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(clerkIssuer + "/.well-known/jwks.json")
                .jwsAlgorithm(SignatureAlgorithm.RS256).build();
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefaultWithIssuer(clerkIssuer),
                token -> {
                    String subject = token.getSubject();
                    String sessionId = token.getClaimAsString("sid");
                    String party = token.getClaimAsString("azp");
                    if (subject == null || subject.isBlank() || subject.length() > 255
                            || sessionId == null || sessionId.isBlank()
                            || token.getExpiresAt() == null || token.getNotBefore() == null
                            || "pending".equals(token.getClaimAsString("sts"))
                            || (party != null && !origins.contains(party))) {
                        return OAuth2TokenValidatorResult.failure(
                                new OAuth2Error("invalid_token", "Invalid Clerk session claims.", null));
                    }

                    return OAuth2TokenValidatorResult.success();
                }));

        return decoder;
    }
}
