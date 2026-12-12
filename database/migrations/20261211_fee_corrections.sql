-- Back up first. Stop backend while running this migration on the existing database.
-- Check preflight: duplicate mandatory fee records must be resolved manually before the new UNIQUE index.
SELECT apartment_id, fee_id, fee_period, COUNT(*) AS duplicates
FROM apartment_fees GROUP BY apartment_id, fee_id, fee_period HAVING COUNT(*) > 1;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='apartment_fees' AND column_name='contribution_no'),
    'SELECT 1', 'ALTER TABLE apartment_fees ADD COLUMN contribution_no INT NOT NULL DEFAULT 0');
PREPARE migration_stmt FROM @sql; EXECUTE migration_stmt; DEALLOCATE PREPARE migration_stmt;

-- Install the replacement unique index before removing the older one (if present).
SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.statistics WHERE table_schema=DATABASE() AND table_name='apartment_fees' AND index_name='uq_apartment_fee_period_contribution'),
    'SELECT 1', 'ALTER TABLE apartment_fees ADD UNIQUE KEY uq_apartment_fee_period_contribution (apartment_id,fee_id,fee_period,contribution_no)');
PREPARE migration_stmt FROM @sql; EXECUTE migration_stmt; DEALLOCATE PREPARE migration_stmt;
SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.statistics WHERE table_schema=DATABASE() AND table_name='apartment_fees' AND index_name='uq_apartment_fee_period')
    AND EXISTS(SELECT 1 FROM information_schema.statistics WHERE table_schema=DATABASE() AND table_name='apartment_fees' AND index_name='uq_apartment_fee_period_contribution'),
    'ALTER TABLE apartment_fees DROP INDEX uq_apartment_fee_period', 'SELECT 1');
PREPARE migration_stmt FROM @sql; EXECUTE migration_stmt; DEALLOCATE PREPARE migration_stmt;

CREATE TABLE IF NOT EXISTS fee_correction_audit (
    audit_id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    action_type VARCHAR(30) NOT NULL,
    original_id BIGINT NOT NULL,
    apartment_id BIGINT NOT NULL,
    reason VARCHAR(1000) NOT NULL,
    actor_id BIGINT NOT NULL,
    actor_name VARCHAR(50) NOT NULL,
    corrected_at DATETIME NOT NULL,
    refund_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
    snapshot JSON NOT NULL,
    UNIQUE KEY uq_fee_correction_original (action_type, original_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Close old zero-value provider obligations without making a zero-value receipt.
UPDATE apartment_fees af JOIN fees f ON f.fee_id=af.fee_id
LEFT JOIN payment_details pd ON pd.apartment_fee_id=af.apartment_fee_id
SET af.payment_status='PAID'
WHERE f.fee_code IN ('ELECTRICITY','WATER','INTERNET') AND af.amount_due=0
  AND af.payment_status IN ('UNPAID','OVERDUE') AND pd.payment_detail_id IS NULL
;
