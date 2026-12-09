package com.apartment.backend.fee.service;

import com.apartment.backend.fee.dto.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Statement;
import java.time.*;
import java.util.List;

@Service
@Transactional
public class FeeCollectionService {
    private final JdbcTemplate jdbc;
    private static final BigDecimal MAX_AMOUNT = new BigDecimal("9999999999.99");
    private static final ZoneId VN = ZoneId.of("Asia/Ho_Chi_Minh");

    public FeeCollectionService(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    private static final RowMapper<CollectionApartmentResponse> APARTMENT = (rs, n) ->
        new CollectionApartmentResponse(rs.getLong("apartment_id"),
            rs.getString("apartment_number"), rs.getBigDecimal("area"));

    private static final String SELECT_ROWS = """
        SELECT af.apartment_fee_id, af.apartment_id, a.apartment_number,
               CASE af.collection_type
                 WHEN 'SERVICE' THEN 'Phí dịch vụ'
                 WHEN 'MANAGEMENT' THEN 'Phí quản lý'
                 WHEN 'VOLUNTARY' THEN 'Đóng góp tự nguyện'
                 ELSE f.fee_name END AS fee_name,
               CASE WHEN af.collection_type = 'VOLUNTARY' THEN 'VOLUNTARY'
                    WHEN af.collection_type IN ('SERVICE','MANAGEMENT') THEN 'MANDATORY'
                    ELSE f.fee_category END AS category,
               CASE WHEN af.collection_type = 'VOLUNTARY' THEN 'VOLUNTARY'
                    WHEN af.collection_type IN ('SERVICE','MANAGEMENT') THEN 'AREA'
                    ELSE COALESCE(f.calculation_type,'LEGACY') END AS calculation_method,
               af.amount_due, af.payment_status, af.created_at, af.collection_description
        FROM apartment_fees af
        JOIN apartments a ON a.apartment_id = af.apartment_id
        JOIN fees f ON f.fee_id = af.fee_id
        """;

    private static final RowMapper<FeeCollectionResponse> ROW = (rs, n) ->
        new FeeCollectionResponse(rs.getLong("apartment_fee_id"),
            rs.getLong("apartment_id"), rs.getString("apartment_number"),
            rs.getString("fee_name"), rs.getString("category"),
            rs.getString("calculation_method"), rs.getBigDecimal("amount_due"),
            rs.getString("payment_status"), rs.getObject("created_at", LocalDateTime.class),
            rs.getString("collection_description"));

    @Transactional(readOnly = true)
    public List<CollectionApartmentResponse> apartments() {
        return jdbc.query("SELECT apartment_id, apartment_number, area FROM apartments ORDER BY apartment_number", APARTMENT);
    }

    @Transactional(readOnly = true)
    public List<FeeCollectionResponse> list() {
        return jdbc.query(SELECT_ROWS + " ORDER BY af.apartment_fee_id DESC", ROW);
    }

    private FeeCollectionResponse find(long id) {
        return jdbc.query(SELECT_ROWS + " WHERE af.apartment_fee_id = ?", ROW, id)
            .stream().findFirst().orElseThrow(() -> fail(HttpStatus.NOT_FOUND, "Không tìm thấy khoản thu"));
    }

    public FeeCollectionResponse create(FeeCollectionRequest request) {
        // Lock apartment to serialize concurrent creation requests for this apartment.
        var apt = jdbc.query("SELECT apartment_id, apartment_number, area FROM apartments WHERE apartment_id = ? FOR UPDATE",
            APARTMENT, request.apartmentId()).stream().findFirst()
            .orElseThrow(() -> fail(HttpStatus.NOT_FOUND, "Căn hộ chưa được đăng ký"));

        boolean mandatory = "MANDATORY".equals(request.category());
        if (!mandatory && !"VOLUNTARY".equals(request.category()))
            throw fail(HttpStatus.BAD_REQUEST, "Danh mục không hợp lệ");
        String code;
        BigDecimal price = null;
        BigDecimal area = null;
        BigDecimal total;
        if (mandatory) {
            code = request.feeType();
            if (!"SERVICE".equals(code) && !"MANAGEMENT".equals(code))
                throw fail(HttpStatus.BAD_REQUEST, "Chọn phí dịch vụ hoặc phí quản lý");
            if (request.amount() != null)
                throw fail(HttpStatus.BAD_REQUEST, "Không nhập tổng tiền cho phí bắt buộc");
            price = positiveInteger(request.unitPrice());
            area = apt.area();
            if (area == null || area.signum() <= 0)
                throw fail(HttpStatus.BAD_REQUEST, "Diện tích căn hộ không hợp lệ");
            total = calculateAreaFee(area, price);
        } else {
            code = "VOLUNTARY";
            if (request.feeType() != null || request.unitPrice() != null)
                throw fail(HttpStatus.BAD_REQUEST, "Khoản tự nguyện không tính theo diện tích");
            total = positiveInteger(request.amount());
        }
        if (total.signum() <= 0 || total.compareTo(MAX_AMOUNT) > 0)
            throw fail(HttpStatus.BAD_REQUEST, "Tổng tiền vượt phạm vi hoặc không hợp lệ");

        Long feeId = jdbc.query("SELECT fee_id FROM fees WHERE collection_code = ? AND is_active = 1",
            (rs, n) -> rs.getLong(1), code).stream().findFirst()
            .orElseThrow(() -> fail(HttpStatus.CONFLICT, "Chưa cấu hình danh mục phí hệ thống"));

        LocalDateTime now = LocalDateTime.now(VN);
        YearMonth month = YearMonth.from(now);
        if (mandatory) {
            // Current read, not a cached snapshot; apartment lock serializes v2 writers.
            var duplicate = jdbc.query("SELECT apartment_fee_id FROM apartment_fees WHERE apartment_id = ? AND fee_id = ? AND fee_period = ? FOR UPDATE",
                (rs, n) -> rs.getLong(1), apt.id(), feeId, month.toString());
            if (!duplicate.isEmpty())
                throw fail(HttpStatus.CONFLICT, "Căn hộ đã có khoản phí này trong tháng");
        }

        long id = insertKey("""
            INSERT INTO apartment_fees (apartment_id,fee_id,fee_period,amount_due,due_date,
                payment_status,collection_type,area_snapshot,unit_price_snapshot,collection_description,created_at)
            VALUES (?,?,?,?,?,'UNPAID',?,?,?,?,?)
            """, apt.id(), feeId, month.toString(), total, month.atEndOfMonth(),
            code, area, price, request.description(), now);
        return find(id);
    }

    // Local old-branch adapter. Replace with shared PaymentService on main.
    public FeeCollectionResponse collect(long id) {
        record Pending(long apartmentId, BigDecimal amount, String status) {}
        Pending item = jdbc.query("""
            SELECT apartment_id,amount_due,payment_status FROM apartment_fees
            WHERE apartment_fee_id = ? FOR UPDATE
            """, (rs, n) -> new Pending(rs.getLong(1), rs.getBigDecimal(2), rs.getString(3)), id)
            .stream().findFirst().orElseThrow(() -> fail(HttpStatus.NOT_FOUND, "Không tìm thấy khoản thu"));
        if ("PAID".equals(item.status())) return find(id); // retry does not create a second receipt
        if (!"UNPAID".equals(item.status()) || item.amount().signum() <= 0)
            throw fail(HttpStatus.CONFLICT, "Chỉ xác nhận khoản chưa thanh toán có số tiền dương");

        // Old branch has no Java PaymentService. received_by nullable in the given schema.
        long paymentId = insertKey("""
            INSERT INTO payments (apartment_id,total_amount,payment_method,received_by)
            VALUES (?,?,'CASH',NULL)
            """, item.apartmentId(), item.amount());
        jdbc.update("INSERT INTO payment_details (payment_id,apartment_fee_id,amount_paid) VALUES (?,?,?)",
            paymentId, id, item.amount());
        jdbc.update("UPDATE apartment_fees SET payment_status = 'PAID' WHERE apartment_fee_id = ?", id);
        return find(id);
    }

    public static BigDecimal calculateAreaFee(BigDecimal area, BigDecimal price) {
        return area.multiply(price).setScale(0, RoundingMode.HALF_UP);
    }

    private BigDecimal positiveInteger(BigDecimal value) {
        if (value == null || value.signum() <= 0 || value.stripTrailingZeros().scale() > 0
                || value.compareTo(MAX_AMOUNT) > 0)
            throw fail(HttpStatus.BAD_REQUEST, "Số tiền phải là số nguyên dương hợp lệ");
        return value;
    }

    private long insertKey(String sql, Object... args) {
        KeyHolder key = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            for (int i = 0; i < args.length; i++) ps.setObject(i + 1, args[i]);
            return ps;
        }, key);
        if (key.getKey() == null) throw new IllegalStateException("Missing generated key");
        return key.getKey().longValue();
    }

    private ResponseStatusException fail(HttpStatus status, String message) {
        return new ResponseStatusException(status, message);
    }
}
