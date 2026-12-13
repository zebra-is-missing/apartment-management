package com.apartment.backend.fee.service;

import com.apartment.backend.apartment.entity.Apartment;
import com.apartment.backend.apartment.entity.ApartmentVehicle;
import com.apartment.backend.apartment.entity.ApartmentVehicle.Type;
import com.apartment.backend.fee.entity.ApartmentFee;
import com.apartment.backend.fee.repository.ApartmentFeeRepository;
import com.apartment.backend.fee.repository.FeeRepository;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static com.apartment.backend.fee.service.FeeRules.money;

@Service
public class ParkingChargeService {
    static final String CODE = "PARKING";

    private final FeeRepository fees;
    private final ApartmentFeeRepository charges;
    private final NamedParameterJdbcTemplate jdbc;

    public ParkingChargeService(FeeRepository fees, ApartmentFeeRepository charges, NamedParameterJdbcTemplate jdbc) {
        this.fees = fees;
        this.charges = charges;
        this.jdbc = jdbc;
    }

    public enum Action { PLATE_ONLY, FIRST_CHARGE, INITIAL_BILL, UPDATE_UNPAID, NEW_CHARGE, SUPPLEMENT }

    public record Preview(String feePeriod, BigDecimal rate, BigDecimal currentAmount,
                          BigDecimal additionalAmount, BigDecimal totalAmount, Action action, BigDecimal monthlyEstimateAfter) {}

    public record Result(Preview preview, Long apartmentFeeId) {}

    private record Plan(Preview preview, Long feeId, int sequence, ApartmentFee target) {}

    public static BigDecimal rate(Type type) {
        return switch (type) {
            case MOTORBIKE -> BigDecimal.valueOf(70_000);
            case CAR -> BigDecimal.valueOf(1_200_000);
        };
    }

    public static BigDecimal monthlyAmount(int motorbikes, int cars) {
        return rate(Type.MOTORBIKE).multiply(BigDecimal.valueOf(motorbikes))
                .add(rate(Type.CAR).multiply(BigDecimal.valueOf(cars)));
    }

    public Preview preview(Apartment apartment, Type type, boolean alreadyCounted, YearMonth month) {
        return plan(apartment, type, alreadyCounted, month, false).preview();
    }

    public void requireUnusedRequest(Long apartmentId, UUID registrationRequestId) {
        if (registrationRequestId == null) return;
        Boolean recorded = jdbc.queryForObject("""
            SELECT EXISTS (SELECT 1 FROM fee_correction_audit
                WHERE action_type = 'VEHICLE_PARKING' AND apartment_id = :apartment
                AND JSON_UNQUOTE(JSON_EXTRACT(snapshot, '$.registrationRequestId')) = :requestId)
            """, Map.of("apartment", apartmentId, "requestId", registrationRequestId.toString()), Boolean.class);
        if (Boolean.TRUE.equals(recorded)) throw FeeRules.conflict("Yêu cầu đăng ký xe này đã được ghi nhận.");
    }

    // The caller holds the apartment write lock from preview validation through the vehicle and charge writes.
    public Result apply(Apartment apartment, ApartmentVehicle vehicle, boolean alreadyCounted,
                        LocalDateTime now, Preview confirmed, UUID registrationRequestId, Long actor) {
        YearMonth month = YearMonth.from(now);
        var plan = plan(apartment, vehicle.getType(), alreadyCounted, month, true);
        var preview = plan.preview();
        if ((confirmed != null && !samePreview(confirmed, preview))
                || (confirmed == null && preview.additionalAmount().signum() > 0)) {
            throw FeeRules.conflict("Phí gửi xe đã thay đổi hoặc chưa được xác nhận. Vui lòng xem lại dự kiến.");
        }
        if (preview.additionalAmount().signum() == 0) return new Result(preview, null);
        if (registrationRequestId == null) throw FeeRules.bad("Thiếu mã yêu cầu đăng ký phương tiện.");

        Long feeId = plan.feeId() == null ? openForRegistration(month) : plan.feeId();
        boolean bike = vehicle.getType() == Type.MOTORBIKE;
        var charge = plan.target();
        BigDecimal before = charge == null ? BigDecimal.ZERO : charge.getAmountDue();
        int bikes = 0, cars = 0;
        if (charge == null) {
            charge = newRow(apartment, feeId, month, plan.sequence(), now);
            if (preview.action() == Action.INITIAL_BILL) {
                bikes = apartment.getMotorbikeCount();
                cars = apartment.getCarCount();
            }
        } else {
            bikes = charge.getMotorbikeSnapshot();
            cars = charge.getCarSnapshot();
        }
        // Split a legacy combined unpaid bill only when its stored counts explain the full amount.
        if ((bike ? cars : bikes) > 0) {
            var other = newRow(apartment, feeId, month, Math.addExact(plan.sequence(), 1), now);
            other.setDueDate(charge.getDueDate());
            other.setDescription(charge.getDescription());
            setAmounts(other, bike ? 0 : bikes, bike ? cars : 0);
            charges.save(other);
        }
        setAmounts(charge, bike ? Math.incrementExact(bikes) : 0, bike ? 0 : Math.incrementExact(cars));
        charge = charges.saveAndFlush(charge);
        audit(apartment, vehicle, charge, before, now, actor, preview.action(), registrationRequestId);
        return new Result(preview, charge.getApartmentFeeId());
    }

