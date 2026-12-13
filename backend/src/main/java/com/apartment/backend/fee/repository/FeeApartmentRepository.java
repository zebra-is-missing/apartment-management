package com.apartment.backend.fee.repository;
import com.apartment.backend.fee.dto.FeeApartment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;
import java.time.YearMonth;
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

    public List<FeeApartment> findOccupiedInPeriod(YearMonth period) {
        return jdbc.query(SELECT_APARTMENTS + """
                 WHERE EXISTS (
                     SELECT 1 FROM apartment_residents ar
                     WHERE ar.apartment_id = a.apartment_id
                       AND ar.move_in_date < ?
                       AND (ar.move_out_date IS NULL OR ar.move_out_date > ?)
                       AND (ar.move_out_date IS NULL OR ar.move_out_date > ar.move_in_date)
                 )
                """ + APARTMENT_ORDER, APARTMENT_ROW, period.plusMonths(1).atDay(1), period.atDay(1));
    }

    public List<FeeApartment> findAllForParkingGeneration() {
        return jdbc.query(SELECT_APARTMENTS + " ORDER BY apartment_id FOR UPDATE", APARTMENT_ROW);
    }

    // Only active registrations are included in apartment counts. A cancelled vehicle
    // keeps its original charge but must not offset another vehicle in the bulk bill.
    public List<FeeApartment> remainingForParking(long feeId) {
        return jdbc.query("""
            SELECT a.apartment_id, a.apartment_number, a.area,
                   a.motorbike_count - COALESCE(b.bikes, 0) AS bikes,
                   a.car_count - COALESCE(b.cars, 0) AS cars
            FROM apartments a LEFT JOIN (
                SELECT v.apartment_id, SUM(v.vehicle_type='MOTORBIKE') bikes, SUM(v.vehicle_type='CAR') cars
                FROM fee_correction_audit x JOIN apartment_fees af ON af.apartment_fee_id=x.original_id
                JOIN apartment_vehicles v ON v.vehicle_id=JSON_EXTRACT(x.snapshot,'$.vehicleId')
                WHERE x.action_type='VEHICLE_PARKING' AND af.fee_id=? AND v.cancelled_on IS NULL
                GROUP BY v.apartment_id
            ) b ON b.apartment_id=a.apartment_id
            WHERE NOT EXISTS (
                SELECT 1 FROM fee_correction_audit x JOIN apartment_fees af ON af.apartment_fee_id=x.original_id
                WHERE af.fee_id=? AND af.apartment_id=a.apartment_id AND x.action_type='VEHICLE_PARKING'
                  AND JSON_UNQUOTE(JSON_EXTRACT(x.snapshot,'$.action'))='INITIAL_BILL'
            )
            """, (rs, n) -> new FeeApartment(rs.getLong("apartment_id"), rs.getString("apartment_number"),
                rs.getBigDecimal("area"), rs.getInt("bikes"), rs.getInt("cars")), feeId, feeId);
    }

}
