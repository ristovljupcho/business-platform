package com.businessplatform.api.user.model;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class UserTests {

    @Test
    void newUsersHaveTheDefaultRole() {
        assertThat(new User().getRole()).isEqualTo(UserRole.USER);
        assertThat(UserRole.values()).containsExactly(UserRole.ADMIN, UserRole.USER);
    }
}
