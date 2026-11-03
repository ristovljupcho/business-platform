package com.businessplatform.api.common.model;

import com.businessplatform.api.product.model.Product;
import com.businessplatform.api.product.model.ProductStatus;
import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class AbstractEntityTests {

    @Test
    void initializesDraftWithTimestampsAndVersion() {
        Product product = new Product();

        product.prePersist();

        assertThat(product.getStatus()).isEqualTo(ProductStatus.DRAFT);
        assertThat(product.getVersion()).isZero();
        assertThat(product.getCreatedAt()).isNotNull();
        assertThat(product.getUpdatedAt()).isEqualTo(product.getCreatedAt());
    }

    @Test
    void preservesExistingVersionOnPersist() {
        Product product = new Product();
        product.setVersion(3L);

        product.prePersist();

        assertThat(product.getVersion()).isEqualTo(3L);
    }

    @Test
    void updatesTimestampWithoutChangingCreationTime() {
        Product product = new Product();
        product.prePersist();
        Instant createdAt = product.getCreatedAt();
        product.setUpdatedAt(Instant.EPOCH);

        product.preUpdate();

        assertThat(product.getCreatedAt()).isEqualTo(createdAt);
        assertThat(product.getUpdatedAt()).isAfter(Instant.EPOCH);
    }
}
