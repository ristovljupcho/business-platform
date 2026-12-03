package com.businessplatform.api.user.dto;

import com.businessplatform.api.user.model.UserRole;

public record CurrentUserResponse(UserRole role) {
}
