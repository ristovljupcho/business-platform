package com.businessplatform.api.common.config;

import com.zaxxer.hikari.HikariDataSource;
import liquibase.integration.spring.SpringLiquibase;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.support.ResourcePropertySource;

import static org.assertj.core.api.Assertions.assertThat;

class NeonDataSourceConfigurationTests {

    @Test
    void usesNeonSettingsDespiteUnrelatedSpringDatasourceOverrides() {
        new ApplicationContextRunner()
                .withUserConfiguration(NeonDataSourceConfiguration.class)
                .withInitializer(context -> {
                    context.getEnvironment().setActiveProfiles("neon");
                    try {
                        context.getEnvironment().getPropertySources().addLast(
                                new ResourcePropertySource(new ClassPathResource("application-neon.properties")));
                        context.getEnvironment().getPropertySources().addLast(
                                new ResourcePropertySource(new ClassPathResource("application.properties")));
                    } catch (java.io.IOException exception) {
                        throw new IllegalStateException(exception);
                    }
                })
                .withPropertyValues(
                        "NEON_DATABASE_URL=jdbc:postgresql://intended.example/shop?sslmode=require",
                        "NEON_DATABASE_USERNAME=shop_user",
                        "NEON_DATABASE_PASSWORD=shop_password",
                        "spring.datasource.url=jdbc:postgresql://unrelated.example/other",
                        "spring.datasource.username=other_user",
                        "spring.datasource.password=other_password",
                        "spring.liquibase.url=jdbc:postgresql://unrelated.example/other",
                        "spring.liquibase.user=other_user",
                        "spring.liquibase.password=other_password",
                        "neon.liquibase.should-run=false")
                .run(context -> {
                    assertThat(context).hasNotFailed();
                    HikariDataSource source = context.getBean(HikariDataSource.class);

                    assertThat(source.getJdbcUrl()).contains("intended.example/shop");
                    assertThat(source.getUsername()).isEqualTo("shop_user");
                    assertThat(source.getPassword()).isEqualTo("shop_password");
                    assertThat(source.getMaximumPoolSize()).isEqualTo(5);
                    assertThat(source.getMinimumIdle()).isZero();
                    SpringLiquibase liquibase = context.getBean(SpringLiquibase.class);
                    assertThat(liquibase.getDataSource()).isSameAs(source);
                    assertThat(liquibase.getChangeLog()).isEqualTo("classpath:db/changelog/db_changelog_master.xml");
                    assertThat(source.isRunning()).isFalse();
                });
    }
}
