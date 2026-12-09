-- Run ONCE on original database after backup. Stop backend first.
ALTER TABLE apartments
  ADD COLUMN motorbike_count INT NOT NULL DEFAULT 0,
  ADD COLUMN car_count INT NOT NULL DEFAULT 0,
  ADD CONSTRAINT chk_apartment_vehicle_counts CHECK (motorbike_count >= 0 AND car_count >= 0);
ALTER TABLE fees
  ADD COLUMN fee_code VARCHAR(30) NULL,
  ADD COLUMN fee_period VARCHAR(20) NULL,
  ADD COLUMN open_from DATE NULL,
  ADD COLUMN open_until DATE NULL,
  ADD UNIQUE KEY uq_fee_code_period (fee_code, fee_period);
ALTER TABLE apartment_fees
  MODIFY COLUMN amount_due DECIMAL(12,2) NULL,
  ADD COLUMN description TEXT NULL,
  ADD COLUMN created_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN area_snapshot DECIMAL(8,2) NULL,
  ADD COLUMN motorbike_snapshot INT NULL,
  ADD COLUMN car_snapshot INT NULL;
-- Existing rows have unknown actual creation time; do not invent it.
UPDATE apartment_fees SET created_at = NULL;
