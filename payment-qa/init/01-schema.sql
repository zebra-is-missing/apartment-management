USE apartment_payment_qa;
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
-- Table structure for table `apartment_fees`
--

DROP TABLE IF EXISTS `apartment_fees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `apartment_fees` (
  `apartment_fee_id` bigint NOT NULL AUTO_INCREMENT,
  `apartment_id` bigint NOT NULL,
  `fee_id` bigint NOT NULL,
  `fee_period` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `contribution_no` int NOT NULL DEFAULT 0,
  `amount_due` decimal(12,2) DEFAULT NULL,
  `due_date` date NOT NULL,
  `payment_status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'UNPAID',
  `description` text DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `area_snapshot` decimal(8,2) DEFAULT NULL,
  `motorbike_snapshot` int DEFAULT NULL,
  `car_snapshot` int DEFAULT NULL,
  PRIMARY KEY (`apartment_fee_id`),
  UNIQUE KEY `uq_apartment_fee_period_contribution` (`apartment_id`,`fee_id`,`fee_period`,`contribution_no`),
  KEY `idx_apartment_fees_apartment` (`apartment_id`),
  KEY `idx_apartment_fees_fee` (`fee_id`),
  CONSTRAINT `fk_apartment_fees_apartment` FOREIGN KEY (`apartment_id`) REFERENCES `apartments` (`apartment_id`),
  CONSTRAINT `fk_apartment_fees_fee` FOREIGN KEY (`fee_id`) REFERENCES `fees` (`fee_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `apartment_fees`
--

LOCK TABLES `apartment_fees` WRITE;
/*!40000 ALTER TABLE `apartment_fees` DISABLE KEYS */;
/*!40000 ALTER TABLE `apartment_fees` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `apartment_residents`
--

DROP TABLE IF EXISTS `apartment_residents`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `apartment_residents` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `apartment_id` bigint NOT NULL,
  `resident_id` bigint NOT NULL,
  `is_head_of_household` tinyint(1) DEFAULT '0',
  `relationship_to_head` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `move_in_date` date NOT NULL,
  `move_out_date` date DEFAULT NULL,
  `household_split` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_apartment_residents_apartment` (`apartment_id`),
  KEY `idx_apartment_residents_resident` (`resident_id`),
  CONSTRAINT `fk_apartment_residents_apartment` FOREIGN KEY (`apartment_id`) REFERENCES `apartments` (`apartment_id`),
  CONSTRAINT `fk_apartment_residents_resident` FOREIGN KEY (`resident_id`) REFERENCES `residents` (`resident_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `apartment_residents`
--

LOCK TABLES `apartment_residents` WRITE;
/*!40000 ALTER TABLE `apartment_residents` DISABLE KEYS */;
/*!40000 ALTER TABLE `apartment_residents` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `apartments`
--

DROP TABLE IF EXISTS `apartments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `apartments` (
  `apartment_id` bigint NOT NULL AUTO_INCREMENT,
  `apartment_number` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `floor` int NOT NULL,
  `area` decimal(8,2) NOT NULL,
  `apartment_type` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `motorbike_count` int NOT NULL DEFAULT 0,
  `car_count` int NOT NULL DEFAULT 0,
  PRIMARY KEY (`apartment_id`),
  CONSTRAINT `chk_apartment_vehicle_counts` CHECK (motorbike_count >= 0 AND car_count >= 0),
  UNIQUE KEY `uk_apartment_number` (`apartment_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `apartment_vehicles`;
CREATE TABLE `apartment_vehicles` (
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

DROP TABLE IF EXISTS `fee_correction_audit`;
CREATE TABLE `fee_correction_audit` (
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

--
-- Dumping data for table `apartments`
--

LOCK TABLES `apartments` WRITE;
/*!40000 ALTER TABLE `apartments` DISABLE KEYS */;
/*!40000 ALTER TABLE `apartments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `declarations`
--

DROP TABLE IF EXISTS `declarations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `declarations` (
  `declaration_id` bigint NOT NULL AUTO_INCREMENT,
  `resident_id` bigint NOT NULL,
  `declaration_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date DEFAULT NULL,
  `reason` text COLLATE utf8mb4_unicode_ci,
  `destination_address` text COLLATE utf8mb4_unicode_ci,
  `permanent_address` text COLLATE utf8mb4_unicode_ci,
  PRIMARY KEY (`declaration_id`),
  KEY `idx_declarations_resident` (`resident_id`),
  CONSTRAINT `fk_declarations_resident` FOREIGN KEY (`resident_id`) REFERENCES `residents` (`resident_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `declarations`
--

LOCK TABLES `declarations` WRITE;
/*!40000 ALTER TABLE `declarations` DISABLE KEYS */;
/*!40000 ALTER TABLE `declarations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `fees`
--

DROP TABLE IF EXISTS `fees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `fees` (
  `fee_id` bigint NOT NULL AUTO_INCREMENT,
  `fee_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `fee_category` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `calculation_type` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `unit_price` decimal(12,2) NOT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `description` text COLLATE utf8mb4_unicode_ci,
  `fee_code` varchar(30) DEFAULT NULL,
  `fee_period` varchar(20) DEFAULT NULL,
  `open_from` date DEFAULT NULL,
  `open_until` date DEFAULT NULL,
  PRIMARY KEY (`fee_id`),
  UNIQUE KEY `uq_fee_code_period` (`fee_code`, `fee_period`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `fees`
--

LOCK TABLES `fees` WRITE;
/*!40000 ALTER TABLE `fees` DISABLE KEYS */;
/*!40000 ALTER TABLE `fees` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payment_details`
--

DROP TABLE IF EXISTS `payment_details`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_details` (
  `payment_detail_id` bigint NOT NULL AUTO_INCREMENT,
  `payment_id` bigint NOT NULL,
  `apartment_fee_id` bigint NOT NULL,
  `amount_paid` decimal(12,2) NOT NULL,
  PRIMARY KEY (`payment_detail_id`),
  KEY `idx_payment_details_payment` (`payment_id`),
  UNIQUE KEY `uq_payment_details_apartment_fee` (`apartment_fee_id`),
  CONSTRAINT `fk_payment_details_apartment_fee` FOREIGN KEY (`apartment_fee_id`) REFERENCES `apartment_fees` (`apartment_fee_id`),
  CONSTRAINT `fk_payment_details_payment` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`payment_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment_details`
--

LOCK TABLES `payment_details` WRITE;
/*!40000 ALTER TABLE `payment_details` DISABLE KEYS */;
/*!40000 ALTER TABLE `payment_details` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payments`
--

DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payments` (
  `payment_id` bigint NOT NULL AUTO_INCREMENT,
  `apartment_id` bigint NOT NULL,
  `total_amount` decimal(12,2) NOT NULL,
  `payment_method` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `paid_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `received_by` bigint DEFAULT NULL,
  PRIMARY KEY (`payment_id`),
  KEY `idx_payments_apartment` (`apartment_id`),
  KEY `idx_payments_received_by` (`received_by`),
  CONSTRAINT `fk_payments_apartment` FOREIGN KEY (`apartment_id`) REFERENCES `apartments` (`apartment_id`),
  CONSTRAINT `fk_payments_received_by` FOREIGN KEY (`received_by`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payments`
--

LOCK TABLES `payments` WRITE;
/*!40000 ALTER TABLE `payments` DISABLE KEYS */;
/*!40000 ALTER TABLE `payments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `residents`
--

DROP TABLE IF EXISTS `residents`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `residents` (
  `resident_id` bigint NOT NULL AUTO_INCREMENT,
  `full_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `date_of_birth` date DEFAULT NULL,
  `date_of_death` date DEFAULT NULL,
  `gender` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `national_id` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone_number` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`resident_id`),
  UNIQUE KEY `uq_residents_national_id` (`national_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `residents`
--

LOCK TABLES `residents` WRITE;
/*!40000 ALTER TABLE `residents` DISABLE KEYS */;
/*!40000 ALTER TABLE `residents` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `user_id` bigint NOT NULL AUTO_INCREMENT,
  `username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `role` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uq_users_username` (`username`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-10 19:42:45
