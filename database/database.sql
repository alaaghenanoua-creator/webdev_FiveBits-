-- ============================================================================
-- ISHARA DATABASE SCHEMA
-- Target: MariaDB 10.4.32+ (XAMPP) / MySQL 8.0.16+
-- Engine: InnoDB | Character set: utf8mb4
--
-- Based on the agreed ISHARA Revised ER Model:
-- 29 ER-model tables plus 1 supporting course_qualification table; 5 views.
--
-- SAFETY:
--   * Creates/uses the separate database `ishara_final`.
--   * Does NOT drop, alter, or overwrite the existing `ishara` database.
--   * Run only against a NEW/EMPTY `ishara_final` database.
--   * If `ishara_final` already contains tables, stop and inspect it first.
--
-- Application rules:
--   * Keep authorization and ownership checks in PHP as well as in the DB.
--   * Use transactions and row locks for booking/capacity operations.
--   * Do not send notifications twice (PHP or DB should own that workflow).
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `ishara_final`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `ishara_final`;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- 1. IDENTITY (8 TABLES)
-- ============================================================================

CREATE TABLE `role` (
  role_id TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_name VARCHAR(50) NOT NULL,
  PRIMARY KEY (role_id),
  UNIQUE KEY uq_role_name (role_name)
) ENGINE=InnoDB;

CREATE TABLE `user` (
  user_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  legacy_user_id VARCHAR(60) NULL,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(30) NULL,
  password_hash VARCHAR(255) NOT NULL,
  gender ENUM('unspecified','male','female','other') NOT NULL DEFAULT 'unspecified',
  profile_picture MEDIUMTEXT NULL,
  account_status ENUM('pending_verification','active','suspended','deactivated')
    NOT NULL DEFAULT 'pending_verification',
  verification_status ENUM('not_required','pending','approved','rejected')
    NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  UNIQUE KEY uq_user_legacy_id (legacy_user_id),
  UNIQUE KEY uq_user_email (email),
  KEY idx_user_status (account_status),
  KEY idx_user_verification (verification_status)
) ENGINE=InnoDB;

