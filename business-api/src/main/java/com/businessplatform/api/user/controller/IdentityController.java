package com.businessplatform.api.user.controller;

import com.businessplatform.api.user.dto.CurrentUserResponse;
import com.businessplatform.api.user.model.UserRole;
import com.businessplatform.api.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class IdentityController {

    private final UserService userService;

    @PutMapping("/api/account/profile")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void ensureProfile(@AuthenticationPrincipal Jwt session) {
        userService.ensureCustomer(session.getSubject());
    }

    @GetMapping("/api/me")
    public CurrentUserResponse getCurrentUser(JwtAuthenticationToken session) {
        boolean admin = session.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority()));

        return new CurrentUserResponse(admin ? UserRole.ADMIN : UserRole.USER);
    }
}
