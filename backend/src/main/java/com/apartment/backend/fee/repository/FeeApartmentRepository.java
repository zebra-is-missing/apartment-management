package com.apartment.backend.fee.repository;
import com.apartment.backend.fee.dto.FeeApartment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.time.YearMonth;
@Repository
public class FeeApartmentRepository {
    private final JdbcTemplate jdbc;
    public FeeApartmentRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }
    public List<FeeApartment> findAll() {
        return jdbc.query("SELECT apartment_id, apartment_number, area, motorbike_count, car_count FROM apartments ORDER BY apartment_number, apartment_id",
            (rs, n) -> new FeeApartment(rs.getLong("apartment_id"), rs.getString("apartment_number"),
                rs.getBigDecimal("area"), rs.getInt("motorbike_count"), rs.getInt("car_count")));
    }

    // A household is eligible if at least one residence overlaps the billed month.
    public List<FeeApartment> findOccupiedInPeriod(YearMonth period) {
        return jdbc.query("""
            SELECT a.apartment_id, a.apartment_number, a.area, a.motorbike_count, a.car_count
            FROM apartments a
            WHERE EXISTS (
                SELECT 1 FROM apartment_residents ar
                WHERE ar.apartment_id = a.apartment_id
                  AND ar.move_in_date < ?
                  AND (ar.move_out_date IS NULL OR ar.move_out_date > ?)
                  AND (ar.move_out_date IS NULL OR ar.move_out_date > ar.move_in_date)
            )
            ORDER BY a.apartment_number, a.apartment_id
            """, (rs, n) -> new FeeApartment(rs.getLong("apartment_id"), rs.getString("apartment_number"),
                rs.getBigDecimal("area"), rs.getInt("motorbike_count"), rs.getInt("car_count")),
                java.sql.Date.valueOf(period.plusMonths(1).atDay(1)), java.sql.Date.valueOf(period.atDay(1)));
    }
}
