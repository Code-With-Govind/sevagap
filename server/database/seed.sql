-- ========================================================
-- SevaGap Nandurbar District Baseline SQL Seed
-- Database: sevagap_db
--
-- EXACT REPLACEMENT & CASCADE-SAFETY SCOPE:
-- 1. First run non-destructive schema & full 10-table column/FK migration:
--      cd server && npm run db:init
--    * Uses neutral nullable/zero/'UNKNOWN' defaults (legacy rows are never
--      falsely populated with Nandurbar figures).
--    * Upgrades any legacy ON DELETE CASCADE foreign keys to ON DELETE RESTRICT.
-- 2. Then run explicitly controlled dataset seeding:
--      cd server && npm run db:seed -- --confirm-replace-dataset
--    * UPSERTs only the verified 'nandurbar' district (LGD 486) and 6 talukas.
--    * Replaces ONLY managed child rows where:
--        (district_id = 'nandurbar' AND data_status IN ('AUDITED_PROCESSED', 'PLACEHOLDER'))
--        OR data_status = 'PLACEHOLDER'
--    * Orphan PLACEHOLDER districts (excluding 'nandurbar') are removed only when
--      0 child rows reference them, protecting any custom user child records.
--    * Verifies all source-vs-DB counts BEFORE executing COMMIT (rolls back on mismatch).
-- ========================================================

USE sevagap_db;

INSERT INTO districts (
  district_id,
  district_name,
  district_code,
  lgd_code,
  division,
  region_type,
  population,
  taluka_count,
  village_count,
  data_status
) VALUES (
  'nandurbar',
  'Nandurbar',
  'MH-ND',
  486,
  'Nashik',
  'Tribal / Rural Dominant (6 Talukas, 955 Villages)',
  'Census 2011 Baseline Only',
  6,
  955,
  'AUDITED_PROCESSED'
)
ON DUPLICATE KEY UPDATE
  district_name = VALUES(district_name),
  lgd_code = VALUES(lgd_code),
  taluka_count = VALUES(taluka_count),
  village_count = VALUES(village_count),
  data_status = VALUES(data_status);