    private ApartmentFee newRow(Apartment apartment, Long feeId, YearMonth month, int sequence, LocalDateTime now) {
        var row = new ApartmentFee();
        row.setApartmentId(apartment.getId());
        row.setFeeId(feeId);
        row.setFeePeriod(month.toString());
        row.setContributionNo(sequence);
        row.setDueDate(month.plusMonths(1).atEndOfMonth());
        row.setCreatedAt(now);
        return row;
    }

    private void setAmounts(ApartmentFee row, int bikes, int cars) {
        row.setMotorbikeSnapshot(bikes);
        row.setCarSnapshot(cars);
        row.setAmountDue(money(monthlyAmount(bikes, cars), true));
    }

    static final String INCREMENTAL = "VEHICLE_INCREMENTAL";

    // Different apartments can register their first vehicle simultaneously.
    // The unique (fee_code, fee_period) key serializes creation without issuing building-wide bills.
    private Long openForRegistration(YearMonth month) {
        var params = Map.of("period", month.toString(), "name", FeeRules.NAMES.get(CODE), "mode", INCREMENTAL);
        jdbc.update("""
            INSERT INTO fees(fee_code, fee_period, fee_name, fee_category, calculation_type, unit_price, is_active)
            VALUES ('PARKING', :period, :name, 'MANDATORY', :mode, 0, 1)
            ON DUPLICATE KEY UPDATE fee_id = fee_id
            """, params);
        return fees.findByFeeCodeAndFeePeriod(CODE, month.toString()).orElseThrow().getFeeId();
    }

    private Plan plan(Apartment apartment, Type type, boolean alreadyCounted, YearMonth month, boolean lock) {
        String period = month.toString();
        BigDecimal rate = rate(type);
        BigDecimal monthlyEstimate = monthlyAmount(apartment.getMotorbikeCount(), apartment.getCarCount())
                .add(alreadyCounted ? BigDecimal.ZERO : rate);
        var campaign = fees.findByFeeCodeAndFeePeriod(CODE, period);
        Long feeId = campaign.map(f -> f.getFeeId()).orElse(null);
        List<ApartmentFee> rows = feeId == null ? List.of() : lock
                ? charges.findParkingForUpdate(feeId, apartment.getId(), period)
                : charges.findByFeeIdAndApartmentIdOrderByApartmentFeeId(feeId, apartment.getId());
        rows = rows.stream().filter(row -> period.equals(row.getFeePeriod())).toList();
        BigDecimal current = rows.stream().map(ApartmentFee::getAmountDue)
                .filter(java.util.Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add);
        if (alreadyCounted) {
            return new Plan(new Preview(period, rate, current, BigDecimal.ZERO, current, Action.PLATE_ONLY, monthlyEstimate),
                    feeId, 0, null);
        }
        if (rows.isEmpty()) {
            boolean hasExisting = monthlyEstimate.compareTo(rate) > 0;
            return new Plan(new Preview(period, rate, current, monthlyEstimate, monthlyEstimate,
                    hasExisting ? Action.INITIAL_BILL : Action.FIRST_CHARGE, monthlyEstimate), feeId, 2, null);
        }
        var matching = rows.stream().filter(row -> {
            Integer count = type == Type.MOTORBIKE ? row.getMotorbikeSnapshot() : row.getCarSnapshot();
            return count != null && count > 0;
        }).toList();
        var target = matching.stream().filter(this::editable).findFirst().orElse(null);
        Action action = target != null ? Action.UPDATE_UNPAID
                : matching.isEmpty() ? Action.NEW_CHARGE : Action.SUPPLEMENT;
        int sequence = Math.incrementExact(rows.stream().mapToInt(ApartmentFee::getContributionNo).max().orElse(1));
        return new Plan(new Preview(period, rate, current, rate, current.add(rate), action, monthlyEstimate),
                feeId, Math.max(2, sequence), target);
    }