CREATE TABLE user_role (
  user_id INT UNSIGNED NOT NULL,
  role_id TINYINT UNSIGNED NOT NULL,
  granted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, role_id),
  KEY idx_user_role_role (role_id),
  CONSTRAINT fk_user_role_user FOREIGN KEY (user_id)
    REFERENCES `user`(user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_user_role_role FOREIGN KEY (role_id)
    REFERENCES `role`(role_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE user_setting (
  user_id INT UNSIGNED NOT NULL,
  settings JSON NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_user_setting_user FOREIGN KEY (user_id)
    REFERENCES `user`(user_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE admin (
  user_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_admin_user FOREIGN KEY (user_id)
    REFERENCES `user`(user_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE sign_language (
  sign_language_id SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  PRIMARY KEY (sign_language_id),
  UNIQUE KEY uq_sign_language_name (name)
) ENGINE=InnoDB;

CREATE TABLE notification (
  notification_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  legacy_notification_id VARCHAR(60) NULL,
  user_id INT UNSIGNED NOT NULL,
  type ENUM('info','request','course','verification','system') NOT NULL DEFAULT 'info',
  title VARCHAR(200) NOT NULL,
  message TEXT NULL,
  related_type ENUM(
    'interpreter_request','service_request','course','course_enrollment_request',
    'create_course_request','account_verification','course_verification',
    'role_upgrade_request'
  ) NULL,
  related_id BIGINT UNSIGNED NULL,
  link VARCHAR(500) NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (notification_id),
  UNIQUE KEY uq_notification_legacy_id (legacy_notification_id),
  KEY idx_notification_user_read (user_id, is_read, created_at),
  KEY idx_notification_related (related_type, related_id),
  CONSTRAINT fk_notification_user FOREIGN KEY (user_id)
    REFERENCES `user`(user_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE analytics_daily (
  stat_date DATE NOT NULL,
  page_visits INT UNSIGNED NOT NULL DEFAULT 0,
  unique_visitors INT UNSIGNED NOT NULL DEFAULT 0,
  requests INT UNSIGNED NOT NULL DEFAULT 0,
  course_activity INT UNSIGNED NOT NULL DEFAULT 0,
  verification_activity INT UNSIGNED NOT NULL DEFAULT 0,
  accounts JSON NULL,
  by_role JSON NULL,
  by_route JSON NULL,
  PRIMARY KEY (stat_date)
) ENGINE=InnoDB;

-- ============================================================================
-- 2. PROFILES (11 TABLES)
-- ============================================================================

CREATE TABLE customer (
  user_id INT UNSIGNED NOT NULL,
  city VARCHAR(100) NULL,
  country VARCHAR(100) NULL,
  address VARCHAR(255) NULL,
  sign_language_id SMALLINT UNSIGNED NULL,
  other_languages VARCHAR(255) NULL,
  communication VARCHAR(255) NULL,
  reading_writing TEXT NULL,
  accessibility_needs JSON NULL,
  interpreter_needs JSON NULL,
  bio TEXT NULL,
  PRIMARY KEY (user_id),
  KEY idx_customer_sign_language (sign_language_id),
  CONSTRAINT fk_customer_user FOREIGN KEY (user_id)
    REFERENCES `user`(user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_customer_sign_language FOREIGN KEY (sign_language_id)
    REFERENCES sign_language(sign_language_id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE emergency_contact (
  customer_id INT UNSIGNED NOT NULL,
  name VARCHAR(150) NOT NULL,
  relation VARCHAR(80) NULL,
  phone VARCHAR(30) NOT NULL,
  PRIMARY KEY (customer_id),
  CONSTRAINT fk_emergency_customer FOREIGN KEY (customer_id)
    REFERENCES customer(user_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE interpreter (
  user_id INT UNSIGNED NOT NULL,
  id_document_reference VARCHAR(255) NULL,
  city VARCHAR(100) NULL,
  country VARCHAR(100) NULL,
  service_methods SET('remote','on-site') NOT NULL DEFAULT 'remote',
  bio TEXT NULL,
  years_experience TINYINT UNSIGNED NULL,
  hourly_rate DECIMAL(10,2) NULL,
  currency CHAR(3) NOT NULL DEFAULT 'DZD',
  total_sessions INT UNSIGNED NOT NULL DEFAULT 0,
  rating DECIMAL(3,2) NULL,
  verification_status ENUM(
    'not_required','pending','approved','rejected','unverified','verified'
  ) NOT NULL DEFAULT 'pending',
  PRIMARY KEY (user_id),
  KEY idx_interpreter_city (city),
  KEY idx_interpreter_verification (verification_status),
  CONSTRAINT chk_interpreter_rate CHECK (hourly_rate IS NULL OR hourly_rate >= 0),
  CONSTRAINT chk_interpreter_rating CHECK (rating IS NULL OR (rating >= 0 AND rating <= 5)),
  CONSTRAINT fk_interpreter_user FOREIGN KEY (user_id)
    REFERENCES `user`(user_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE teacher (
  user_id INT UNSIGNED NOT NULL,
  id_document_reference VARCHAR(255) NULL,
  qualification_document_reference VARCHAR(255) NULL,
  specialties JSON NULL,
  bio TEXT NULL,
  verification_status ENUM(
    'not_required','pending','approved','rejected','unverified','verified'
  ) NOT NULL DEFAULT 'pending',
  years_experience TINYINT UNSIGNED NULL,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_teacher_user FOREIGN KEY (user_id)
    REFERENCES `user`(user_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE service_provider (
  user_id INT UNSIGNED NOT NULL,
  organization_name VARCHAR(190) NOT NULL,
  operator_name VARCHAR(150) NULL,
  address VARCHAR(255) NULL,
  city VARCHAR(100) NULL,
  country VARCHAR(100) NULL,
  organization_certificate_reference VARCHAR(255) NULL,
  supported_methods SET('remote','on-site') NOT NULL DEFAULT 'remote',
  verification_status ENUM(
    'not_required','pending','approved','rejected','unverified','verified'
  ) NOT NULL DEFAULT 'pending',
  team_size INT UNSIGNED NULL,
  service_type VARCHAR(150) NULL,
  domain VARCHAR(150) NULL,
  website VARCHAR(255) NULL,
  categories JSON NULL,
  services JSON NULL COMMENT 'Legacy/source snapshot; normalized service catalogue is stored in provider_service',
  description TEXT NULL,
  PRIMARY KEY (user_id),
  KEY idx_provider_verification (verification_status),
  KEY idx_provider_city (city),
  CONSTRAINT fk_provider_user FOREIGN KEY (user_id)
    REFERENCES `user`(user_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE provider_service (
  provider_service_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  legacy_service_id VARCHAR(60) NULL,
  provider_id INT UNSIGNED NOT NULL,
  name VARCHAR(180) NOT NULL,
  description TEXT NULL,
  duration_minutes SMALLINT UNSIGNED NULL,
  price DECIMAL(10,2) NULL,
  currency CHAR(3) NOT NULL DEFAULT 'DZD',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (provider_service_id),
  UNIQUE KEY uq_provider_service_legacy (legacy_service_id),
  KEY idx_provider_service_provider (provider_id, is_active),
  CONSTRAINT chk_provider_service_duration
    CHECK (duration_minutes IS NULL OR duration_minutes > 0),
  CONSTRAINT chk_provider_service_price CHECK (price IS NULL OR price >= 0),
  CONSTRAINT fk_provider_service_provider FOREIGN KEY (provider_id)
    REFERENCES service_provider(user_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE provider_service_method (
  provider_service_id INT UNSIGNED NOT NULL,
  service_method ENUM('remote','on-site') NOT NULL,
  PRIMARY KEY (provider_service_id, service_method),
  CONSTRAINT fk_psm_service FOREIGN KEY (provider_service_id)
    REFERENCES provider_service(provider_service_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE availability (
  availability_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  legacy_availability_id VARCHAR(60) NULL,
  owner_id INT UNSIGNED NOT NULL,
  owner_type ENUM('interpreter','teacher','service_provider') NOT NULL,
  service_methods SET('remote','on-site') NOT NULL DEFAULT 'remote',
  slot_duration SMALLINT UNSIGNED NOT NULL DEFAULT 60,
  capacity_per_slot SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  timezone VARCHAR(64) NOT NULL DEFAULT 'Africa/Algiers',
  PRIMARY KEY (availability_id),
  UNIQUE KEY uq_availability_legacy (legacy_availability_id),
  KEY idx_availability_owner (owner_type, owner_id),
  CONSTRAINT chk_availability_slot CHECK (slot_duration > 0),
  CONSTRAINT chk_availability_capacity CHECK (capacity_per_slot > 0)
) ENGINE=InnoDB;

CREATE TABLE availability_day (
  availability_id INT UNSIGNED NOT NULL,
  day_of_week ENUM('mon','tue','wed','thu','fri','sat','sun') NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  start_time TIME NULL,
  end_time TIME NULL,
  PRIMARY KEY (availability_id, day_of_week),
  CONSTRAINT chk_availability_day_time
    CHECK (enabled = FALSE OR start_time IS NULL OR end_time IS NULL OR end_time > start_time),
  CONSTRAINT fk_availability_day FOREIGN KEY (availability_id)
    REFERENCES availability(availability_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE interpreter_language (
  interpreter_id INT UNSIGNED NOT NULL,
  sign_language_id SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (interpreter_id, sign_language_id),
  KEY idx_interpreter_language_language (sign_language_id),
  CONSTRAINT fk_il_interpreter FOREIGN KEY (interpreter_id)
    REFERENCES interpreter(user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_il_language FOREIGN KEY (sign_language_id)
    REFERENCES sign_language(sign_language_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE certificate (
  certificate_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  legacy_certificate_id VARCHAR(60) NULL,
  interpreter_id INT UNSIGNED NULL,
  teacher_id INT UNSIGNED NULL,
  service_provider_id INT UNSIGNED NULL,
  title VARCHAR(200) NOT NULL,
  issuer VARCHAR(200) NULL,
  year SMALLINT UNSIGNED NULL,
  document_reference VARCHAR(255) NULL,
  document_id VARCHAR(128) NULL,
  mime_type VARCHAR(100) NULL,
  file_size BIGINT UNSIGNED NULL,
  PRIMARY KEY (certificate_id),
  UNIQUE KEY uq_certificate_legacy (legacy_certificate_id),
  KEY idx_certificate_interpreter (interpreter_id),
  KEY idx_certificate_teacher (teacher_id),
  KEY idx_certificate_provider (service_provider_id),
  CONSTRAINT fk_certificate_interpreter FOREIGN KEY (interpreter_id)
    REFERENCES interpreter(user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_certificate_teacher FOREIGN KEY (teacher_id)
    REFERENCES teacher(user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_certificate_provider FOREIGN KEY (service_provider_id)
    REFERENCES service_provider(user_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ============================================================================
-- 3. COURSES & REQUESTS (5 TABLES)
-- ============================================================================

-- Supporting table retained for the project's separate course-qualification records.
CREATE TABLE course_qualification (
  qualification_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  legacy_qualification_id VARCHAR(60) NULL,
  user_id INT UNSIGNED NOT NULL,
  document_reference VARCHAR(255) NULL,
  document_id VARCHAR(128) NOT NULL,
  mime_type VARCHAR(100) NULL,
  file_size BIGINT UNSIGNED NULL,
  PRIMARY KEY (qualification_id),
  UNIQUE KEY uq_course_qualification_legacy (legacy_qualification_id),
  KEY idx_course_qualification_user (user_id),
  CONSTRAINT fk_course_qualification_user FOREIGN KEY (user_id)
    REFERENCES `user`(user_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE course (
  course_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  legacy_course_id VARCHAR(60) NULL,
  creator_user_id INT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NULL,
  start_datetime DATETIME NOT NULL,
  duration SMALLINT UNSIGNED NOT NULL COMMENT 'minutes',
  course_type ENUM('free','paid') NOT NULL DEFAULT 'free',
  price DECIMAL(10,2) NULL DEFAULT 0.00,
  currency CHAR(3) NOT NULL DEFAULT 'DZD',
  level VARCHAR(60) NOT NULL DEFAULT 'beginner',
  delivery ENUM('online','in_person','hybrid') NOT NULL DEFAULT 'online',
  seats SMALLINT UNSIGNED NULL COMMENT 'NULL means unlimited seats',
  certificate_included BOOLEAN NOT NULL DEFAULT FALSE,
  materials_included BOOLEAN NOT NULL DEFAULT FALSE,
  learn JSON NULL,
  plan JSON NULL,
  audience JSON NULL,
  venue JSON NULL,
  qualification_document_reference VARCHAR(255) NULL,
  verification_status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (course_id),
  UNIQUE KEY uq_course_legacy (legacy_course_id),
  KEY idx_course_creator (creator_user_id),
  KEY idx_course_start (start_datetime),
  KEY idx_course_verification (verification_status),
  CONSTRAINT chk_course_duration CHECK (duration > 0),
  CONSTRAINT chk_course_price CHECK (
    (course_type = 'free' AND (price IS NULL OR price = 0)) OR
    (course_type = 'paid' AND price IS NOT NULL AND price > 0)
  ),
  CONSTRAINT fk_course_creator FOREIGN KEY (creator_user_id)
    REFERENCES `user`(user_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE create_course_request (
  create_course_request_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  legacy_request_id VARCHAR(60) NULL,
  creator_user_id INT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NULL,
  start_datetime DATETIME NOT NULL,
  duration SMALLINT UNSIGNED NOT NULL,
  course_type ENUM('free','paid') NOT NULL DEFAULT 'free',
  price DECIMAL(10,2) NULL DEFAULT 0.00,
  currency CHAR(3) NOT NULL DEFAULT 'DZD',
  qualification_document_reference VARCHAR(255) NULL,
  submission_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  decision_date DATETIME NULL,
  rejection_reason TEXT NULL,
  reviewed_by INT UNSIGNED NULL,
  PRIMARY KEY (create_course_request_id),
  UNIQUE KEY uq_create_course_legacy (legacy_request_id),
  KEY idx_create_course_status (status, submission_date),
  CONSTRAINT chk_ccr_duration CHECK (duration > 0),
  CONSTRAINT chk_ccr_price CHECK (
    (course_type = 'free' AND (price IS NULL OR price = 0)) OR
    (course_type = 'paid' AND price IS NOT NULL AND price > 0)
  ),
  CONSTRAINT fk_ccr_creator FOREIGN KEY (creator_user_id)
    REFERENCES `user`(user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_ccr_reviewer FOREIGN KEY (reviewed_by)
    REFERENCES admin(user_id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE course_enrollment_request (
  request_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  legacy_request_id VARCHAR(60) NULL,
  course_id INT UNSIGNED NOT NULL,
  customer_id INT UNSIGNED NOT NULL,
  creator_user_id INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status ENUM('pending','accepted','approved','rejected','cancelled','completed')
    NOT NULL DEFAULT 'pending',
  decision_reason TEXT NULL,
  decision_date DATETIME NULL,
  decided_by INT UNSIGNED NULL,
  PRIMARY KEY (request_id),
  UNIQUE KEY uq_enrollment_legacy (legacy_request_id),
  KEY idx_enrollment_course_customer (course_id, customer_id),
  KEY idx_enrollment_customer (customer_id, created_at),
  KEY idx_enrollment_status (course_id, status),
  CONSTRAINT fk_enrollment_course FOREIGN KEY (course_id)
    REFERENCES course(course_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_enrollment_customer FOREIGN KEY (customer_id)
    REFERENCES customer(user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_enrollment_creator FOREIGN KEY (creator_user_id)
    REFERENCES `user`(user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_enrollment_decider FOREIGN KEY (decided_by)
    REFERENCES `user`(user_id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE interpreter_request (
  request_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  legacy_request_id VARCHAR(60) NULL,
  customer_id INT UNSIGNED NOT NULL,
  interpreter_id INT UNSIGNED NOT NULL,
  appointment_datetime DATETIME NOT NULL,
  expected_duration SMALLINT UNSIGNED NOT NULL,
  service_method ENUM('remote','on-site') NOT NULL,
  location VARCHAR(255) NULL,
  location_place_type VARCHAR(80) NULL,
  location_map_link VARCHAR(500) NULL,
  location_details JSON NULL COMMENT 'Preserves structured legacy location details',
  online_platform VARCHAR(120) NULL,
  purpose TEXT NULL,
  gender_preference ENUM('any','male','female','no_preference') NOT NULL DEFAULT 'any',
  preferences JSON NULL COMMENT 'Preserves additional structured legacy preferences',
  additional_info TEXT NULL,
  decision_metadata JSON NULL COMMENT 'Legacy decision object; normalized decision columns remain authoritative',
  status ENUM('pending','accepted','approved','rejected','cancelled','completed')
    NOT NULL DEFAULT 'pending',
  decision_date DATETIME NULL,
  decision_reason TEXT NULL,
  decided_by INT UNSIGNED NULL,
  cancelled_at DATETIME NULL,
  completed_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (request_id),
  UNIQUE KEY uq_interpreter_request_legacy (legacy_request_id),
  KEY idx_ireq_customer (customer_id, created_at),
  KEY idx_ireq_interpreter_time (interpreter_id, appointment_datetime),
  KEY idx_ireq_status (status),
  CONSTRAINT chk_ireq_duration CHECK (expected_duration > 0),
  CONSTRAINT fk_ireq_customer FOREIGN KEY (customer_id)
    REFERENCES customer(user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_ireq_interpreter FOREIGN KEY (interpreter_id)
    REFERENCES interpreter(user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_ireq_decider FOREIGN KEY (decided_by)
    REFERENCES `user`(user_id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE service_request (
  request_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  legacy_request_id VARCHAR(60) NULL,
  customer_id INT UNSIGNED NOT NULL,
  provider_id INT UNSIGNED NOT NULL,
  provider_service_id INT UNSIGNED NULL,
  requested_datetime DATETIME NOT NULL,
  expected_duration SMALLINT UNSIGNED NULL,
  service_method ENUM('remote','on-site') NOT NULL,
  purpose TEXT NULL,
  additional_info TEXT NULL,
  decision_metadata JSON NULL COMMENT 'Legacy decision object; normalized decision columns remain authoritative',
  status ENUM('pending','accepted','approved','rejected','cancelled','completed')
    NOT NULL DEFAULT 'pending',
  decision_date DATETIME NULL,
  decision_reason TEXT NULL,
  decided_by INT UNSIGNED NULL,
  cancelled_at DATETIME NULL,
  completed_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (request_id),
  UNIQUE KEY uq_service_request_legacy (legacy_request_id),
  KEY idx_sreq_customer (customer_id, created_at),
  KEY idx_sreq_provider_time (provider_id, requested_datetime),
  KEY idx_sreq_provider_service (provider_service_id),
  KEY idx_sreq_status (status),
  CONSTRAINT chk_sreq_duration
    CHECK (expected_duration IS NULL OR expected_duration > 0),
  CONSTRAINT fk_sreq_customer FOREIGN KEY (customer_id)
    REFERENCES customer(user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_sreq_provider FOREIGN KEY (provider_id)
    REFERENCES service_provider(user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_sreq_provider_service FOREIGN KEY (provider_service_id)
    REFERENCES provider_service(provider_service_id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_sreq_decider FOREIGN KEY (decided_by)
    REFERENCES `user`(user_id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ============================================================================
-- 4. VERIFICATION (5 TABLES)
-- ============================================================================

CREATE TABLE account_verification (
  verification_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  legacy_verification_id VARCHAR(60) NULL,
  user_id INT UNSIGNED NOT NULL,
  submission_type ENUM('interpreter','teacher','service_provider','customer') NOT NULL,
  submission_date DATE NOT NULL DEFAULT (CURRENT_DATE),
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  admin_decision ENUM('pending','approved','rejected') NULL,
  decision_date DATETIME NULL,
  rejection_reason TEXT NULL,
  reviewed_by INT UNSIGNED NULL,
  PRIMARY KEY (verification_id),
  UNIQUE KEY uq_account_verification_legacy (legacy_verification_id),
  KEY idx_av_status (status, submission_date),
  KEY idx_av_user (user_id),
  CONSTRAINT fk_av_user FOREIGN KEY (user_id)
    REFERENCES `user`(user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_av_reviewer FOREIGN KEY (reviewed_by)
    REFERENCES admin(user_id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE course_verification (
  verification_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  legacy_verification_id VARCHAR(60) NULL,
  course_id INT UNSIGNED NOT NULL,
  submission_date DATE NOT NULL DEFAULT (CURRENT_DATE),
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  admin_decision ENUM('pending','approved','rejected') NULL,
  decision_date DATETIME NULL,
  rejection_reason TEXT NULL,
  reviewed_by INT UNSIGNED NULL,
  PRIMARY KEY (verification_id),
  UNIQUE KEY uq_course_verification_legacy (legacy_verification_id),
  UNIQUE KEY uq_course_verification_course (course_id),
  KEY idx_cv_status (status, submission_date),
  CONSTRAINT fk_cv_course FOREIGN KEY (course_id)
    REFERENCES course(course_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_cv_reviewer FOREIGN KEY (reviewed_by)
    REFERENCES admin(user_id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE role_upgrade_request (
  request_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  legacy_request_id VARCHAR(60) NULL,
  user_id INT UNSIGNED NOT NULL,
  requested_role_id TINYINT UNSIGNED NOT NULL,
  specialty VARCHAR(150) NULL,
  submission_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  admin_decision ENUM('pending','approved','rejected') NULL,
  decision_date DATETIME NULL,
  rejection_reason TEXT NULL,
  reviewed_by INT UNSIGNED NULL,
  PRIMARY KEY (request_id),
  UNIQUE KEY uq_role_upgrade_legacy (legacy_request_id),
  KEY idx_rur_status (status, submission_date),
  KEY idx_rur_user (user_id),
  CONSTRAINT fk_rur_user FOREIGN KEY (user_id)
    REFERENCES `user`(user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_rur_role FOREIGN KEY (requested_role_id)
    REFERENCES `role`(role_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_rur_reviewer FOREIGN KEY (reviewed_by)
    REFERENCES admin(user_id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE submitted_document (
  document_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  account_verification_id INT UNSIGNED NULL,
  role_upgrade_id INT UNSIGNED NULL,
  doc_type ENUM(
    'identity','id_document','qualification','organization',
    'organization_certificate','certificate','other'
  ) NOT NULL DEFAULT 'other',
  name VARCHAR(200) NOT NULL,
  reference VARCHAR(500) NOT NULL,
  stored_document_id VARCHAR(128) NULL,
  mime_type VARCHAR(100) NULL,
  file_size BIGINT UNSIGNED NULL,
  uploaded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (document_id),
  KEY idx_sd_account (account_verification_id),
  KEY idx_sd_role_upgrade (role_upgrade_id),
  CONSTRAINT chk_document_one_parent
    CHECK ((account_verification_id IS NOT NULL) + (role_upgrade_id IS NOT NULL) = 1),
  CONSTRAINT fk_sd_account FOREIGN KEY (account_verification_id)
    REFERENCES account_verification(verification_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_sd_rur FOREIGN KEY (role_upgrade_id)
    REFERENCES role_upgrade_request(request_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE verification_history (
  history_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  verification_type ENUM('account','course','role_upgrade') NOT NULL,
  account_verification_id INT UNSIGNED NULL,
  course_verification_id INT UNSIGNED NULL,
  role_upgrade_id INT UNSIGNED NULL,
  target_user_id INT UNSIGNED NULL,
  admin_id INT UNSIGNED NOT NULL,
  decision ENUM('approved','rejected') NOT NULL,
  rejection_reason TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (history_id),
  KEY idx_vh_account (account_verification_id),
  KEY idx_vh_course (course_verification_id),
  KEY idx_vh_role_upgrade (role_upgrade_id),
  KEY idx_vh_target_user (target_user_id, created_at),
  CONSTRAINT chk_history_one_parent CHECK (
    (account_verification_id IS NOT NULL) +
    (course_verification_id IS NOT NULL) +
    (role_upgrade_id IS NOT NULL) = 1
  ),
  CONSTRAINT fk_vh_account FOREIGN KEY (account_verification_id)
    REFERENCES account_verification(verification_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_vh_course FOREIGN KEY (course_verification_id)
    REFERENCES course_verification(verification_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_vh_rur FOREIGN KEY (role_upgrade_id)
    REFERENCES role_upgrade_request(request_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_vh_target FOREIGN KEY (target_user_id)
    REFERENCES `user`(user_id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_vh_admin FOREIGN KEY (admin_id)
    REFERENCES admin(user_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ============================================================================
-- 5. TRIGGERS
-- ============================================================================
-- These triggers validate polymorphic ownership and course pricing.
-- Booking capacity, request authorization, verification workflow and
-- notification creation remain transactional application responsibilities.

DELIMITER $$

CREATE TRIGGER trg_certificate_bi
BEFORE INSERT ON certificate
FOR EACH ROW
BEGIN
  IF ((NEW.interpreter_id IS NOT NULL) +
      (NEW.teacher_id IS NOT NULL) +
      (NEW.service_provider_id IS NOT NULL)) <> 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Certificate must belong to exactly one professional profile';
  END IF;
END$$

CREATE TRIGGER trg_certificate_bu
BEFORE UPDATE ON certificate
FOR EACH ROW
BEGIN
  IF ((NEW.interpreter_id IS NOT NULL) +
      (NEW.teacher_id IS NOT NULL) +
      (NEW.service_provider_id IS NOT NULL)) <> 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Certificate must belong to exactly one professional profile';
  END IF;
END$$

CREATE TRIGGER trg_availability_bi
BEFORE INSERT ON availability
FOR EACH ROW
BEGIN
  DECLARE owner_exists INT DEFAULT 0;
  IF NEW.owner_type = 'interpreter' THEN
    SELECT COUNT(*) INTO owner_exists
      FROM interpreter WHERE user_id = NEW.owner_id;
  ELSEIF NEW.owner_type = 'teacher' THEN
    SELECT COUNT(*) INTO owner_exists
      FROM teacher WHERE user_id = NEW.owner_id;
  ELSEIF NEW.owner_type = 'service_provider' THEN
    SELECT COUNT(*) INTO owner_exists
      FROM service_provider WHERE user_id = NEW.owner_id;
  END IF;
  IF owner_exists = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Availability owner does not exist in the selected profile table';
  END IF;
END$$

CREATE TRIGGER trg_availability_bu
BEFORE UPDATE ON availability
FOR EACH ROW
BEGIN
  DECLARE owner_exists INT DEFAULT 0;
  IF NEW.owner_type = 'interpreter' THEN
    SELECT COUNT(*) INTO owner_exists
      FROM interpreter WHERE user_id = NEW.owner_id;
  ELSEIF NEW.owner_type = 'teacher' THEN
    SELECT COUNT(*) INTO owner_exists
      FROM teacher WHERE user_id = NEW.owner_id;
  ELSEIF NEW.owner_type = 'service_provider' THEN
    SELECT COUNT(*) INTO owner_exists
      FROM service_provider WHERE user_id = NEW.owner_id;
  END IF;
  IF owner_exists = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Availability owner does not exist in the selected profile table';
  END IF;
END$$

CREATE TRIGGER trg_user_bd
BEFORE DELETE ON `user`
FOR EACH ROW
BEGIN
  DELETE FROM availability WHERE owner_id = OLD.user_id;
END$$

CREATE TRIGGER trg_interpreter_ad
AFTER DELETE ON interpreter
FOR EACH ROW
BEGIN
  DELETE FROM availability
   WHERE owner_type = 'interpreter' AND owner_id = OLD.user_id;
END$$

CREATE TRIGGER trg_teacher_ad
AFTER DELETE ON teacher
FOR EACH ROW
BEGIN
  DELETE FROM availability
   WHERE owner_type = 'teacher' AND owner_id = OLD.user_id;
END$$

CREATE TRIGGER trg_provider_ad
AFTER DELETE ON service_provider
FOR EACH ROW
BEGIN
  DELETE FROM availability
   WHERE owner_type = 'service_provider' AND owner_id = OLD.user_id;
END$$

CREATE TRIGGER trg_course_bi
BEFORE INSERT ON course
FOR EACH ROW
BEGIN
  IF NEW.course_type = 'free' THEN
    SET NEW.price = 0;
  ELSEIF NEW.course_type = 'paid' AND (NEW.price IS NULL OR NEW.price <= 0) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Paid course requires a price greater than zero';
  END IF;
END$$

CREATE TRIGGER trg_course_bu
BEFORE UPDATE ON course
FOR EACH ROW
BEGIN
  IF NEW.course_type = 'free' THEN
    SET NEW.price = 0;
  ELSEIF NEW.course_type = 'paid' AND (NEW.price IS NULL OR NEW.price <= 0) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Paid course requires a price greater than zero';
  END IF;
END$$

CREATE TRIGGER trg_create_course_request_bi
BEFORE INSERT ON create_course_request
FOR EACH ROW
BEGIN
  IF NEW.course_type = 'free' THEN
    SET NEW.price = 0;
  ELSEIF NEW.course_type = 'paid' AND (NEW.price IS NULL OR NEW.price <= 0) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Paid course request requires a price greater than zero';
  END IF;
END$$

CREATE TRIGGER trg_create_course_request_bu
BEFORE UPDATE ON create_course_request
FOR EACH ROW
BEGIN
  IF NEW.course_type = 'free' THEN
    SET NEW.price = 0;
  ELSEIF NEW.course_type = 'paid' AND (NEW.price IS NULL OR NEW.price <= 0) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Paid course request requires a price greater than zero';
  END IF;
END$$

CREATE TRIGGER trg_service_request_bi
BEFORE INSERT ON service_request
FOR EACH ROW
BEGIN
  DECLARE service_owner INT UNSIGNED DEFAULT NULL;
  IF NEW.provider_service_id IS NOT NULL THEN
    SELECT provider_id INTO service_owner
      FROM provider_service
     WHERE provider_service_id = NEW.provider_service_id;
    IF service_owner IS NULL OR service_owner <> NEW.provider_id THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Selected provider service does not belong to this provider';
    END IF;
  END IF;
END$$

CREATE TRIGGER trg_service_request_bu
BEFORE UPDATE ON service_request
FOR EACH ROW
BEGIN
  DECLARE service_owner INT UNSIGNED DEFAULT NULL;
  IF NEW.provider_service_id IS NOT NULL THEN
    SELECT provider_id INTO service_owner
      FROM provider_service
     WHERE provider_service_id = NEW.provider_service_id;
    IF service_owner IS NULL OR service_owner <> NEW.provider_id THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Selected provider service does not belong to this provider';
    END IF;
  END IF;
END$$

CREATE TRIGGER trg_history_bi
BEFORE INSERT ON verification_history
FOR EACH ROW
BEGIN
  IF ((NEW.account_verification_id IS NOT NULL) +
      (NEW.course_verification_id IS NOT NULL) +
      (NEW.role_upgrade_id IS NOT NULL)) <> 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Verification history must reference exactly one verification record';
  END IF;

  IF (NEW.verification_type = 'account' AND NEW.account_verification_id IS NULL)
     OR (NEW.verification_type = 'course' AND NEW.course_verification_id IS NULL)
     OR (NEW.verification_type = 'role_upgrade' AND NEW.role_upgrade_id IS NULL) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Verification history type does not match its parent record';
  END IF;
END$$

CREATE TRIGGER trg_history_bu
BEFORE UPDATE ON verification_history
FOR EACH ROW
BEGIN
  IF ((NEW.account_verification_id IS NOT NULL) +
      (NEW.course_verification_id IS NOT NULL) +
      (NEW.role_upgrade_id IS NOT NULL)) <> 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Verification history must reference exactly one verification record';
  END IF;

  IF (NEW.verification_type = 'account' AND NEW.account_verification_id IS NULL)
     OR (NEW.verification_type = 'course' AND NEW.course_verification_id IS NULL)
     OR (NEW.verification_type = 'role_upgrade' AND NEW.role_upgrade_id IS NULL) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Verification history type does not match its parent record';
  END IF;
END$$

DELIMITER ;

-- ============================================================================
-- 6. VIEWS
-- ============================================================================

CREATE VIEW v_user_roles AS
SELECT
  u.user_id,
  u.legacy_user_id,
  u.full_name,
  u.email,
  r.role_name,
  ur.granted_at
FROM `user` AS u
JOIN user_role AS ur ON ur.user_id = u.user_id
JOIN `role` AS r ON r.role_id = ur.role_id;

CREATE VIEW v_verified_interpreters AS
SELECT
  i.user_id,
  u.full_name,
  i.city,
  i.country,
  i.service_methods,
  i.years_experience,
  i.hourly_rate,
  i.currency,
  i.rating,
  GROUP_CONCAT(sl.name ORDER BY sl.name SEPARATOR ', ') AS sign_languages
FROM interpreter AS i
JOIN `user` AS u ON u.user_id = i.user_id
LEFT JOIN interpreter_language AS il ON il.interpreter_id = i.user_id
LEFT JOIN sign_language AS sl ON sl.sign_language_id = il.sign_language_id
WHERE i.verification_status IN ('approved','verified')
  AND u.account_status = 'active'
GROUP BY
  i.user_id, u.full_name, i.city, i.country, i.service_methods,
  i.years_experience, i.hourly_rate, i.currency, i.rating;

CREATE VIEW v_course_seats AS
SELECT
  c.course_id,
  c.title,
  c.seats,
  SUM(CASE WHEN e.status IN ('accepted','approved') THEN 1 ELSE 0 END)
    AS approved_enrollments,
  CASE
    WHEN c.seats IS NULL THEN NULL
    ELSE c.seats - SUM(CASE WHEN e.status IN ('accepted','approved') THEN 1 ELSE 0 END)
  END AS seats_left
FROM course AS c
LEFT JOIN course_enrollment_request AS e ON e.course_id = c.course_id
GROUP BY c.course_id, c.title, c.seats;

CREATE VIEW v_admin_pending_queue AS
SELECT
  'account_verification' AS item_type,
  av.verification_id AS item_id,
  av.user_id AS subject_id,
  CAST(av.submission_date AS DATETIME) AS submitted
FROM account_verification AS av
WHERE av.status = 'pending'

UNION ALL

SELECT
  'course_verification',
  cv.verification_id,
  c.creator_user_id,
  CAST(cv.submission_date AS DATETIME)
FROM course_verification AS cv
JOIN course AS c ON c.course_id = cv.course_id
WHERE cv.status = 'pending'

UNION ALL

SELECT
  'role_upgrade_request',
  rur.request_id,
  rur.user_id,
  rur.submission_date
FROM role_upgrade_request AS rur
WHERE rur.status = 'pending'

UNION ALL

SELECT
  'create_course_request',
  ccr.create_course_request_id,
  ccr.creator_user_id,
  ccr.submission_date
FROM create_course_request AS ccr
WHERE ccr.status = 'pending';

CREATE VIEW v_unread_notifications AS
SELECT user_id, COUNT(*) AS unread_count
FROM notification
WHERE is_read = FALSE
GROUP BY user_id;

-- ============================================================================
-- 7. LOOKUP DATA
-- ============================================================================
-- The two Algerian sign-language labels are retained as distinct lookup names
-- because the source project may use either spelling. Normalize them later
-- only after confirming that they represent the same catalog entry.

INSERT INTO `role` (role_name) VALUES
  ('customer'), ('interpreter'), ('teacher'), ('service_provider'), ('admin');

INSERT INTO sign_language (name) VALUES
  ('Algerian Sign Language'),
  ('Algerian Sign Language (LSA)'),
  ('American Sign Language (ASL)'),
  ('British Sign Language (BSL)'),
  ('French Sign Language (LSF)'),
  ('Arabic Sign Language'),
  ('International Sign');

-- ============================================================================
-- 8. POST-CREATION CHECKS (run manually after import)
-- ============================================================================
-- SHOW TABLES;
-- SELECT COUNT(*) AS table_count
--   FROM information_schema.tables
--  WHERE table_schema = 'ishara_final' AND table_type = 'BASE TABLE';
-- SELECT COUNT(*) AS view_count
--   FROM information_schema.views
--  WHERE table_schema = 'ishara_final';
-- SELECT trigger_name
--   FROM information_schema.triggers
--  WHERE trigger_schema = 'ishara_final'
--  ORDER BY trigger_name;
