-- ========================================================
-- SevaGap Database Schema (Non-Destructive & Neutral Defaults)
-- Database: sevagap_db
--
-- SAFETY GUARANTEES:
-- 1. Never drops existing tables or truncates user data.
-- 2. All columns use neutral nullable/zero/'UNKNOWN' defaults so legacy
--    records are never falsely populated with Nandurbar-specific values.
-- 3. All foreign keys use ON DELETE RESTRICT to prevent silent cascade
--    deletion of custom or unrelated child records.
-- ========================================================

CREATE DATABASE IF NOT EXISTS sevagap_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE sevagap_db;

-- 1. Districts Master Table
CREATE TABLE IF NOT EXISTS districts (
  district_id VARCHAR(50) PRIMARY KEY,
  district_name VARCHAR(100) NOT NULL,
  district_code VARCHAR(20) UNIQUE,
  lgd_code INT NULL DEFAULT NULL,
  division VARCHAR(50) NOT NULL DEFAULT 'Unknown',
  region_type VARCHAR(100) NULL DEFAULT NULL,
  population VARCHAR(50) NULL DEFAULT NULL,
  taluka_count INT NULL DEFAULT NULL,
  village_count INT NULL DEFAULT NULL,
  data_status VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_division (division)
) ENGINE=InnoDB;

