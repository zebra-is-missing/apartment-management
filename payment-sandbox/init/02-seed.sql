-- Synthetic fixtures, only for the isolated Payment sandbox.
USE apartment_payment_test;
SET NAMES utf8mb4;
START TRANSACTION;

-- Identity used by receivedBy; not a login fixture (authentication is outside Payment).
INSERT INTO users (user_id, username, email, password_hash, full_name, role, status) VALUES
(66, 'payment_test_66', 'collector66@example.invalid', 'TEST_ONLY_NO_LOGIN', 'Nhân viên thu thử 66', 'COLLECTOR', 'ACTIVE'),
(67, 'payment_test_67', 'collector67@example.invalid', 'TEST_ONLY_NO_LOGIN', 'Nhân viên thu thử 67', 'COLLECTOR', 'ACTIVE');

INSERT INTO apartments (apartment_id, apartment_number, floor, area, apartment_type) VALUES
(131, 'TEST-A101', 1, 60.00, '2BR'),
(132, 'TEST-A102', 1, 75.00, '2BR'),
(133, 'TEST-A201', 2, 60.00, '2BR'),
(134, 'TEST-A202', 2, 45.00, '1BR'),
(135, 'TEST-A301', 3, 50.00, '1BR');

INSERT INTO fees (fee_id, fee_name, fee_category, calculation_type, unit_price, is_active, description) VALUES
(781, 'Phí quản lý thử nghiệm', 'MANDATORY', 'PER_AREA', 5000.00, 1, 'Dữ liệu giả lập; nghĩa vụ được tạo sẵn để test Payment'),
(782, 'Phí gửi xe thử nghiệm', 'MANDATORY', 'FIXED', 100000.00, 1, 'Dữ liệu giả lập'),
(783, 'Đóng góp tự nguyện thử nghiệm', 'VOLUNTARY', 'FIXED', 50000.00, 1, 'Nghĩa vụ đã được tạo sẵn; không test quy tắc tạo khoản thu');

UPDATE fees SET fee_code = CASE fee_id WHEN 781 THEN 'MANAGEMENT' WHEN 782 THEN 'PARKING' WHEN 783 THEN 'CONTRIBUTION' END WHERE fee_id IN (781,782,783);
INSERT INTO fees (fee_id,fee_name,fee_category,calculation_type,unit_price,is_active,fee_code,open_from,open_until)
VALUES (784,'Quỹ sandbox mở thử','VOLUNTARY','DONATION',0,1,'DONATION',CURRENT_DATE(),DATE_ADD(CURRENT_DATE(),INTERVAL 30 DAY));

-- 131: all unpaid; 132: mixed; 133: fully paid; 134: no obligations;
-- 135: unpaid in two periods, including a decimal amount for display testing.
INSERT INTO apartment_fees
(apartment_fee_id, apartment_id, fee_id, fee_period, amount_due, due_date, payment_status) VALUES
(1001, 131, 781, '2026-11', 300000.00, '2026-11-20', 'UNPAID'),
(1002, 131, 782, '2026-11', 100000.00, '2026-11-20', 'UNPAID'),
(1003, 131, 783, '2026-11', 50000.00, '2026-11-20', 'UNPAID'),
(1004, 132, 781, '2026-11', 375000.00, '2026-11-20', 'PAID'),
(1005, 132, 782, '2026-11', 100000.00, '2026-11-20', 'UNPAID'),
(1006, 133, 781, '2026-11', 300000.00, '2026-11-20', 'PAID'),
(1007, 133, 782, '2026-11', 100000.00, '2026-11-20', 'PAID'),
(1008, 135, 781, '2026-10', 250000.00, '2026-10-20', 'UNPAID'),
(1009, 135, 781, '2026-11', 250000.50, '2026-11-20', 'UNPAID');

INSERT INTO payments (payment_id, apartment_id, total_amount, payment_method, paid_at, received_by) VALUES
(2001, 132, 375000.00, 'CASH', '2026-11-10 09:00:00', 66),
(2002, 133, 400000.00, 'BANK_TRANSFER', '2026-11-11 10:30:00', 67);

INSERT INTO payment_details (payment_detail_id, payment_id, apartment_fee_id, amount_paid) VALUES
(3001, 2001, 1004, 375000.00),
(3002, 2002, 1006, 300000.00),
(3003, 2002, 1007, 100000.00);
COMMIT;