    private boolean editable(ApartmentFee row) {
        if (!("UNPAID".equals(row.getPaymentStatus()) || "OVERDUE".equals(row.getPaymentStatus()))
                || row.getMotorbikeSnapshot() == null || row.getCarSnapshot() == null || row.getAmountDue() == null
                || monthlyAmount(row.getMotorbikeSnapshot(), row.getCarSnapshot()).compareTo(row.getAmountDue()) != 0)
            return false;
        Long id = row.getApartmentFeeId();
        return charges.countPaymentDetails(id) == 0 && !Boolean.TRUE.equals(jdbc.queryForObject("""
            SELECT EXISTS (SELECT 1 FROM fee_correction_audit
                WHERE action_type = 'CANCEL_PAYMENT' AND apartment_id = :apartment
                AND JSON_CONTAINS(snapshot, JSON_OBJECT('charge', JSON_OBJECT('apartmentFeeId', :id)), '$.items'))
            """, Map.of("apartment", row.getApartmentId(), "id", id), Boolean.class));
    }

    private static boolean samePreview(Preview expected, Preview actual) {
        return actual.feePeriod().equals(expected.feePeriod()) && actual.action() == expected.action()
                && expected.rate() != null && actual.rate().compareTo(expected.rate()) == 0
                && expected.currentAmount() != null && actual.currentAmount().compareTo(expected.currentAmount()) == 0
                && expected.additionalAmount() != null && actual.additionalAmount().compareTo(expected.additionalAmount()) == 0
                && expected.totalAmount() != null && actual.totalAmount().compareTo(expected.totalAmount()) == 0;
    }

    private void audit(Apartment apartment, ApartmentVehicle vehicle, ApartmentFee charge, BigDecimal before,
                       LocalDateTime now, Long actor, Action action, UUID registrationRequestId) {
        int written = jdbc.update("""
            INSERT INTO fee_correction_audit(action_type, original_id, apartment_id, reason, actor_id, actor_name,
                corrected_at, snapshot)
            SELECT 'VEHICLE_PARKING', :charge, :apartment, 'Đăng ký thêm phương tiện', user_id, username, :now,
                JSON_OBJECT('action', :action, 'apartmentNumber', :apartmentNumber, 'vehicleId', :vehicle,
                    'registrationRequestId', :requestId,
                    'plateNumber', :plate, 'vehicleType', :type, 'feePeriod', :period,
                    'beforeAmount', :before, 'afterAmount', :after, 'motorbikes', :motorbikes, 'cars', :cars)
            FROM users WHERE user_id = :actor
            """, Map.ofEntries(Map.entry("charge", charge.getApartmentFeeId()), Map.entry("apartment", apartment.getId()),
                Map.entry("now", now), Map.entry("action", action.name()), Map.entry("apartmentNumber", apartment.getApartmentNumber()),
                Map.entry("vehicle", vehicle.getId()), Map.entry("plate", vehicle.getPlateNumber()),
                Map.entry("type", vehicle.getType().name()), Map.entry("period", charge.getFeePeriod()),
                Map.entry("before", before), Map.entry("after", charge.getAmountDue()), Map.entry("actor", actor),
                Map.entry("motorbikes", charge.getMotorbikeSnapshot()), Map.entry("cars", charge.getCarSnapshot()),
                Map.entry("requestId", registrationRequestId.toString())));
        if (written != 1) throw FeeRules.conflict("Không thể ghi nhận người thực hiện điều chỉnh phí.");
    }
}
