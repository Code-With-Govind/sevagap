// SevaGap Non-Destructive Schema, Column, and Constraint Migration Engine
// Covers ALL 10 SevaGap project tables strictly (never touches unrelated application tables).
//
// SAFETY GUARANTEES:
// 1. Nullable-first additive migration -> neutral backfill -> strict NOT NULL enforcement.
//    Never assigns Nandurbar-specific values to existing records.
// 2. Constraint verification (PRIMARY KEY, UNIQUE, INDEX, FOREIGN KEY) across all 10 tables.
//    Checks for duplicates, NULLs, and orphan references BEFORE applying any constraint;
//    aborts cleanly with diagnostic errors without deleting or altering user rows.
// 3. Foreign-key CASCADE->RESTRICT upgrades are scoped strictly to the 10 project tables,
//    preserve composite FK column ordering (ORDINAL_POSITION), preserve original ON UPDATE rules,
//    and report any constraint that cannot safely be upgraded.

export const PROJECT_TABLES = [
  'districts',
  'talukas',
  'villages',
  'education_data',
  'healthcare_data',
  'healthcare_facilities',
  'water_data',
  'water_coverage_buckets',
  'road_network_summary',
  'road_surface_summary',
];

/**
 * Column specifications with explicit nullable-first DDL, optional neutral backfill,
 * and final strict SQL mode definition.
 * Columns with `requiresExistingDataBackfill: true` cannot be invented for non-empty legacy rows
 * (if missing on a populated table, migration reports the conflict and aborts safely).
 */
