-- Run once on an existing database before starting the new backend.
ALTER TABLE residents
  ADD COLUMN date_of_death DATE NULL;

ALTER TABLE apartment_residents
  ADD COLUMN household_split TINYINT(1) NOT NULL DEFAULT 0;
