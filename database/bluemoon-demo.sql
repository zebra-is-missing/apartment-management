-- BlueMoon | Dữ liệu minh họa, các tên người và số giấy tờ đều giả lập.
-- Nạp bằng mysql ở chế độ batch (xem hướng dẫn trong câu trả lời), không dùng --force.
-- Một giao dịch. Nếu mã căn hoặc giấy tờ mẫu đã tồn tại, mysql dừng và rollback.
SET NAMES utf8mb4;
START TRANSACTION;

INSERT INTO apartments (apartment_number, floor, area, apartment_type) VALUES
('BM-0601',6,60,'2 phòng ngủ'), ('BM-0602',6,75,'2 phòng ngủ'),
('BM-1201',12,85,'3 phòng ngủ'), ('BM-1202',12,52,'1 phòng ngủ'),
('BM-3001',30,145,'Penthouse');

SET @today = DATE(UTC_TIMESTAMP() + INTERVAL 7 HOUR);
SET @month = DATE_SUB(@today, INTERVAL (DAYOFMONTH(@today)-1) DAY);
SET @prev = DATE_SUB(@month, INTERVAL 1 MONTH);

INSERT INTO residents (full_name,date_of_birth,gender,national_id) VALUES
('Nguyễn Minh An','1985-06-14','Nam','BM-DEMO-01'),
('Trần Thu Hà','1988-10-23','Nữ','BM-DEMO-02'),
('Nguyễn Ngọc Linh','2015-03-07','Nữ','BM-DEMO-03'),
('Lê Thanh Bình','1992-08-12','Nam','BM-DEMO-04'),
('Vũ Hải Yến','1995-11-21','Nữ','BM-DEMO-05'),
('Phạm Khánh Vy','1981-01-17','Nữ','BM-DEMO-06'),
('Đỗ Đức Long','1980-05-19','Nam','BM-DEMO-07');

INSERT INTO apartment_residents
(apartment_id,resident_id,is_head_of_household,relationship_to_head,move_in_date,move_out_date)
SELECT a.apartment_id,r.resident_id,h.head,h.relation,
       DATE_SUB(@month, INTERVAL h.months_ago MONTH),
       IF(h.former, DATE_SUB(@month, INTERVAL 3 MONTH), NULL)
FROM (
  SELECT 'BM-0601' unit,'BM-DEMO-01' person,1 head,'Chủ hộ' relation,12 months_ago,0 former
  UNION ALL SELECT 'BM-0601','BM-DEMO-02',0,'Vợ',12,0
  UNION ALL SELECT 'BM-0601','BM-DEMO-03',0,'Con',12,0
  UNION ALL SELECT 'BM-0602','BM-DEMO-04',1,'Chủ hộ',6,0
  UNION ALL SELECT 'BM-0602','BM-DEMO-05',0,'Em họ',2,0
  UNION ALL SELECT 'BM-1201','BM-DEMO-06',1,'Chủ hộ',9,0
  UNION ALL SELECT 'BM-1202','BM-DEMO-07',1,'Chủ hộ',12,1
) h JOIN apartments a ON a.apartment_number=h.unit JOIN residents r ON r.national_id=h.person;

INSERT INTO declarations (resident_id,declaration_type,start_date,end_date,reason,permanent_address,destination_address)
SELECT resident_id,'TEMPORARY_RESIDENCE',@prev,@month + INTERVAL 3 MONTH,'Ở cùng gia đình','Hải Phòng',NULL
FROM residents WHERE national_id='BM-DEMO-05'
UNION ALL
SELECT resident_id,'TEMPORARY_ABSENCE',@month,@month + INTERVAL 1 MONTH,'Đi công tác',NULL,'Đà Nẵng'
FROM residents WHERE national_id='BM-DEMO-06';

-- Loại phí mẫu có tên riêng để dễ nhận diện. Mỗi biến tham chiếu đúng dòng vừa tạo.
INSERT INTO fees (fee_name,fee_category,calculation_type,unit_price,description)
VALUES ('Phí dịch vụ chung cư (mẫu)','MANDATORY','PER_UNIT',5000,'Đồng/m²/tháng');
SET @service = LAST_INSERT_ID();

