package com.businessplatform.api.user.repository;

import com.businessplatform.api.user.model.User;
import org.jspecify.annotations.NullMarked;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

@NullMarked
public interface UserRepository extends JpaRepository<User, String> {

    @Modifying
    @Query(value = """
            INSERT INTO shop.users (id, name, email) VALUES (:id, :name, :email)
            ON CONFLICT (id) DO NOTHING
            """, nativeQuery = true)
    void insertCustomer(@Param("id") String id, @Param("name") String name, @Param("email") String email);
}
