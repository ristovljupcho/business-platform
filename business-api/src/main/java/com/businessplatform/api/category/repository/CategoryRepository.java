package com.businessplatform.api.category.repository;

import com.businessplatform.api.category.model.Category;
import org.jspecify.annotations.NullMarked;
import org.springframework.data.jpa.repository.JpaRepository;

@NullMarked
public interface CategoryRepository extends JpaRepository<Category, Long> {
}
