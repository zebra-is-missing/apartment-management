SET NAMES utf8mb4;
-- Run once on an existing local database; do NOT re-import schema.sql.
ALTER TABLE fees ADD COLUMN collection_code VARCHAR(20) NULL,
    ADD UNIQUE KEY uq_fees_collection_code (collection_code);
ALTER TABLE apartment_fees
    ADD COLUMN collection_type VARCHAR(20) NULL,
    ADD COLUMN area_snapshot DECIMAL(8,2) NULL,
    ADD COLUMN unit_price_snapshot DECIMAL(12,2) NULL,
    ADD COLUMN collection_description TEXT NULL,
    ADD COLUMN created_at DATETIME(6) NULL;
INSERT INTO fees (fee_name,fee_category,calculation_type,unit_price,is_active,collection_code)
VALUES ('Phí dịch vụ (m²)','MANDATORY','PER_UNIT',0,1,'SERVICE'),
       ('Phí quản lý (m²)','MANDATORY','PER_UNIT',0,1,'MANAGEMENT'),
       ('Đóng góp tự nguyện (phiếu thu)','VOLUNTARY','FIXED',0,1,'VOLUNTARY');
