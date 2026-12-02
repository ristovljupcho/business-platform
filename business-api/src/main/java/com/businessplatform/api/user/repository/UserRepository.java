package com.businessplatform.api.user.repository;

import com.businessplatform.api.user.model.User;
import org.jspecify.annotations.NullMarked;
import org.springframework.data.jpa.repository.JpaRepository;

@NullMarked
public interface UserRepository extends JpaRepository<User, String> {
}