export const REQUIRED_SCHEMA_SPEC = {
  districts: [
    { name: 'district_id', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: 'VARCHAR(50) NOT NULL', requiresNonNullBackfillCheck: true },
    { name: 'district_name', nullableDef: 'VARCHAR(100) NULL DEFAULT NULL', finalDef: 'VARCHAR(100) NOT NULL', requiresNonNullBackfillCheck: true },
    { name: 'district_code', nullableDef: 'VARCHAR(20) NULL DEFAULT NULL', finalDef: 'VARCHAR(20) NULL DEFAULT NULL' },
    { name: 'lgd_code', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NULL DEFAULT NULL' },
    { name: 'division', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: "VARCHAR(50) NOT NULL DEFAULT 'Unknown'", neutralBackfill: "'Unknown'" },
    { name: 'region_type', nullableDef: 'VARCHAR(100) NULL DEFAULT NULL', finalDef: 'VARCHAR(100) NULL DEFAULT NULL' },
    { name: 'population', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: 'VARCHAR(50) NULL DEFAULT NULL' },
    { name: 'taluka_count', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NULL DEFAULT NULL' },
    { name: 'village_count', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NULL DEFAULT NULL' },
    { name: 'data_status', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: "VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN'", neutralBackfill: "'UNKNOWN'" },
    { name: 'created_at', nullableDef: 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP', finalDef: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP' },
    { name: 'updated_at', nullableDef: 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP', finalDef: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP' },
  ],

  talukas: [
    { name: 'taluka_id', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: 'VARCHAR(50) NOT NULL', requiresNonNullBackfillCheck: true },
    { name: 'district_id', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: 'VARCHAR(50) NOT NULL', requiresNonNullBackfillCheck: true },
    { name: 'taluka_name', nullableDef: 'VARCHAR(100) NULL DEFAULT NULL', finalDef: 'VARCHAR(100) NOT NULL', requiresNonNullBackfillCheck: true },
    { name: 'subdistrict_code', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NULL DEFAULT NULL' },
    { name: 'total_villages', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'villages_with_matched_school', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'villages_without_matched_school', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'village_matched_schools', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'total_schools', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'electricity_available', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'electricity_not_available', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'electricity_not_functional', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'electricity_gap_count', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'electricity_gap_pct', nullableDef: 'DECIMAL(6,2) NULL DEFAULT NULL', finalDef: 'DECIMAL(6,2) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'road_gap_count', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'road_gap_pct', nullableDef: 'DECIMAL(6,2) NULL DEFAULT NULL', finalDef: 'DECIMAL(6,2) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'ramps_gap_count', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'ramps_gap_pct', nullableDef: 'DECIMAL(6,2) NULL DEFAULT NULL', finalDef: 'DECIMAL(6,2) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'library_gap_count', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'library_gap_pct', nullableDef: 'DECIMAL(6,2) NULL DEFAULT NULL', finalDef: 'DECIMAL(6,2) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'playground_gap_count', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'playground_gap_pct', nullableDef: 'DECIMAL(6,2) NULL DEFAULT NULL', finalDef: 'DECIMAL(6,2) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'internet_gap_count', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'internet_gap_pct', nullableDef: 'DECIMAL(6,2) NULL DEFAULT NULL', finalDef: 'DECIMAL(6,2) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'packaged_water_gap_count', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'packaged_water_gap_pct', nullableDef: 'DECIMAL(6,2) NULL DEFAULT NULL', finalDef: 'DECIMAL(6,2) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'unmatched_village_pct', nullableDef: 'DECIMAL(8,4) NULL DEFAULT NULL', finalDef: 'DECIMAL(8,4) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'unmatched_village_pct_minmax', nullableDef: 'DECIMAL(6,4) NULL DEFAULT NULL', finalDef: 'DECIMAL(6,4) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'electricity_gap_pct_minmax', nullableDef: 'DECIMAL(6,4) NULL DEFAULT NULL', finalDef: 'DECIMAL(6,4) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'internet_gap_pct_minmax', nullableDef: 'DECIMAL(6,4) NULL DEFAULT NULL', finalDef: 'DECIMAL(6,4) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'road_gap_pct_minmax', nullableDef: 'DECIMAL(6,4) NULL DEFAULT NULL', finalDef: 'DECIMAL(6,4) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'mean_measured_gap_index_0_to_1', nullableDef: 'DECIMAL(6,4) NULL DEFAULT NULL', finalDef: 'DECIMAL(6,4) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'relative_rank_1_highest_gap', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NULL DEFAULT NULL' },
    { name: 'intervention_priority_tier', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: 'VARCHAR(50) NULL DEFAULT NULL' },
    { name: 'total_households_phase_1', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'total_coverage_phase_1', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'phase_1_coverage_pct', nullableDef: 'DECIMAL(5,2) NULL DEFAULT NULL', finalDef: 'DECIMAL(5,2) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'phase_1_uncovered_households', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'total_households_phase_2', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'ihhl_reported_phase_2', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'self_funded_ihhl', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'total_households_incl_self_funded', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'coverage_incl_self_funded', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'combined_total_difference', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'phase_2_coverage_pct', nullableDef: 'DECIMAL(5,2) NULL DEFAULT NULL', finalDef: 'DECIMAL(5,2) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'data_source', nullableDef: 'VARCHAR(150) NULL DEFAULT NULL', finalDef: 'VARCHAR(150) NULL DEFAULT NULL' },
    { name: 'data_status', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: "VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN'", neutralBackfill: "'UNKNOWN'" },
    { name: 'created_at', nullableDef: 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP', finalDef: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP' },
    { name: 'updated_at', nullableDef: 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP', finalDef: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP' },
  ],

  villages: [
    { name: 'village_code', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL', requiresNonNullBackfillCheck: true },
    { name: 'district_id', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: 'VARCHAR(50) NOT NULL', requiresNonNullBackfillCheck: true },
    { name: 'taluka_id', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: 'VARCHAR(50) NOT NULL', requiresNonNullBackfillCheck: true },
    { name: 'subdistrict_code', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NULL DEFAULT NULL' },
    { name: 'taluka_name', nullableDef: 'VARCHAR(100) NULL DEFAULT NULL', finalDef: "VARCHAR(100) NOT NULL DEFAULT ''", neutralBackfill: "''" },
    { name: 'village_name_english', nullableDef: 'VARCHAR(150) NULL DEFAULT NULL', finalDef: "VARCHAR(150) NOT NULL DEFAULT ''", neutralBackfill: "''" },
    { name: 'village_name_local', nullableDef: 'VARCHAR(150) NULL DEFAULT NULL', finalDef: 'VARCHAR(150) NULL DEFAULT NULL' },
    { name: 'matched_school_count', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'rural_urban_modes', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: 'VARCHAR(50) NULL DEFAULT NULL' },
    { name: 'has_matched_school_record', nullableDef: 'BOOLEAN NULL DEFAULT NULL', finalDef: 'BOOLEAN NOT NULL DEFAULT FALSE', neutralBackfill: 'FALSE' },
    { name: 'data_status', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: "VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN'", neutralBackfill: "'UNKNOWN'" },
    { name: 'created_at', nullableDef: 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP', finalDef: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP' },
    { name: 'updated_at', nullableDef: 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP', finalDef: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP' },
  ],

  education_data: [
    { name: 'education_id', nullableDef: 'INT AUTO_INCREMENT PRIMARY KEY', finalDef: 'INT AUTO_INCREMENT PRIMARY KEY', isAutoIncrementKey: true },
    { name: 'district_id', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: 'VARCHAR(50) NOT NULL', requiresNonNullBackfillCheck: true },
    { name: 'academic_year', nullableDef: 'VARCHAR(20) NULL DEFAULT NULL', finalDef: 'VARCHAR(20) NULL DEFAULT NULL' },
    { name: 'total_schools', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'rural_matched_schools', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'urban_unmatched_schools', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'total_villages', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'villages_with_matched_school', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'villages_without_matched_school', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'school_electrification_rate', nullableDef: 'DECIMAL(5,2) NULL DEFAULT NULL', finalDef: 'DECIMAL(5,2) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'internet_availability_rate', nullableDef: 'DECIMAL(5,2) NULL DEFAULT NULL', finalDef: 'DECIMAL(5,2) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'all_weather_road_rate', nullableDef: 'DECIMAL(5,2) NULL DEFAULT NULL', finalDef: 'DECIMAL(5,2) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'data_source', nullableDef: 'VARCHAR(150) NULL DEFAULT NULL', finalDef: 'VARCHAR(150) NULL DEFAULT NULL' },
    { name: 'data_status', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: "VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN'", neutralBackfill: "'UNKNOWN'" },
    { name: 'created_at', nullableDef: 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP', finalDef: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP' },
    { name: 'updated_at', nullableDef: 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP', finalDef: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP' },
  ],

  healthcare_data: [
    { name: 'healthcare_id', nullableDef: 'INT AUTO_INCREMENT PRIMARY KEY', finalDef: 'INT AUTO_INCREMENT PRIMARY KEY', isAutoIncrementKey: true },
    { name: 'district_id', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: 'VARCHAR(50) NOT NULL', requiresNonNullBackfillCheck: true },
    { name: 'reporting_year', nullableDef: 'VARCHAR(30) NULL DEFAULT NULL', finalDef: 'VARCHAR(30) NULL DEFAULT NULL' },
    { name: 'total_records', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'mapped_coordinates_count', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'missing_coordinates_count', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'taluka_assigned_records', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'coordinate_availability_pct', nullableDef: 'DECIMAL(5,2) NULL DEFAULT NULL', finalDef: 'DECIMAL(5,2) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'data_source', nullableDef: 'VARCHAR(150) NULL DEFAULT NULL', finalDef: 'VARCHAR(150) NULL DEFAULT NULL' },
    { name: 'data_status', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: "VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN'", neutralBackfill: "'UNKNOWN'" },
    { name: 'created_at', nullableDef: 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP', finalDef: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP' },
    { name: 'updated_at', nullableDef: 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP', finalDef: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP' },
  ],

  healthcare_facilities: [
    { name: 'facility_id', nullableDef: 'INT AUTO_INCREMENT PRIMARY KEY', finalDef: 'INT AUTO_INCREMENT PRIMARY KEY', isAutoIncrementKey: true },
    { name: 'sr_no', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NULL DEFAULT NULL' },
    { name: 'district_id', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: 'VARCHAR(50) NOT NULL', requiresNonNullBackfillCheck: true },
    { name: 'hospital_name', nullableDef: 'VARCHAR(200) NULL DEFAULT NULL', finalDef: "VARCHAR(200) NOT NULL DEFAULT ''", neutralBackfill: "''" },
    { name: 'address_line', nullableDef: 'TEXT NULL', finalDef: 'TEXT NULL' },
    { name: 'pincode', nullableDef: 'VARCHAR(20) NULL DEFAULT NULL', finalDef: 'VARCHAR(20) NULL DEFAULT NULL' },
    { name: 'provisional_location', nullableDef: 'VARCHAR(100) NULL DEFAULT NULL', finalDef: 'VARCHAR(100) NULL DEFAULT NULL' },
    { name: 'audited_provisional_location', nullableDef: 'VARCHAR(100) NULL DEFAULT NULL', finalDef: 'VARCHAR(100) NULL DEFAULT NULL' },
    { name: 'classification_review_status', nullableDef: 'VARCHAR(255) NULL DEFAULT NULL', finalDef: 'VARCHAR(255) NULL DEFAULT NULL' },
    { name: 'latitude', nullableDef: 'DECIMAL(10,7) NULL DEFAULT NULL', finalDef: 'DECIMAL(10,7) NULL DEFAULT NULL' },
    { name: 'longitude', nullableDef: 'DECIMAL(10,7) NULL DEFAULT NULL', finalDef: 'DECIMAL(10,7) NULL DEFAULT NULL' },
    { name: 'has_coordinates', nullableDef: 'BOOLEAN NULL DEFAULT NULL', finalDef: 'BOOLEAN NOT NULL DEFAULT FALSE', neutralBackfill: 'FALSE' },
    { name: 'coordinate_review_flag', nullableDef: 'VARCHAR(100) NULL DEFAULT NULL', finalDef: 'VARCHAR(100) NULL DEFAULT NULL' },
    { name: 'approx_nearest_road_km', nullableDef: 'DECIMAL(8,4) NULL DEFAULT NULL', finalDef: 'DECIMAL(8,4) NULL DEFAULT NULL' },
    { name: 'nearest_road_class', nullableDef: 'VARCHAR(100) NULL DEFAULT NULL', finalDef: 'VARCHAR(100) NULL DEFAULT NULL' },
    { name: 'data_source', nullableDef: 'VARCHAR(150) NULL DEFAULT NULL', finalDef: 'VARCHAR(150) NULL DEFAULT NULL' },
    { name: 'data_status', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: "VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN'", neutralBackfill: "'UNKNOWN'" },
    { name: 'created_at', nullableDef: 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP', finalDef: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP' },
    { name: 'updated_at', nullableDef: 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP', finalDef: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP' },
  ],

  water_data: [
    { name: 'water_id', nullableDef: 'INT AUTO_INCREMENT PRIMARY KEY', finalDef: 'INT AUTO_INCREMENT PRIMARY KEY', isAutoIncrementKey: true },
    { name: 'district_id', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: 'VARCHAR(50) NOT NULL', requiresNonNullBackfillCheck: true },
    { name: 'reporting_year', nullableDef: 'VARCHAR(30) NULL DEFAULT NULL', finalDef: 'VARCHAR(30) NULL DEFAULT NULL' },
    { name: 'total_habitations', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'non_pws_habitations', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'categorized_habitations', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'total_households', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'total_reported_connections', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'fhtc_coverage_rate', nullableDef: 'DECIMAL(5,2) NULL DEFAULT NULL', finalDef: 'DECIMAL(5,2) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'granularity_note', nullableDef: 'VARCHAR(255) NULL DEFAULT NULL', finalDef: 'VARCHAR(255) NULL DEFAULT NULL' },
    { name: 'data_source', nullableDef: 'VARCHAR(150) NULL DEFAULT NULL', finalDef: 'VARCHAR(150) NULL DEFAULT NULL' },
    { name: 'data_status', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: "VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN'", neutralBackfill: "'UNKNOWN'" },
    { name: 'created_at', nullableDef: 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP', finalDef: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP' },
    { name: 'updated_at', nullableDef: 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP', finalDef: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP' },
  ],

  water_coverage_buckets: [
    { name: 'bucket_id', nullableDef: 'INT AUTO_INCREMENT PRIMARY KEY', finalDef: 'INT AUTO_INCREMENT PRIMARY KEY', isAutoIncrementKey: true },
    { name: 'district_id', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: 'VARCHAR(50) NOT NULL', requiresNonNullBackfillCheck: true },
    { name: 'bucket_key', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: "VARCHAR(50) NOT NULL DEFAULT ''", neutralBackfill: "''" },
    { name: 'bucket_label', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: "VARCHAR(50) NOT NULL DEFAULT ''", neutralBackfill: "''" },
    { name: 'habitations', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'households', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'connections', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'sort_order', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'data_status', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: "VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN'", neutralBackfill: "'UNKNOWN'" },
  ],

  road_network_summary: [
    { name: 'road_summary_id', nullableDef: 'INT AUTO_INCREMENT PRIMARY KEY', finalDef: 'INT AUTO_INCREMENT PRIMARY KEY', isAutoIncrementKey: true },
    { name: 'district_id', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: 'VARCHAR(50) NOT NULL', requiresNonNullBackfillCheck: true },
    { name: 'road_class', nullableDef: 'VARCHAR(100) NULL DEFAULT NULL', finalDef: "VARCHAR(100) NOT NULL DEFAULT ''", neutralBackfill: "''" },
    { name: 'road_segment_count', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'total_length_km', nullableDef: 'DECIMAL(10,2) NULL DEFAULT NULL', finalDef: 'DECIMAL(10,2) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'average_length_km', nullableDef: 'DECIMAL(8,3) NULL DEFAULT NULL', finalDef: 'DECIMAL(8,3) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'data_source', nullableDef: 'VARCHAR(150) NULL DEFAULT NULL', finalDef: 'VARCHAR(150) NULL DEFAULT NULL' },
    { name: 'data_status', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: "VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN'", neutralBackfill: "'UNKNOWN'" },
  ],

  road_surface_summary: [
    { name: 'surface_id', nullableDef: 'INT AUTO_INCREMENT PRIMARY KEY', finalDef: 'INT AUTO_INCREMENT PRIMARY KEY', isAutoIncrementKey: true },
    { name: 'district_id', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: 'VARCHAR(50) NOT NULL', requiresNonNullBackfillCheck: true },
    { name: 'surface_category', nullableDef: 'VARCHAR(100) NULL DEFAULT NULL', finalDef: "VARCHAR(100) NOT NULL DEFAULT ''", neutralBackfill: "''" },
    { name: 'road_segment_count', nullableDef: 'INT NULL DEFAULT NULL', finalDef: 'INT NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'percentage', nullableDef: 'DECIMAL(5,2) NULL DEFAULT NULL', finalDef: 'DECIMAL(5,2) NOT NULL DEFAULT 0', neutralBackfill: '0' },
    { name: 'data_status', nullableDef: 'VARCHAR(50) NULL DEFAULT NULL', finalDef: "VARCHAR(50) NOT NULL DEFAULT 'UNKNOWN'", neutralBackfill: "'UNKNOWN'" },
  ],
};

export const REQUIRED_CONSTRAINTS_SPEC = {
  districts: {
    primaryKey: ['district_id'],
    uniqueKeys: [{ name: 'uq_district_code', columns: ['district_code'] }],
    indexes: [{ name: 'idx_division', columns: ['division'] }],
    foreignKeys: [],
  },
  talukas: {
    primaryKey: ['taluka_id'],
    uniqueKeys: [{ name: 'uq_taluka_name', columns: ['taluka_name'] }],
    indexes: [{ name: 'idx_taluka_rank', columns: ['relative_rank_1_highest_gap'] }],
    foreignKeys: [
      { name: 'fk_taluka_district', columns: ['district_id'], refTable: 'districts', refColumns: ['district_id'], onUpdate: 'CASCADE' },
    ],
  },
  villages: {
    primaryKey: ['village_code'],
    uniqueKeys: [],
    indexes: [
      { name: 'idx_village_taluka', columns: ['taluka_id'] },
      { name: 'idx_village_name', columns: ['village_name_english'] },
    ],
    foreignKeys: [
      { name: 'fk_village_district', columns: ['district_id'], refTable: 'districts', refColumns: ['district_id'], onUpdate: 'CASCADE' },
      { name: 'fk_village_taluka', columns: ['taluka_id'], refTable: 'talukas', refColumns: ['taluka_id'], onUpdate: 'CASCADE' },
    ],
  },
  education_data: {
    primaryKey: ['education_id'],
    uniqueKeys: [],
    indexes: [
      { name: 'idx_edu_status', columns: ['data_status'] },
      { name: 'idx_edu_district', columns: ['district_id'] },
    ],
    foreignKeys: [
      { name: 'fk_edu_district', columns: ['district_id'], refTable: 'districts', refColumns: ['district_id'], onUpdate: 'CASCADE' },
    ],
  },
  healthcare_data: {
    primaryKey: ['healthcare_id'],
    uniqueKeys: [],
    indexes: [
      { name: 'idx_health_status', columns: ['data_status'] },
      { name: 'idx_health_district', columns: ['district_id'] },
    ],
    foreignKeys: [
      { name: 'fk_health_district', columns: ['district_id'], refTable: 'districts', refColumns: ['district_id'], onUpdate: 'CASCADE' },
    ],
  },
  healthcare_facilities: {
    primaryKey: ['facility_id'],
    uniqueKeys: [{ name: 'uq_hfac_sr_no', columns: ['sr_no'] }],
    indexes: [{ name: 'idx_hfac_coords', columns: ['has_coordinates'] }],
    foreignKeys: [
      { name: 'fk_hfac_district', columns: ['district_id'], refTable: 'districts', refColumns: ['district_id'], onUpdate: 'CASCADE' },
    ],
  },
  water_data: {
    primaryKey: ['water_id'],
    uniqueKeys: [],
    indexes: [
      { name: 'idx_water_status', columns: ['data_status'] },
      { name: 'idx_water_district', columns: ['district_id'] },
    ],
    foreignKeys: [
      { name: 'fk_water_district', columns: ['district_id'], refTable: 'districts', refColumns: ['district_id'], onUpdate: 'CASCADE' },
    ],
  },
  water_coverage_buckets: {
    primaryKey: ['bucket_id'],
    uniqueKeys: [{ name: 'uq_district_bucket', columns: ['district_id', 'bucket_key'] }],
    indexes: [],
    foreignKeys: [
      { name: 'fk_wbucket_district', columns: ['district_id'], refTable: 'districts', refColumns: ['district_id'], onUpdate: 'CASCADE' },
    ],
  },
  road_network_summary: {
    primaryKey: ['road_summary_id'],
    uniqueKeys: [{ name: 'uq_district_road_class', columns: ['district_id', 'road_class'] }],
    indexes: [],
    foreignKeys: [
      { name: 'fk_road_district', columns: ['district_id'], refTable: 'districts', refColumns: ['district_id'], onUpdate: 'CASCADE' },
    ],
  },
  road_surface_summary: {
    primaryKey: ['surface_id'],
    uniqueKeys: [{ name: 'uq_district_surface', columns: ['district_id', 'surface_category'] }],
    indexes: [],
    foreignKeys: [
      { name: 'fk_rsurf_district', columns: ['district_id'], refTable: 'districts', refColumns: ['district_id'], onUpdate: 'CASCADE' },
    ],
  },
};

const VALID_FK_RULES = new Set(['RESTRICT', 'NO ACTION', 'CASCADE', 'SET NULL', 'SET DEFAULT']);

function inClausePlaceholders(items) {
  return items.map(() => '?').join(', ');
}

function sameColumns(colsA, colsB) {
  if (!colsA || !colsB || colsA.length !== colsB.length) return false;
  return colsA.every((c, i) => String(c).toLowerCase() === String(colsB[i]).toLowerCase());
}

function prefixColumnsMatch(existingCols, targetCols) {
  if (!existingCols || existingCols.length < targetCols.length) return false;
  return targetCols.every((c, i) => String(existingCols[i]).toLowerCase() === String(c).toLowerCase());
}

/**
 * Reads INFORMATION_SCHEMA.STATISTICS scoped strictly to PROJECT_TABLES.
 */
async function readProjectStatistics(connection, dbName) {
  const placeholders = inClausePlaceholders(PROJECT_TABLES);
  const [rows] = await connection.query(
    `SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE, SEQ_IN_INDEX, COLUMN_NAME
     FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN (${placeholders})
     ORDER BY TABLE_NAME ASC, INDEX_NAME ASC, SEQ_IN_INDEX ASC`,
    [dbName, ...PROJECT_TABLES]
  );

  const statsByTable = {};
  for (const tbl of PROJECT_TABLES) statsByTable[tbl] = {};
  for (const row of rows) {
    if (!statsByTable[row.TABLE_NAME]) continue;
    if (!statsByTable[row.TABLE_NAME][row.INDEX_NAME]) {
      statsByTable[row.TABLE_NAME][row.INDEX_NAME] = {
        nonUnique: Number(row.NON_UNIQUE),
        columns: [],
      };
    }
    statsByTable[row.TABLE_NAME][row.INDEX_NAME].columns.push(row.COLUMN_NAME);
  }
  return statsByTable;
}

/**
 * Reads composite foreign key metadata strictly for PROJECT_TABLES ordered by ORDINAL_POSITION.
 */
async function readProjectForeignKeys(connection, dbName) {
  const placeholders = inClausePlaceholders(PROJECT_TABLES);
  const [rows] = await connection.query(
    `SELECT rc.CONSTRAINT_NAME, rc.TABLE_NAME, rc.REFERENCED_TABLE_NAME,
            rc.DELETE_RULE, rc.UPDATE_RULE,
            kcu.ORDINAL_POSITION, kcu.COLUMN_NAME, kcu.REFERENCED_COLUMN_NAME
     FROM INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS rc
     JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE kcu
       ON rc.CONSTRAINT_SCHEMA = kcu.CONSTRAINT_SCHEMA
      AND rc.TABLE_NAME = kcu.TABLE_NAME
      AND rc.CONSTRAINT_NAME = kcu.CONSTRAINT_NAME
     WHERE rc.CONSTRAINT_SCHEMA = ? AND rc.TABLE_NAME IN (${placeholders})
     ORDER BY rc.TABLE_NAME ASC, rc.CONSTRAINT_NAME ASC, kcu.ORDINAL_POSITION ASC`,
    [dbName, ...PROJECT_TABLES]
  );

  const grouped = new Map();
  for (const row of rows) {
    const key = `${row.TABLE_NAME}::${row.CONSTRAINT_NAME}`;
    if (!grouped.has(key)) {
      grouped.set(key, {
        tableName: row.TABLE_NAME,
        constraintName: row.CONSTRAINT_NAME,
        referencedTable: row.REFERENCED_TABLE_NAME,
        deleteRule: String(row.DELETE_RULE || '').toUpperCase(),
        updateRule: String(row.UPDATE_RULE || 'RESTRICT').toUpperCase(),
        columns: [],
        refColumns: [],
      });
    }
    const entry = grouped.get(key);
    if (row.COLUMN_NAME) entry.columns.push(row.COLUMN_NAME);
    if (row.REFERENCED_COLUMN_NAME) entry.refColumns.push(row.REFERENCED_COLUMN_NAME);
  }
  return Array.from(grouped.values());
}

/**
 * Checks whether a legacy table has existing duplicate values or NULLs before adding PK/UNIQUE.
 */
async function assertNoDuplicatesOrNulls(connection, table, cols, { allowNulls = false, constraintLabel = 'UNIQUE' } = {}) {
  const colList = cols.map((c) => `\`${c}\``).join(', ');
  if (!allowNulls) {
    const nullPredicate = cols.map((c) => `\`${c}\` IS NULL`).join(' OR ');
    const [[nullRow]] = await connection.query(
      `SELECT COUNT(*) AS cnt FROM \`${table}\` WHERE ${nullPredicate}`
    );
    if (Number(nullRow.cnt) > 0) {
      throw new Error(
        `Cannot add ${constraintLabel} (${cols.join(', ')}) on '${table}': ${nullRow.cnt} existing row(s) contain NULL values. Existing user rows were not modified.`
      );
    }
  }

  const nonNullFilter = allowNulls
    ? `WHERE ${cols.map((c) => `\`${c}\` IS NOT NULL`).join(' AND ')}`
    : '';
  const [dups] = await connection.query(
    `SELECT ${colList}, COUNT(*) AS cnt FROM \`${table}\` ${nonNullFilter} GROUP BY ${colList} HAVING COUNT(*) > 1`
  );
  if (dups.length > 0) {
    const preview = JSON.stringify(dups[0]);
    throw new Error(
      `Cannot add ${constraintLabel} (${cols.join(', ')}) on '${table}': ${dups.length} duplicate key group(s) detected in existing data (e.g. ${preview}). Aborting without modifying user rows.`
    );
  }
}

/**
 * Checks for orphaned child references before enforcing a FOREIGN KEY constraint.
 */
async function assertNoOrphanReferences(connection, table, fkSpec) {
  const joinCond = fkSpec.columns
    .map((c, i) => `c.\`${c}\` = p.\`${fkSpec.refColumns[i]}\``)
    .join(' AND ');
  const nonNullChild = fkSpec.columns.map((c) => `c.\`${c}\` IS NOT NULL`).join(' AND ');
  const nullParent = fkSpec.refColumns.map((c) => `p.\`${c}\` IS NULL`).join(' AND ');

  const [[orphanRow]] = await connection.query(
    `SELECT COUNT(*) AS cnt
     FROM \`${table}\` c
     LEFT JOIN \`${fkSpec.refTable}\` p ON ${joinCond}
     WHERE ${nonNullChild} AND ${nullParent}`
  );
  if (Number(orphanRow.cnt) > 0) {
    throw new Error(
      `Cannot add FOREIGN KEY '${fkSpec.name}' on '${table}' (${fkSpec.columns.join(', ')} -> ${fkSpec.refTable}): ${orphanRow.cnt} orphaned/invalid reference row(s) found in existing data. Aborting without deleting user rows.`
    );
  }
}

/**
 * Executes strict-mode-safe column additions, backfill validation, composite-aware
 * ON DELETE CASCADE -> RESTRICT FK upgrades (scoped ONLY to PROJECT_TABLES),
 * and full constraint verification (PK, UNIQUE, INDEX, FK) across all 10 tables.
 */
export async function runSafeMigrations(connection, dbName) {
  const placeholders = inClausePlaceholders(PROJECT_TABLES);

  // 1. Verify all 10 project tables exist
  const [tableRows] = await connection.query(
    `SELECT TABLE_NAME
     FROM INFORMATION_SCHEMA.TABLES
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN (${placeholders})`,
    [dbName, ...PROJECT_TABLES]
  );
  const existingTables = new Set(tableRows.map((r) => r.TABLE_NAME));
  const missingTables = PROJECT_TABLES.filter((t) => !existingTables.has(t));
  if (missingTables.length > 0) {
    throw new Error(`Missing required project tables after schema.sql: ${missingTables.join(', ')}`);
  }

  // 2. Inspect existing columns strictly on PROJECT_TABLES
  const [colRows] = await connection.query(
    `SELECT TABLE_NAME, COLUMN_NAME, IS_NULLABLE, COLUMN_DEFAULT
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN (${placeholders})`,
    [dbName, ...PROJECT_TABLES]
  );

  const existingColumnsByTable = {};
  for (const t of PROJECT_TABLES) existingColumnsByTable[t] = new Map();
  for (const row of colRows) {
    if (existingColumnsByTable[row.TABLE_NAME]) {
      existingColumnsByTable[row.TABLE_NAME].set(row.COLUMN_NAME, row);
    }
  }

  // 3. Safe Missing-Column Additions (Nullable-first -> validated neutral backfill -> NOT NULL enforcement)
  const addedColumns = [];
  const enforcedColumns = [];

  for (const table of PROJECT_TABLES) {
    const [[countRow]] = await connection.query(`SELECT COUNT(*) AS cnt FROM \`${table}\``);
    const rowCount = Number(countRow.cnt);

    for (const col of REQUIRED_SCHEMA_SPEC[table]) {
      const existing = existingColumnsByTable[table].get(col.name);

      if (!existing) {
        if (col.isAutoIncrementKey) {
          await connection.query(
            `ALTER TABLE \`${table}\` ADD COLUMN \`${col.name}\` ${col.finalDef}`
          );
          addedColumns.push(`${table}.${col.name}`);
          continue;
        }

        // Phase A: Add nullable-first so populated legacy tables never violate strict SQL mode
        await connection.query(
          `ALTER TABLE \`${table}\` ADD COLUMN \`${col.name}\` ${col.nullableDef}`
        );
        addedColumns.push(`${table}.${col.name}`);

        // Phase B: Validate / backfill neutrally before enforcing NOT NULL
        if (col.requiresNonNullBackfillCheck) {
          if (rowCount > 0) {
            throw new Error(
              `Unsafe migration aborted on '${table}.${col.name}': table already contains ${rowCount} row(s), and required NOT NULL column '${col.name}' cannot be assigned a valid neutral value without overwriting or inventing legacy data.`
            );
          }
          await connection.query(`ALTER TABLE \`${table}\` MODIFY COLUMN \`${col.name}\` ${col.finalDef}`);
          enforcedColumns.push(`${table}.${col.name}`);
        } else if (col.neutralBackfill !== undefined) {
          if (rowCount > 0) {
            await connection.query(
              `UPDATE \`${table}\` SET \`${col.name}\` = ${col.neutralBackfill} WHERE \`${col.name}\` IS NULL`
            );
          }
          const [[remainingNulls]] = await connection.query(
            `SELECT COUNT(*) AS cnt FROM \`${table}\` WHERE \`${col.name}\` IS NULL`
          );
          if (Number(remainingNulls.cnt) > 0) {
            throw new Error(
              `Backfill verification failed on '${table}.${col.name}': ${remainingNulls.cnt} NULL value(s) remain.`
            );
          }
          await connection.query(`ALTER TABLE \`${table}\` MODIFY COLUMN \`${col.name}\` ${col.finalDef}`);
          enforcedColumns.push(`${table}.${col.name}`);
        }
      } else if (
        String(existing.IS_NULLABLE).toUpperCase() === 'YES' &&
        col.finalDef.includes('NOT NULL') &&
        !col.isAutoIncrementKey
      ) {
        // Pre-existing nullable column that needs safe enforcement if valid
        if (col.requiresNonNullBackfillCheck) {
          const [[nullCnt]] = await connection.query(
            `SELECT COUNT(*) AS cnt FROM \`${table}\` WHERE \`${col.name}\` IS NULL`
          );
          if (Number(nullCnt.cnt) > 0) {
            throw new Error(
              `Cannot enforce NOT NULL on '${table}.${col.name}': ${nullCnt.cnt} existing row(s) contain NULL.`
            );
          }
          await connection.query(`ALTER TABLE \`${table}\` MODIFY COLUMN \`${col.name}\` ${col.finalDef}`);
          enforcedColumns.push(`${table}.${col.name}`);
        } else if (col.neutralBackfill !== undefined) {
          await connection.query(
            `UPDATE \`${table}\` SET \`${col.name}\` = ${col.neutralBackfill} WHERE \`${col.name}\` IS NULL`
          );
          await connection.query(`ALTER TABLE \`${table}\` MODIFY COLUMN \`${col.name}\` ${col.finalDef}`);
          enforcedColumns.push(`${table}.${col.name}`);
        }
      }
    }
  }

  // 4. Scoped Foreign Key CASCADE -> RESTRICT Upgrades (PROJECT_TABLES only, composite & ON UPDATE preserving)
  const existingFks = await readProjectForeignKeys(connection, dbName);
  const upgradedForeignKeys = [];
  const skippedOrFailedForeignKeys = [];

  for (const fk of existingFks) {
    if (fk.deleteRule !== 'CASCADE') continue;

    // Guardrail: validate completeness of composite columns & ON UPDATE rule before altering
    if (
      !fk.referencedTable ||
      fk.columns.length === 0 ||
      fk.columns.length !== fk.refColumns.length ||
      !VALID_FK_RULES.has(fk.updateRule)
    ) {
      const reason = `${fk.tableName}.${fk.constraintName}: incomplete metadata (cols=${fk.columns.length}, refCols=${fk.refColumns.length}, onUpdate=${fk.updateRule})`;
      skippedOrFailedForeignKeys.push(reason);
      continue;
    }

    const colSql = fk.columns.map((c) => `\`${c}\``).join(', ');
    const refColSql = fk.refColumns.map((c) => `\`${c}\``).join(', ');

    try {
      await connection.query(`ALTER TABLE \`${fk.tableName}\` DROP FOREIGN KEY \`${fk.constraintName}\``);
      await connection.query(
        `ALTER TABLE \`${fk.tableName}\` ADD CONSTRAINT \`${fk.constraintName}\` FOREIGN KEY (${colSql}) REFERENCES \`${fk.referencedTable}\`(${refColSql}) ON DELETE RESTRICT ON UPDATE ${fk.updateRule}`
      );
      upgradedForeignKeys.push({
        table: fk.tableName,
        constraint: fk.constraintName,
        columns: [...fk.columns],
        refTable: fk.referencedTable,
        refColumns: [...fk.refColumns],
        onDelete: 'RESTRICT',
        onUpdate: fk.updateRule,
      });
    } catch (err) {
      skippedOrFailedForeignKeys.push(`${fk.tableName}.${fk.constraintName}: ${err.message}`);
    }
  }

  if (skippedOrFailedForeignKeys.length > 0) {
    throw new Error(
      `Failed to safely upgrade ${skippedOrFailedForeignKeys.length} project foreign key(s): ${skippedOrFailedForeignKeys.join('; ')}`
    );
  }

  // 5. Verify & Add Missing Constraints (PK, UNIQUE, INDEX, FOREIGN KEY) across all 10 tables
  const statsByTable = await readProjectStatistics(connection, dbName);
  const fksAfterUpgrade = await readProjectForeignKeys(connection, dbName);
  const addedConstraints = [];

  for (const table of PROJECT_TABLES) {
    const spec = REQUIRED_CONSTRAINTS_SPEC[table];
    const tblStats = statsByTable[table] || {};
    const existingIndexes = Object.entries(tblStats);

    // 5a. Primary Key verification
    if (spec.primaryKey && spec.primaryKey.length > 0) {
      const pkEntry = tblStats.PRIMARY;
      if (!pkEntry) {
        await assertNoDuplicatesOrNulls(connection, table, spec.primaryKey, {
          allowNulls: false,
          constraintLabel: 'PRIMARY KEY',
        });
        const pkCols = spec.primaryKey.map((c) => `\`${c}\``).join(', ');
        await connection.query(`ALTER TABLE \`${table}\` ADD PRIMARY KEY (${pkCols})`);
        addedConstraints.push(`${table}.PRIMARY(${spec.primaryKey.join(',')})`);
      } else if (!sameColumns(pkEntry.columns, spec.primaryKey)) {
        throw new Error(
          `Primary key mismatch on '${table}': expected (${spec.primaryKey.join(', ')}), found (${pkEntry.columns.join(', ')}).`
        );
      }
    }

    // 5b. Unique Constraints verification
    for (const uq of spec.uniqueKeys) {
      const hasUnique = existingIndexes.some(
        ([, idx]) => idx.nonUnique === 0 && sameColumns(idx.columns, uq.columns)
      );
      if (!hasUnique) {
        await assertNoDuplicatesOrNulls(connection, table, uq.columns, {
          allowNulls: true,
          constraintLabel: `UNIQUE ${uq.name}`,
        });
        const uqCols = uq.columns.map((c) => `\`${c}\``).join(', ');
        await connection.query(`ALTER TABLE \`${table}\` ADD UNIQUE KEY \`${uq.name}\` (${uqCols})`);
        addedConstraints.push(`${table}.UNIQUE(${uq.name})`);
      }
    }

    // 5c. Non-unique Indexes verification
    for (const idxSpec of spec.indexes) {
      const hasIndex = existingIndexes.some(([, idx]) => prefixColumnsMatch(idx.columns, idxSpec.columns));
      if (!hasIndex) {
        const idxCols = idxSpec.columns.map((c) => `\`${c}\``).join(', ');
        await connection.query(`ALTER TABLE \`${table}\` ADD INDEX \`${idxSpec.name}\` (${idxCols})`);
        addedConstraints.push(`${table}.INDEX(${idxSpec.name})`);
      }
    }

    // 5d. Foreign Keys verification (verify existence & non-CASCADE safety)
    const tableFks = fksAfterUpgrade.filter((f) => f.tableName === table);
    for (const fkSpec of spec.foreignKeys) {
      const existingFk = tableFks.find(
        (f) =>
          f.referencedTable.toLowerCase() === fkSpec.refTable.toLowerCase() &&
          sameColumns(f.columns, fkSpec.columns) &&
          sameColumns(f.refColumns, fkSpec.refColumns)
      );
      if (!existingFk) {
        await assertNoOrphanReferences(connection, table, fkSpec);
        const colSql = fkSpec.columns.map((c) => `\`${c}\``).join(', ');
        const refColSql = fkSpec.refColumns.map((c) => `\`${c}\``).join(', ');
        await connection.query(
          `ALTER TABLE \`${table}\` ADD CONSTRAINT \`${fkSpec.name}\` FOREIGN KEY (${colSql}) REFERENCES \`${fkSpec.refTable}\`(${refColSql}) ON DELETE RESTRICT ON UPDATE ${fkSpec.onUpdate}`
        );
        addedConstraints.push(`${table}.FK(${fkSpec.name})`);
      }
    }
  }

  // 6. Post-migration comprehensive audit (columns + PKs + UQs + Indexes + FKs)
  const [postCols] = await connection.query(
    `SELECT TABLE_NAME, COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN (${placeholders})`,
    [dbName, ...PROJECT_TABLES]
  );
  const postByTable = {};
  for (const t of PROJECT_TABLES) postByTable[t] = new Set();
  for (const row of postCols) {
    if (postByTable[row.TABLE_NAME]) {
      postByTable[row.TABLE_NAME].add(row.COLUMN_NAME);
    }
  }

  const stillMissing = [];
  for (const table of PROJECT_TABLES) {
    for (const col of REQUIRED_SCHEMA_SPEC[table]) {
      if (!postByTable[table].has(col.name)) {
        stillMissing.push(`${table}.${col.name}`);
      }
    }
  }
  if (stillMissing.length > 0) {
    throw new Error(`Post-migration column verification failed. Missing: ${stillMissing.join(', ')}`);
  }

  const postStats = await readProjectStatistics(connection, dbName);
  const postFks = await readProjectForeignKeys(connection, dbName);
  const residualCascade = postFks.filter((f) => f.deleteRule === 'CASCADE');
  if (residualCascade.length > 0) {
    throw new Error(
      `Post-migration FK verification failed: CASCADE rule remains on ${residualCascade.map((f) => `${f.tableName}.${f.constraintName}`).join(', ')}`
    );
  }

  for (const table of PROJECT_TABLES) {
    const spec = REQUIRED_CONSTRAINTS_SPEC[table];
    const tblStats = postStats[table] || {};
    const existingIndexes = Object.entries(tblStats);

    if (spec.primaryKey.length > 0 && (!tblStats.PRIMARY || !sameColumns(tblStats.PRIMARY.columns, spec.primaryKey))) {
      throw new Error(`Post-migration verification failed: missing PRIMARY KEY on '${table}'.`);
    }
    for (const uq of spec.uniqueKeys) {
      if (!existingIndexes.some(([, idx]) => idx.nonUnique === 0 && sameColumns(idx.columns, uq.columns))) {
        throw new Error(`Post-migration verification failed: missing UNIQUE (${uq.columns.join(', ')}) on '${table}'.`);
      }
    }
    for (const idxSpec of spec.indexes) {
      if (!existingIndexes.some(([, idx]) => prefixColumnsMatch(idx.columns, idxSpec.columns))) {
        throw new Error(`Post-migration verification failed: missing INDEX '${idxSpec.name}' on '${table}'.`);
      }
    }
    for (const fkSpec of spec.foreignKeys) {
      if (
        !postFks.some(
          (f) =>
            f.tableName === table &&
            f.referencedTable.toLowerCase() === fkSpec.refTable.toLowerCase() &&
            sameColumns(f.columns, fkSpec.columns)
        )
      ) {
        throw new Error(`Post-migration verification failed: missing FOREIGN KEY '${fkSpec.name}' on '${table}'.`);
      }
    }
  }

  return {
    verifiedTables: PROJECT_TABLES.length,
    addedColumns,
    enforcedColumns,
    upgradedForeignKeys,
    skippedOrFailedForeignKeys,
    addedConstraints,
  };
}
