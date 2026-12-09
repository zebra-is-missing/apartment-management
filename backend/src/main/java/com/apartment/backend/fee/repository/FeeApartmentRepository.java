package com.apartment.backend.fee.repository;
import com.apartment.backend.fee.dto.FeeApartment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import java.util.List;
@Repository
public class FeeApartmentRepository {
    private final JdbcTemplate jdbc;
    public FeeApartmentRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }
    public List<FeeApartment> findAll() {
        return jdbc.query("SELECT apartment_id, apartment_number, area, motorbike_count, car_count FROM apartments ORDER BY apartment_number, apartment_id",
            (rs, n) -> new FeeApartment(rs.getLong("apartment_id"), rs.getString("apartment_number"),
                rs.getBigDecimal("area"), rs.getInt("motorbike_count"), rs.getInt("car_count")));
    }
}
