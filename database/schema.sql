-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: apartment_management
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `apartments`
--

DROP TABLE IF EXISTS `payment_details`;
DROP TABLE IF EXISTS `payments`;
DROP TABLE IF EXISTS `apartment_fees`;
DROP TABLE IF EXISTS `resident_statuses`;
DROP TABLE IF EXISTS `household_members`;
DROP TABLE IF EXISTS `residents`;
DROP TABLE IF EXISTS `fee_periods`;
DROP TABLE IF EXISTS `fee_types`;
DROP TABLE IF EXISTS `users`;
DROP TABLE IF EXISTS `apartments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `apartments` (
  `apartment_id` bigint NOT NULL AUTO_INCREMENT,
  `apartment_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `apartment_number` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `apartment_type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `floor` int NOT NULL,
  `area` decimal(10,2) NOT NULL,
  `car_count` int NOT NULL DEFAULT '0',
  `motorcycle_count` int NOT NULL DEFAULT '0',
  `status` enum('OCCUPIED','VACANT') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'VACANT',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`apartment_id`),
  UNIQUE KEY `apartment_code` (`apartment_code`),
  UNIQUE KEY `apartment_number` (`apartment_number`),
  CONSTRAINT `chk_apartment_area` CHECK ((`area` > 0)),
  CONSTRAINT `chk_apartment_car_count` CHECK ((`car_count` >= 0)),
  CONSTRAINT `chk_apartment_floor` CHECK ((`floor` >= 0)),
  CONSTRAINT `chk_apartment_motorcycle_count` CHECK ((`motorcycle_count` >= 0)),
  CONSTRAINT `chk_apartment_type` CHECK ((`apartment_type` IN ('STANDARD','STUDIO','DUPLEX','PENTHOUSE')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `users`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `user_id` bigint NOT NULL AUTO_INCREMENT,
  `username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `role` enum('ADMIN','STAFF') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'STAFF',
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `username` (`username`),
  UNIQUE KEY `email` (`email`),
  CONSTRAINT `chk_user_phone` CHECK ((`phone` IS NULL OR `phone` REGEXP '^[0-9+()\-\s]{7,20}$'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `fee_types`
--

CREATE TABLE `fee_types` (
  `fee_type_id` bigint NOT NULL AUTO_INCREMENT,
  `fee_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `fee_category` enum('MANDATORY','VOLUNTARY') COLLATE utf8mb4_unicode_ci NOT NULL,
  `calculation_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `unit_price` decimal(12,2) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`fee_type_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Table structure for table `fee_periods`
--

CREATE TABLE `fee_periods` (
  `fee_period_id` bigint NOT NULL AUTO_INCREMENT,
  `name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `period_month` date NOT NULL,
  `start_date` date NOT NULL,
  `due_date` date DEFAULT NULL,
  `description` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`fee_period_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Table structure for table `residents`
--

CREATE TABLE `residents` (
  `resident_id` bigint NOT NULL AUTO_INCREMENT,
  `full_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `date_of_birth` date NOT NULL,
  `gender` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `national_id` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone_number` varchar(15) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `relationship_to_head` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`resident_id`),
  UNIQUE KEY `national_id` (`national_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Table structure for table `household_members`
--

CREATE TABLE `household_members` (
  `apartment_id` bigint NOT NULL,
  `resident_id` bigint NOT NULL,
  `is_head_of_household` tinyint(1) NOT NULL DEFAULT '0',
  `move_in_date` date NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`apartment_id`,`resident_id`),
  KEY `idx_household_members_apartment_id` (`apartment_id`),
  KEY `idx_household_members_resident_id` (`resident_id`),
  CONSTRAINT `fk_household_members_apartment` FOREIGN KEY (`apartment_id`) REFERENCES `apartments` (`apartment_id`),
  CONSTRAINT `fk_household_members_resident` FOREIGN KEY (`resident_id`) REFERENCES `residents` (`resident_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Table structure for table `resident_statuses`
--

CREATE TABLE `resident_statuses` (
  `declaration_id` bigint NOT NULL AUTO_INCREMENT,
  `resident_id` bigint NOT NULL,
  `declaration_type` enum('TEMPORARY_RESIDENCE','TEMPORARY_ABSENCE') COLLATE utf8mb4_unicode_ci NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date DEFAULT NULL,
  `reason` text COLLATE utf8mb4_unicode_ci,
  `destination_address` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `permanent_address` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`declaration_id`),
  KEY `idx_resident_statuses_resident_id` (`resident_id`),
  CONSTRAINT `fk_resident_statuses_resident` FOREIGN KEY (`resident_id`) REFERENCES `residents` (`resident_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Table structure for table `apartment_fees`
--

CREATE TABLE `apartment_fees` (
  `apartment_fee_id` bigint NOT NULL AUTO_INCREMENT,
  `apartment_id` bigint NOT NULL,
  `fee_id` bigint NOT NULL,
  `fee_period_id` bigint NOT NULL,
  `amount_due` decimal(12,2) NOT NULL,
  `due_date` date DEFAULT NULL,
  `payment_status` enum('UNPAID','PAID') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'UNPAID',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`apartment_fee_id`),
  UNIQUE KEY `uq_apartment_fee_period` (`apartment_id`,`fee_id`,`fee_period_id`),
  KEY `idx_apartment_fees_apartment_id` (`apartment_id`),
  KEY `idx_apartment_fees_fee_id` (`fee_id`),
  KEY `idx_apartment_fees_fee_period_id` (`fee_period_id`),
  CONSTRAINT `fk_apartment_fees_apartment` FOREIGN KEY (`apartment_id`) REFERENCES `apartments` (`apartment_id`),
  CONSTRAINT `fk_apartment_fees_fee` FOREIGN KEY (`fee_id`) REFERENCES `fee_types` (`fee_type_id`),
  CONSTRAINT `fk_apartment_fees_period` FOREIGN KEY (`fee_period_id`) REFERENCES `fee_periods` (`fee_period_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Table structure for table `payments`
--

CREATE TABLE `payments` (
  `payment_id` bigint NOT NULL AUTO_INCREMENT,
  `apartment_id` bigint NOT NULL,
  `total_amount` decimal(12,2) NOT NULL,
  `payment_method` enum('CASH','BANK_TRANSFER') COLLATE utf8mb4_unicode_ci NOT NULL,
  `paid_at` datetime NOT NULL,
  `received_by` bigint NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`payment_id`),
  KEY `idx_payments_apartment_id` (`apartment_id`),
  KEY `idx_payments_received_by` (`received_by`),
  CONSTRAINT `fk_payments_apartment` FOREIGN KEY (`apartment_id`) REFERENCES `apartments` (`apartment_id`),
  CONSTRAINT `fk_payments_received_by` FOREIGN KEY (`received_by`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Table structure for table `payment_details`
--

CREATE TABLE `payment_details` (
  `payment_detail_id` bigint NOT NULL AUTO_INCREMENT,
  `payment_id` bigint NOT NULL,
  `apartment_fee_id` bigint NOT NULL,
  `amount_paid` decimal(12,2) NOT NULL,
  PRIMARY KEY (`payment_detail_id`),
  UNIQUE KEY `uq_payment_detail_apartment_fee` (`apartment_fee_id`),
  KEY `idx_payment_details_payment_id` (`payment_id`),
  KEY `idx_payment_details_apartment_fee_id` (`apartment_fee_id`),
  CONSTRAINT `fk_payment_details_payment` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`payment_id`),
  CONSTRAINT `fk_payment_details_apartment_fee` FOREIGN KEY (`apartment_fee_id`) REFERENCES `apartment_fees` (`apartment_fee_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-06 22:40:33
