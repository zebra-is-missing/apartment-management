package com.apartment.backend.fee.repository;
import com.apartment.backend.fee.dto.FeeApartment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;
@Repository
public class FeeApartmentRepository {
    private static final String SELECT_APARTMENTS =
            "SELECT apartment_id, apartment_number, area, motorbike_count, car_count FROM apartments a";
    private static final String APARTMENT_ORDER = " ORDER BY apartment_number, apartment_id";
    private static final RowMapper<FeeApartment> APARTMENT_ROW = (rs, n) ->
            new FeeApartment(rs.getLong("apartment_id"), rs.getString("apartment_number"),
                    rs.getBigDecimal("area"), rs.getInt("motorbike_count"), rs.getInt("car_count"));

    private final JdbcTemplate jdbc;
    public FeeApartmentRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }
    public List<FeeApartment> findAll() {
        return jdbc.query(SELECT_APARTMENTS + APARTMENT_ORDER, APARTMENT_ROW);
    }

    public List<FeeApartment> findOccupiedOn(LocalDate day) {
        return jdbc.query(SELECT_APARTMENTS + """
                 WHERE EXISTS (
                     SELECT 1 FROM apartment_residents ar
                     WHERE ar.apartment_id = a.apartment_id
                       AND ar.move_in_date <= ?
                       AND (ar.move_out_date IS NULL OR ar.move_out_date > ?)
                 )
                """ + APARTMENT_ORDER, APARTMENT_ROW, day, day);
    }
}
