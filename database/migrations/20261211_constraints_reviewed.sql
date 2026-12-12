-- Execute only AFTER backup and review of 20261211_preflight.sql on a migrated copy.
-- MySQL DDL commits implicitly; run each statement separately and verify.
-- The period uniqueness constraint is now managed by 20261211_fee_corrections.sql (includes contribution_no).
ALTER TABLE payment_details ADD CONSTRAINT chk_payment_detail_positive CHECK (amount_paid > 0);
ALTER TABLE payments ADD CONSTRAINT chk_payment_total_positive CHECK (total_amount > 0);
ALTER TABLE apartment_fees ADD CONSTRAINT chk_payment_status CHECK (payment_status IN ('UNPAID','PARTIAL','PAID','OVERDUE'));
CREATE INDEX idx_payments_paid_at ON payments (paid_at);
CREATE INDEX idx_apartment_fees_payment_status ON apartment_fees (payment_status);
-- fee_category and role checks require data classification and synchronized application migration.
-- Do not automatically convert raw ADMIN into a trusted admin.