-- 2. Talukas Master & Integrated Feature Table
CREATE TABLE IF NOT EXISTS talukas (
  taluka_id VARCHAR(50) PRIMARY KEY,
  district_id VARCHAR(50) NOT NULL,
  taluka_name VARCHAR(100) NOT NULL UNIQUE,
  subdistrict_code INT NULL DEFAULT NULL,
  total_villages INT NOT NULL DEFAULT 0,
  villages_with_matched_school INT NOT NULL DEFAULT 0,
  villages_without_matched_school INT NOT NULL DEFAULT 0,
  village_matched_schools INT NOT NULL DEFAULT 0,
  total_schools INT NOT NULL DEFAULT 0,
  electricity_available INT NOT NULL DEFAULT 0,
  electricity_not_available INT NOT NULL DEFAULT 0,
  electricity_not_functional INT NOT NULL DEFAULT 0,
  electricity_gap_count INT NOT NULL DEFAULT 0,
  electricity_gap_pct DECIMAL(6,2) NOT NULL DEFAULT 0,
  road_gap_count INT NOT NULL DEFAULT 0,
  road_gap_pct DECIMAL(6,2) NOT NULL DEFAULT 0,
  ramps_gap_count INT NOT NULL DEFAULT 0,
  ramps_gap_pct DECIMAL(6,2) NOT NULL DEFAULT 0,
  library_gap_count INT NOT NULL DEFAULT 0,
  library_gap_pct DECIMAL(6,2) NOT NULL DEFAULT 0,
  playground_gap_count INT NOT NULL DEFAULT 0,
  playground_gap_pct DECIMAL(6,2) NOT NULL DEFAULT 0,
  internet_gap_count INT NOT NULL DEFAULT 0,
  internet_gap_pct DECIMAL(6,2) NOT NULL DEFAULT 0,
  packaged_water_gap_count INT NOT NULL DEFAULT 0,
  packaged_water_gap_pct DECIMAL(6,2) NOT NULL DEFAULT 0,
  unmatched_village_pct DECIMAL(8,4) NOT NULL DEFAULT 0,
  unmatched_village_pct_minmax DECIMAL(6,4) NOT NULL DEFAULT 0,
  electricity_gap_pct_minmax DECIMAL(6,4) NOT NULL DEFAULT 0,
  internet_gap_pct_minmax DECIMAL(6,4) NOT NULL DEFAULT 0,
  road_gap_pct_minmax DECIMAL(6,4) NOT NULL DEFAULT 0,
  mean_measured_gap_index_0_to_1 DECIMAL(6,4) NOT NULL DEFAULT 0,
  relative_rank_1_highest_gap INT NULL DEFAULT NULL,
  intervention_priority_tier VARCHAR(50) NULL DEFAULT NULL,
  total_households_phase_1 INT NOT NULL DEFAULT 0,
  total_coverage_phase_1 INT NOT NULL DEFAULT 0,
  phase_1_coverage_pct DECIMAL(5,2) NOT NULL DEFAULT 0,
  phase_1_uncovered_households INT NOT NULL DEFAULT 0,
  total_households_phase_2 INT NOT NULL DEFAULT 0,
  ihhl_reported_phase_2 INT NOT NULL DEFAULT 0,
  self_funded_ihhl INT NOT NULL DEFAULT 0,
  total_households_incl_self_funded INT NOT NULL DEFAULT 0,
  coverage_incl_self_funded INT NOT NULL DEFAULT 0,
  combined_total_difference INT NOT NULL DEFAULT 0,
  phase_2_coverage_pct DECIMAL(5,2) NOT NULL DEFAULT 0,
  data_source VARCHAR(150) NULL DEFAULT NULL,
  data_status VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_taluka_district FOREIGN KEY (district_id)
    REFERENCES districts(district_id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  INDEX idx_taluka_rank (relative_rank_1_highest_gap)
) ENGINE=InnoDB;

-- 3. Villages Master & Education Matching Table
CREATE TABLE IF NOT EXISTS villages (
  village_code INT PRIMARY KEY,
  district_id VARCHAR(50) NOT NULL,
  taluka_id VARCHAR(50) NOT NULL,
  subdistrict_code INT NULL DEFAULT NULL,
  taluka_name VARCHAR(100) NOT NULL,
  village_name_english VARCHAR(150) NOT NULL,
  village_name_local VARCHAR(150) NULL DEFAULT NULL,
  matched_school_count INT NOT NULL DEFAULT 0,
  rural_urban_modes VARCHAR(50) NULL DEFAULT NULL,
  has_matched_school_record BOOLEAN NOT NULL DEFAULT FALSE,
  data_status VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_village_district FOREIGN KEY (district_id)
    REFERENCES districts(district_id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_village_taluka FOREIGN KEY (taluka_id)
    REFERENCES talukas(taluka_id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  INDEX idx_village_taluka (taluka_id),
  INDEX idx_village_name (village_name_english)
) ENGINE=InnoDB;

-- 4. District Education Summary Table
CREATE TABLE IF NOT EXISTS education_data (
  education_id INT AUTO_INCREMENT PRIMARY KEY,
  district_id VARCHAR(50) NOT NULL,
  academic_year VARCHAR(20) NULL DEFAULT NULL,
  total_schools INT NOT NULL DEFAULT 0,
  rural_matched_schools INT NOT NULL DEFAULT 0,
  urban_unmatched_schools INT NOT NULL DEFAULT 0,
  total_villages INT NOT NULL DEFAULT 0,
  villages_with_matched_school INT NOT NULL DEFAULT 0,
  villages_without_matched_school INT NOT NULL DEFAULT 0,
  school_electrification_rate DECIMAL(5,2) NOT NULL DEFAULT 0,
  internet_availability_rate DECIMAL(5,2) NOT NULL DEFAULT 0,
  all_weather_road_rate DECIMAL(5,2) NOT NULL DEFAULT 0,
  data_source VARCHAR(150) NULL DEFAULT NULL,
  data_status VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_edu_district FOREIGN KEY (district_id)
    REFERENCES districts(district_id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  INDEX idx_edu_status (data_status),
  INDEX idx_edu_district (district_id)
) ENGINE=InnoDB;

-- 5. District Healthcare Summary Table
CREATE TABLE IF NOT EXISTS healthcare_data (
  healthcare_id INT AUTO_INCREMENT PRIMARY KEY,
  district_id VARCHAR(50) NOT NULL,
  reporting_year VARCHAR(30) NULL DEFAULT NULL,
  total_records INT NOT NULL DEFAULT 0,
  mapped_coordinates_count INT NOT NULL DEFAULT 0,
  missing_coordinates_count INT NOT NULL DEFAULT 0,
  taluka_assigned_records INT NOT NULL DEFAULT 0,
  coordinate_availability_pct DECIMAL(5,2) NOT NULL DEFAULT 0,
  data_source VARCHAR(150) NULL DEFAULT NULL,
  data_status VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_health_district FOREIGN KEY (district_id)
    REFERENCES districts(district_id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  INDEX idx_health_status (data_status),
  INDEX idx_health_district (district_id)
) ENGINE=InnoDB;

-- 6. Healthcare Facilities Table
CREATE TABLE IF NOT EXISTS healthcare_facilities (
  facility_id INT AUTO_INCREMENT PRIMARY KEY,
  sr_no INT NULL DEFAULT NULL UNIQUE,
  district_id VARCHAR(50) NOT NULL,
  hospital_name VARCHAR(200) NOT NULL,
  address_line TEXT NULL,
  pincode VARCHAR(20) NULL DEFAULT NULL,
  provisional_location VARCHAR(100) NULL DEFAULT NULL,
  audited_provisional_location VARCHAR(100) NULL DEFAULT NULL,
  classification_review_status VARCHAR(255) NULL DEFAULT NULL,
  latitude DECIMAL(10,7) NULL DEFAULT NULL,
  longitude DECIMAL(10,7) NULL DEFAULT NULL,
  has_coordinates BOOLEAN NOT NULL DEFAULT FALSE,
  coordinate_review_flag VARCHAR(100) NULL DEFAULT NULL,
  approx_nearest_road_km DECIMAL(8,4) NULL DEFAULT NULL,
  nearest_road_class VARCHAR(100) NULL DEFAULT NULL,
  data_source VARCHAR(150) NULL DEFAULT NULL,
  data_status VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_hfac_district FOREIGN KEY (district_id)
    REFERENCES districts(district_id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  INDEX idx_hfac_coords (has_coordinates)
) ENGINE=InnoDB;

-- 7. District Drinking Water Summary Table
CREATE TABLE IF NOT EXISTS water_data (
  water_id INT AUTO_INCREMENT PRIMARY KEY,
  district_id VARCHAR(50) NOT NULL,
  reporting_year VARCHAR(30) NULL DEFAULT NULL,
  total_habitations INT NOT NULL DEFAULT 0,
  non_pws_habitations INT NOT NULL DEFAULT 0,
  categorized_habitations INT NOT NULL DEFAULT 0,
  total_households INT NOT NULL DEFAULT 0,
  total_reported_connections INT NOT NULL DEFAULT 0,
  fhtc_coverage_rate DECIMAL(5,2) NOT NULL DEFAULT 0,
  granularity_note VARCHAR(255) NULL DEFAULT NULL,
  data_source VARCHAR(150) NULL DEFAULT NULL,
  data_status VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_water_district FOREIGN KEY (district_id)
    REFERENCES districts(district_id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  INDEX idx_water_status (data_status),
  INDEX idx_water_district (district_id)
) ENGINE=InnoDB;

-- 8. Drinking Water Coverage Buckets Table
CREATE TABLE IF NOT EXISTS water_coverage_buckets (
  bucket_id INT AUTO_INCREMENT PRIMARY KEY,
  district_id VARCHAR(50) NOT NULL,
  bucket_key VARCHAR(50) NOT NULL,
  bucket_label VARCHAR(50) NOT NULL,
  habitations INT NOT NULL DEFAULT 0,
  households INT NOT NULL DEFAULT 0,
  connections INT NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  data_status VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN',
  CONSTRAINT fk_wbucket_district FOREIGN KEY (district_id)
    REFERENCES districts(district_id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  UNIQUE KEY uq_district_bucket (district_id, bucket_key)
) ENGINE=InnoDB;

-- 9. Road Network Summary by Category Table
CREATE TABLE IF NOT EXISTS road_network_summary (
  road_summary_id INT AUTO_INCREMENT PRIMARY KEY,
  district_id VARCHAR(50) NOT NULL,
  road_class VARCHAR(100) NOT NULL,
  road_segment_count INT NOT NULL DEFAULT 0,
  total_length_km DECIMAL(10,2) NOT NULL DEFAULT 0,
  average_length_km DECIMAL(8,3) NOT NULL DEFAULT 0,
  data_source VARCHAR(150) NULL DEFAULT NULL,
  data_status VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN',
  CONSTRAINT fk_road_district FOREIGN KEY (district_id)
    REFERENCES districts(district_id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  UNIQUE KEY uq_district_road_class (district_id, road_class)
) ENGINE=InnoDB;

-- 10. Road Surface Summary Table
CREATE TABLE IF NOT EXISTS road_surface_summary (
  surface_id INT AUTO_INCREMENT PRIMARY KEY,
  district_id VARCHAR(50) NOT NULL,
  surface_category VARCHAR(100) NOT NULL,
  road_segment_count INT NOT NULL DEFAULT 0,
  percentage DECIMAL(5,2) NOT NULL DEFAULT 0,
  data_status VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN',
  CONSTRAINT fk_rsurf_district FOREIGN KEY (district_id)
    REFERENCES districts(district_id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  UNIQUE KEY uq_district_surface (district_id, surface_category)
) ENGINE=InnoDB;