INSERT INTO fees (fee_name,fee_category,calculation_type,unit_price,description)
VALUES ('Phí quản lý chung cư (mẫu)','MANDATORY','PER_UNIT',7000,'Đồng/m²/tháng');
SET @management = LAST_INSERT_ID();

INSERT INTO fees (fee_name,fee_category,calculation_type,unit_price,description)
VALUES ('Phí gửi xe máy (mẫu)','MANDATORY','PER_UNIT',70000,'Đồng/xe/tháng');
SET @motor = LAST_INSERT_ID();

INSERT INTO fees (fee_name,fee_category,calculation_type,unit_price,description)
VALUES ('Phí gửi ô tô (mẫu)','MANDATORY','PER_UNIT',1200000,'Đồng/xe/tháng');
SET @car = LAST_INSERT_ID();

INSERT INTO fees (fee_name,fee_category,calculation_type,unit_price,description)
VALUES ('Phí điện (mẫu)','MANDATORY','FIXED',0,'Thu hộ theo hóa đơn điện');
SET @power = LAST_INSERT_ID();

INSERT INTO fees (fee_name,fee_category,calculation_type,unit_price,description)
VALUES ('Phí nước (mẫu)','MANDATORY','FIXED',0,'Thu hộ theo hóa đơn nước');
SET @water = LAST_INSERT_ID();

INSERT INTO fees (fee_name,fee_category,calculation_type,unit_price,description)
VALUES ('Phí Internet (mẫu)','MANDATORY','FIXED',0,'Thu hộ theo hóa đơn Internet');
SET @internet = LAST_INSERT_ID();

INSERT INTO fees (fee_name,fee_category,calculation_type,unit_price,description)
VALUES ('Quỹ vì người nghèo (mẫu)','VOLUNTARY','FIXED',0,'Đóng góp theo đợt, số tiền tùy tâm');
SET @fund = LAST_INSERT_ID();

-- Gán mã ổn định cho báo cáo; giữ lịch sử hai kỳ của cùng một loại phí mẫu.
UPDATE fees SET fee_code='SERVICE',calculation_type='AREA' WHERE fee_id=@service;
UPDATE fees SET fee_code='MANAGEMENT',calculation_type='AREA' WHERE fee_id=@management;
UPDATE fees SET fee_code='PARKING',calculation_type='VEHICLE' WHERE fee_id IN (@motor,@car);
UPDATE fees SET fee_code='ELECTRICITY',calculation_type='PROVIDER' WHERE fee_id=@power;
UPDATE fees SET fee_code='WATER',calculation_type='PROVIDER' WHERE fee_id=@water;
UPDATE fees SET fee_code='INTERNET',calculation_type='PROVIDER' WHERE fee_id=@internet;
UPDATE fees SET fee_code='DONATION',calculation_type='DONATION',open_from=@month,open_until=LAST_DAY(@month) WHERE fee_id=@fund;
-- BEGIN DEMO VEHICLES (biển số giả, dùng cho căn hộ mẫu)
INSERT INTO apartment_vehicles (apartment_id, plate_number, vehicle_type, vehicle_model, registered_on)
SELECT a.apartment_id, sample.plate_number, sample.vehicle_type, sample.vehicle_model, @today
FROM (
    SELECT 'BM-0601' AS apartment_number, 'DEMO0601A' AS plate_number, 'MOTORBIKE' AS vehicle_type, 'Honda Vision' AS vehicle_model
    UNION ALL SELECT 'BM-0601', 'DEMO0601B', 'MOTORBIKE', 'Yamaha Janus'
    UNION ALL SELECT 'BM-1201', 'DEMO1201A', 'CAR', 'Toyota Vios'
) sample JOIN apartments a ON a.apartment_number = sample.apartment_number
WHERE NOT EXISTS (
    SELECT 1 FROM apartment_vehicles v WHERE v.plate_number = sample.plate_number
);

