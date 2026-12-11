-- Upgrade a database that already has the fee and residence migrations.
-- Existing apartment records, vehicle counts and receipts are preserved.
SET @add_contribution_column = IF(
  EXISTS (SELECT 1 FROM information_schema.columns
          WHERE table_schema = DATABASE() AND table_name = 'apartment_fees' AND column_name = 'contribution_no'),
  'DO 0',
  'ALTER TABLE apartment_fees ADD COLUMN contribution_no INT NOT NULL DEFAULT 0 AFTER fee_period'
);
PREPARE schema_upgrade FROM @add_contribution_column;
EXECUTE schema_upgrade;
DEALLOCATE PREPARE schema_upgrade;

SET @legacy_index = EXISTS (SELECT 1 FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'apartment_fees' AND index_name = 'uq_apartment_fee_period');
SET @current_index = EXISTS (SELECT 1 FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'apartment_fees' AND index_name = 'uq_apartment_fee_period_contribution');
SET @duplicate_charges = EXISTS (SELECT 1 FROM apartment_fees
    GROUP BY apartment_id, fee_id, fee_period, contribution_no HAVING COUNT(*) > 1);

-- Leave duplicate legacy data available for review rather than changing receipts.
SET @update_period_index = CASE
  WHEN @duplicate_charges THEN 'DO 0'
  WHEN @legacy_index AND @current_index THEN 'ALTER TABLE apartment_fees DROP INDEX uq_apartment_fee_period'
  WHEN @legacy_index THEN 'ALTER TABLE apartment_fees ADD UNIQUE KEY uq_apartment_fee_period_contribution (apartment_id, fee_id, fee_period, contribution_no), DROP INDEX uq_apartment_fee_period'
  WHEN NOT @current_index THEN 'ALTER TABLE apartment_fees ADD UNIQUE KEY uq_apartment_fee_period_contribution (apartment_id, fee_id, fee_period, contribution_no)'
  ELSE 'DO 0'
END;
PREPARE schema_upgrade FROM @update_period_index;
EXECUTE schema_upgrade;
DEALLOCATE PREPARE schema_upgrade;
SELECT @duplicate_charges AS legacy_duplicate_charges_require_review;
CREATE TABLE IF NOT EXISTS `apartment_vehicles` (
  `vehicle_id` bigint NOT NULL AUTO_INCREMENT,
  `apartment_id` bigint NOT NULL,
  `plate_number` varchar(20) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `vehicle_type` varchar(10) NOT NULL,
  `vehicle_model` varchar(80) DEFAULT NULL,
  `registered_on` date NOT NULL,
  `cancelled_on` date DEFAULT NULL,
  `active_plate` varchar(20) CHARACTER SET ascii COLLATE ascii_bin
    GENERATED ALWAYS AS (CASE WHEN `cancelled_on` IS NULL THEN `plate_number` END) STORED,
  PRIMARY KEY (`vehicle_id`),
  UNIQUE KEY `uq_apartment_vehicle_active_plate` (`active_plate`),
  KEY `idx_apartment_vehicle_history` (`apartment_id`,`cancelled_on`,`vehicle_type`),
  CONSTRAINT `fk_vehicle_apartment` FOREIGN KEY (`apartment_id`) REFERENCES `apartments` (`apartment_id`),
  CONSTRAINT `chk_apartment_vehicle_type` CHECK (`vehicle_type` IN ('MOTORBIKE','CAR')),
  CONSTRAINT `chk_apartment_vehicle_dates` CHECK (`cancelled_on` IS NULL OR `cancelled_on` >= `registered_on`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @add_vehicle_model = IF(
  EXISTS (SELECT 1 FROM information_schema.columns
          WHERE table_schema = DATABASE() AND table_name = 'apartment_vehicles' AND column_name = 'vehicle_model'),
  'DO 0',
  'ALTER TABLE apartment_vehicles ADD COLUMN vehicle_model VARCHAR(80) DEFAULT NULL AFTER vehicle_type'
);
PREPARE schema_upgrade FROM @add_vehicle_model;
EXECUTE schema_upgrade;
DEALLOCATE PREPARE schema_upgrade;
CREATE TABLE IF NOT EXISTS `fee_correction_audit` (
  `audit_id` bigint NOT NULL AUTO_INCREMENT,
  `action_type` varchar(30) NOT NULL,
  `original_id` bigint NOT NULL,
  `apartment_id` bigint NOT NULL,
  `reason` varchar(1000) NOT NULL,
  `actor_id` bigint NOT NULL,
  `actor_name` varchar(100) NOT NULL,
  `corrected_at` datetime NOT NULL,
  `refund_amount` decimal(12,2) NOT NULL DEFAULT 0,
  `snapshot` json NOT NULL,
  PRIMARY KEY (`audit_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
