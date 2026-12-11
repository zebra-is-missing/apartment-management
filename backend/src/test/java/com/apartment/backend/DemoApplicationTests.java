package com.apartment.backend;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:mysql://127.0.0.1:3310/apartment_junit_test?connectionTimeZone=%2B07:00&forceConnectionTimeZoneToSession=true",
    "spring.datasource.username=junit_only",
    "spring.datasource.password=junit-local-only",
    "spring.jpa.hibernate.ddl-auto=validate",
    "spring.jpa.properties.hibernate.jdbc.time_zone=Asia/Ho_Chi_Minh",
    "spring.sql.init.mode=never"
})
class DemoApplicationTests {

	@Test
	void contextLoads() {
	}

}