UPDATE apartments a JOIN (
    SELECT apartment_id, SUM(vehicle_type = 'MOTORBIKE') AS motorbikes, SUM(vehicle_type = 'CAR') AS cars
    FROM apartment_vehicles WHERE cancelled_on IS NULL GROUP BY apartment_id
) v ON v.apartment_id = a.apartment_id
SET a.motorbike_count = GREATEST(a.motorbike_count, v.motorbikes),
    a.car_count = GREATEST(a.car_count, v.cars)
WHERE a.apartment_number IN ('BM-0601', 'BM-1201');
-- END DEMO VEHICLES

-- Hai kỳ phí diện tích của ba hộ đang ở. Hộ 0601 đã nộp kỳ trước.
INSERT INTO apartment_fees (apartment_id,fee_id,fee_period,amount_due,due_date,payment_status)
SELECT a.apartment_id,f.fee_id,DATE_FORMAT(k.period_start,'%Y-%m'),a.area*f.unit_price,
       k.period_start + INTERVAL 19 DAY,
       IF(a.apartment_number='BM-0601' AND k.period_start=@prev,'PAID','UNPAID')
FROM apartments a CROSS JOIN (SELECT @prev period_start UNION ALL SELECT @month) k
JOIN fees f ON f.fee_id IN (@service,@management)
WHERE a.apartment_number IN ('BM-0601','BM-0602','BM-1201');

-- Căn 0601 đăng ký hai xe máy, căn 1201 một ô tô. Điện, nước, Internet theo hóa đơn mẫu.
INSERT INTO apartment_fees (apartment_id,fee_id,fee_period,amount_due,due_date,payment_status)
SELECT a.apartment_id,x.fee_id,DATE_FORMAT(@month,'%Y-%m'),x.amount,@month + INTERVAL 19 DAY,'UNPAID'
FROM (
  SELECT 'BM-0601' unit,@motor fee_id,140000 amount
  UNION ALL SELECT 'BM-1201',@car,1200000
  UNION ALL SELECT 'BM-0601',@power,486000
  UNION ALL SELECT 'BM-0601',@water,96000
  UNION ALL SELECT 'BM-0601',@internet,220000
) x JOIN apartments a ON a.apartment_number=x.unit;

INSERT INTO apartment_fees (apartment_id,fee_id,fee_period,amount_due,due_date,payment_status)
SELECT apartment_id,@fund,CONCAT('Đợt ',DATE_FORMAT(@month,'%m/%Y')),0,LAST_DAY(@month),
       IF(apartment_number='BM-0601','PAID','UNPAID')
FROM apartments WHERE apartment_number IN ('BM-0601','BM-0602','BM-1201');

-- Nhân viên minh họa chỉ dùng để ghi tên người thu trên phiếu.
INSERT INTO users (username,email,password_hash,full_name,role,status)
VALUES ('bm_demo_thungan','bm_demo_thungan@example.invalid','NO_LOGIN_FIXTURE','Hoàng Mai Anh','COLLECTOR','LOCKED');
SET @cashier = LAST_INSERT_ID();
SET @home = (SELECT apartment_id FROM apartments WHERE apartment_number='BM-0601');

INSERT INTO payments (apartment_id,total_amount,payment_method,paid_at,received_by)
SELECT @home,SUM(amount_due),'BANK_TRANSFER',@prev + INTERVAL 14 DAY,@cashier
FROM apartment_fees WHERE apartment_id=@home AND fee_id IN (@service,@management) AND fee_period=DATE_FORMAT(@prev,'%Y-%m');
SET @receipt = LAST_INSERT_ID();
INSERT INTO payment_details (payment_id,apartment_fee_id,amount_paid)
SELECT @receipt,apartment_fee_id,amount_due FROM apartment_fees
WHERE apartment_id=@home AND fee_id IN (@service,@management) AND fee_period=DATE_FORMAT(@prev,'%Y-%m');

INSERT INTO payments (apartment_id,total_amount,payment_method,paid_at,received_by)
VALUES (@home,150000,'CASH',@today,@cashier);
SET @receipt = LAST_INSERT_ID();
INSERT INTO payment_details (payment_id,apartment_fee_id,amount_paid)
SELECT @receipt,apartment_fee_id,150000 FROM apartment_fees WHERE apartment_id=@home AND fee_id=@fund;
COMMIT;
