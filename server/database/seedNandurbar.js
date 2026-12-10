// SevaGap Explicitly Controlled Nandurbar Dataset Seed & Verification Script
// Reads exclusively from server/data/processed/ and verifies DB counts INSIDE the transaction
// BEFORE committing.
//
// EXACT REPLACEMENT & CASCADE-SAFETY SCOPE (`--confirm-replace-dataset`):
// 1. Parent `districts` ('nandurbar') and `talukas` (6 Nandurbar talukas) are UPSERTED
//    (ON DUPLICATE KEY UPDATE) after verifying the 'nandurbar' identity — never blindly deleted.
// 2. Child dataset tables delete ONLY rows matching:
//      (district_id = 'nandurbar' AND data_status IN ('AUDITED_PROCESSED', 'PLACEHOLDER'))
//      OR data_status = 'PLACEHOLDER'
//    Any row with custom `data_status` (e.g. 'USER_CUSTOM' or non-placeholder records for
//    other districts) is preserved untouched.
// 3. Legacy `PLACEHOLDER` parent districts (other than 'nandurbar') are removed ONLY if they
//    have zero remaining child rows across all child tables (preserving custom child records
//    even when upgrading from an older ON DELETE CASCADE schema).
// 4. Source-vs-Database count verification executes BEFORE conn.commit(); any mismatch
//    triggers immediate conn.rollback().
import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { readCsvFile } from '../utils/csvParser.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const PROCESSED_DIR = path.join(__dirname, '../data/processed');
const CONFIRM_FLAG = '--confirm-replace-dataset';

const {
  DB_HOST = 'localhost',
  DB_PORT = 3306,
  DB_USER = 'root',
  DB_PASSWORD = '',
  DB_NAME = 'sevagap_db',
} = process.env;

function toBool(val) {
  return val === true || String(val).toLowerCase() === 'true' || val === 1 || val === '1';
}

export function loadProcessedSources() {
  const bundle = JSON.parse(
    fs.readFileSync(path.join(PROCESSED_DIR, 'SevaGap_Backend_Frontend_Handoff_Bundle_AUDITED.json'), 'utf-8')
  );
  const eduSummaryRows = readCsvFile(path.join(PROCESSED_DIR, 'Nandurbar_Education_Facility_Summary_By_Taluka.csv'));
  const healthcareValidatedRows = readCsvFile(path.join(PROCESSED_DIR, 'Nandurbar_Healthcare_Validated.csv'));
  const healthcareProximityRows = readCsvFile(path.join(PROCESSED_DIR, 'Nandurbar_Healthcare_Road_Proximity_AUDITED.csv'));
  const waterDistrictRows = readCsvFile(path.join(PROCESSED_DIR, 'SevaGap_Water_FHTC_District_Cleaned.csv'));
  const roadCategoryRows = readCsvFile(path.join(PROCESSED_DIR, 'Nandurbar_Road_Length_Summary_By_Category.csv'));
  const roadSurfaceRows = readCsvFile(path.join(PROCESSED_DIR, 'Nandurbar_Road_Surface_Summary.csv'));

  const nandurbarWater = waterDistrictRows.find(
    (r) => r.district && r.district.toLowerCase() === 'nandurbar'
  );

  return {
    bundle,
    eduSummaryRows,
    healthcareValidatedRows,
    healthcareProximityRows,
    nandurbarWater,
    roadCategoryRows,
    roadSurfaceRows,
  };
}

const CHILD_TABLES = [
  'road_surface_summary',
  'road_network_summary',
  'water_coverage_buckets',
  'water_data',
  'healthcare_facilities',
  'healthcare_data',
  'education_data',
  'villages',
];

export async function seedNandurbarDatabase({
  existingConnection = null,
  confirmReplaceDataset = false,
} = {}) {
  if (!confirmReplaceDataset) {
    throw new Error(
      `Controlled seeding aborted: pass '${CONFIRM_FLAG}' to explicitly replace managed Nandurbar/PLACEHOLDER dataset records. No rows were modified.`
    );
  }

  const sources = loadProcessedSources();
  const {
    bundle,
    eduSummaryRows,
    healthcareValidatedRows,
    healthcareProximityRows,
    nandurbarWater,
    roadCategoryRows,
    roadSurfaceRows,
  } = sources;

  const ownConnection = !existingConnection;
  const conn =
    existingConnection ||
    (await mysql.createConnection({
      host: DB_HOST,
      port: Number(DB_PORT),
      user: DB_USER,
      password: DB_PASSWORD,
      database: DB_NAME,
    }));

  try {
    await conn.changeUser({ database: DB_NAME });
    await conn.beginTransaction();

    // Step 0: Verify identity of any existing 'nandurbar' row before updating it
    const [existingNdb] = await conn.query(
      "SELECT district_id, district_name FROM districts WHERE district_id = 'nandurbar'"
    );
    if (existingNdb.length > 0) {
      const name = String(existingNdb[0].district_name || '').trim().toLowerCase();
      if (name && name !== 'nandurbar') {
        throw new Error(
          `Identity check failed: existing row with district_id='nandurbar' has unexpected district_name='${existingNdb[0].district_name}'. Aborting.`
        );
      }
    }

    // Step 1: Scoped child-table replacement (preserves any custom/non-managed data_status rows)
    for (const table of CHILD_TABLES) {
      await conn.query(
        `DELETE FROM \`${table}\`
         WHERE (district_id = 'nandurbar' AND data_status IN ('AUDITED_PROCESSED', 'PLACEHOLDER'))
            OR data_status = 'PLACEHOLDER'`
      );
    }

    // Remove legacy PLACEHOLDER talukas only if they no longer own any village rows
    await conn.query(
      `DELETE FROM talukas
       WHERE data_status = 'PLACEHOLDER'
         AND district_id != 'nandurbar'
         AND NOT EXISTS (SELECT 1 FROM villages v WHERE v.taluka_id = talukas.taluka_id)`
    );

    // Step 2: UPSERT Nandurbar District (LGD 486) — never deletes parent row or triggers cascades
    await conn.query(
      `INSERT INTO districts (
        district_id, district_name, district_code, lgd_code, division,
        region_type, population, taluka_count, village_count, data_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        district_name = VALUES(district_name),
        district_code = VALUES(district_code),
        lgd_code = VALUES(lgd_code),
        division = VALUES(division),
        region_type = VALUES(region_type),
        population = VALUES(population),
        taluka_count = VALUES(taluka_count),
        village_count = VALUES(village_count),
        data_status = VALUES(data_status)`,
      [
        'nandurbar',
        'Nandurbar',
        'MH-ND',
        486,
        'Nashik',
        'Tribal / Rural Dominant (6 Talukas, 955 Villages)',
        'Census 2011 Baseline Only',
        bundle.six_taluka_master_features.length,
        bundle.village_education_summary.length,
        'AUDITED_PROCESSED',
      ]
    );

    // Step 3: UPSERT all 6 Talukas (never deletes taluka parent rows)
    for (const t of bundle.six_taluka_master_features) {
      const eduFac = eduSummaryRows.find(
        (r) => r.taluka_name.toLowerCase() === t.taluka.toLowerCase()
      );
      const villageMatch = bundle.village_education_summary.find(
        (v) => v.taluka_name.toLowerCase() === t.taluka.toLowerCase()
      );
      await conn.query(
        `INSERT INTO talukas (
          taluka_id, district_id, taluka_name, subdistrict_code,
          total_villages, villages_with_matched_school, villages_without_matched_school,
          village_matched_schools, total_schools,
          electricity_available, electricity_not_available, electricity_not_functional,
          electricity_gap_count, electricity_gap_pct,
          road_gap_count, road_gap_pct,
          ramps_gap_count, ramps_gap_pct,
          library_gap_count, library_gap_pct,
          playground_gap_count, playground_gap_pct,
          internet_gap_count, internet_gap_pct,
          packaged_water_gap_count, packaged_water_gap_pct,
          unmatched_village_pct, unmatched_village_pct_minmax,
          electricity_gap_pct_minmax, internet_gap_pct_minmax, road_gap_pct_minmax,
          mean_measured_gap_index_0_to_1, relative_rank_1_highest_gap, intervention_priority_tier,
          total_households_phase_1, total_coverage_phase_1, phase_1_coverage_pct, phase_1_uncovered_households,
          total_households_phase_2, ihhl_reported_phase_2, self_funded_ihhl,
          total_households_incl_self_funded, coverage_incl_self_funded, combined_total_difference, phase_2_coverage_pct,
          data_source, data_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          district_id = VALUES(district_id),
          taluka_name = VALUES(taluka_name),
          subdistrict_code = VALUES(subdistrict_code),
          total_villages = VALUES(total_villages),
          villages_with_matched_school = VALUES(villages_with_matched_school),
          villages_without_matched_school = VALUES(villages_without_matched_school),
          village_matched_schools = VALUES(village_matched_schools),
          total_schools = VALUES(total_schools),
          electricity_available = VALUES(electricity_available),
          electricity_not_available = VALUES(electricity_not_available),
          electricity_not_functional = VALUES(electricity_not_functional),
          electricity_gap_count = VALUES(electricity_gap_count),
          electricity_gap_pct = VALUES(electricity_gap_pct),
          road_gap_count = VALUES(road_gap_count),
          road_gap_pct = VALUES(road_gap_pct),
          ramps_gap_count = VALUES(ramps_gap_count),
          ramps_gap_pct = VALUES(ramps_gap_pct),
          library_gap_count = VALUES(library_gap_count),
          library_gap_pct = VALUES(library_gap_pct),
          playground_gap_count = VALUES(playground_gap_count),
          playground_gap_pct = VALUES(playground_gap_pct),
          internet_gap_count = VALUES(internet_gap_count),
          internet_gap_pct = VALUES(internet_gap_pct),
          packaged_water_gap_count = VALUES(packaged_water_gap_count),
          packaged_water_gap_pct = VALUES(packaged_water_gap_pct),
          unmatched_village_pct = VALUES(unmatched_village_pct),
          unmatched_village_pct_minmax = VALUES(unmatched_village_pct_minmax),
          electricity_gap_pct_minmax = VALUES(electricity_gap_pct_minmax),
          internet_gap_pct_minmax = VALUES(internet_gap_pct_minmax),
          road_gap_pct_minmax = VALUES(road_gap_pct_minmax),
          mean_measured_gap_index_0_to_1 = VALUES(mean_measured_gap_index_0_to_1),
          relative_rank_1_highest_gap = VALUES(relative_rank_1_highest_gap),
          intervention_priority_tier = VALUES(intervention_priority_tier),
          total_households_phase_1 = VALUES(total_households_phase_1),
          total_coverage_phase_1 = VALUES(total_coverage_phase_1),
          phase_1_coverage_pct = VALUES(phase_1_coverage_pct),
          phase_1_uncovered_households = VALUES(phase_1_uncovered_households),
          total_households_phase_2 = VALUES(total_households_phase_2),
          ihhl_reported_phase_2 = VALUES(ihhl_reported_phase_2),
          self_funded_ihhl = VALUES(self_funded_ihhl),
          total_households_incl_self_funded = VALUES(total_households_incl_self_funded),
          coverage_incl_self_funded = VALUES(coverage_incl_self_funded),
          combined_total_difference = VALUES(combined_total_difference),
          phase_2_coverage_pct = VALUES(phase_2_coverage_pct),
          data_source = VALUES(data_source),
          data_status = VALUES(data_status)`,
        [
          t.taluka.toLowerCase(),
          'nandurbar',
          t.taluka,
          villageMatch ? Number(villageMatch.subdistrictcode) : null,
          t.total_villages,
          t.villages_with_matched_school,
          t.villages_without_matched_school,
          t.village_matched_schools,
          t.total_schools,
          eduFac ? Number(eduFac.electricity_available) : 0,
          eduFac ? Number(eduFac.electricity_not_available) : 0,
          eduFac ? Number(eduFac.electricity_not_functional) : 0,
          t.electricity_gap_count,
          t.electricity_gap_pct,
          t.road_gap_count,
          t.road_gap_pct,
          t.ramps_gap_count,
          t.ramps_gap_pct,
          t.library_gap_count,
          t.library_gap_pct,
          t.playground_gap_count,
          t.playground_gap_pct,
          t.internet_gap_count,
          t.internet_gap_pct,
          t.packaged_water_gap_count,
          t.packaged_water_gap_pct,
          t.unmatched_village_pct,
          t.unmatched_village_pct_minmax,
          t.electricity_gap_pct_minmax,
          t.internet_gap_pct_minmax,
          t.road_gap_pct_minmax,
          t.mean_measured_gap_index_0_to_1,
          t.relative_rank_1_highest_gap,
          t.intervention_priority_tier,
          Math.round(t.Total_Households_Phase_I),
          Math.round(t.Total_Coverage_Phase_I),
          t.Phase_I_Coverage_Percentage,
          Math.round(t.Phase_I_Uncovered_Households),
          Math.round(t.Total_Households_Phase_II),
          Math.round(t.IHHL_Reported_Phase_II),
          Math.round(t.Self_Funded_IHHL),
          Math.round(t.Total_Households_Including_Self_Funded),
          Math.round(t.Coverage_Including_Self_Funded),
          Math.round(t.Combined_Total_Difference),
          t.Phase_II_Coverage_Percentage,
          'UDISE+ & SBM-G Audited Datasets',
          'AUDITED_PROCESSED',
        ]
      );
    }

    // Step 4: Batch-insert all 955 Villages
    const villageValues = bundle.village_education_summary.map((v) => [
      Number(v.villagecode),
      'nandurbar',
      String(v.taluka_name).toLowerCase(),
      Number(v.subdistrictcode),
      v.taluka_name,
      v.villagenameenglish,
      v.villagelocalname,
      Number(v.matched_school_count),
      String(v.rural_urban_modes || ''),
      toBool(v.has_matched_school_record) ? 1 : 0,
      'AUDITED_PROCESSED',
    ]);

    const chunkSize = 250;
    for (let i = 0; i < villageValues.length; i += chunkSize) {
      const chunk = villageValues.slice(i, i + chunkSize);
      await conn.query(
        `INSERT INTO villages (
          village_code, district_id, taluka_id, subdistrict_code, taluka_name,
          village_name_english, village_name_local, matched_school_count,
          rural_urban_modes, has_matched_school_record, data_status
        ) VALUES ?`,
        [chunk]
      );
    }

    // Step 5: Insert District Education Summary
    const totalSchools = bundle.six_taluka_master_features.reduce((s, t) => s + t.total_schools, 0);
    const ruralMatchedSchools = bundle.six_taluka_master_features.reduce((s, t) => s + t.village_matched_schools, 0);
    const urbanUnmatchedSchools = totalSchools - ruralMatchedSchools;
    const totalVillages = bundle.six_taluka_master_features.reduce((s, t) => s + t.total_villages, 0);
    const villagesWithMatched = bundle.six_taluka_master_features.reduce((s, t) => s + t.villages_with_matched_school, 0);
    const villagesWithoutMatched = bundle.six_taluka_master_features.reduce((s, t) => s + t.villages_without_matched_school, 0);
    const totalElecAvail = eduSummaryRows.reduce((s, r) => s + Number(r.electricity_available), 0);
    const totalInternetAvail = eduSummaryRows.reduce((s, r) => s + Number(r.internet_available), 0);
    const totalRoadAvail = eduSummaryRows.reduce((s, r) => s + Number(r.all_weather_road), 0);

    await conn.query(
      `INSERT INTO education_data (
        district_id, academic_year, total_schools, rural_matched_schools, urban_unmatched_schools,
        total_villages, villages_with_matched_school, villages_without_matched_school,
        school_electrification_rate, internet_availability_rate, all_weather_road_rate,
        data_source, data_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'nandurbar',
        '2025-26',
        totalSchools,
        ruralMatchedSchools,
        urbanUnmatchedSchools,
        totalVillages,
        villagesWithMatched,
        villagesWithoutMatched,
        Number(((totalElecAvail / totalSchools) * 100).toFixed(2)),
        Number(((totalInternetAvail / totalSchools) * 100).toFixed(2)),
        Number(((totalRoadAvail / totalSchools) * 100).toFixed(2)),
        'UDISE+ 2025-26 (Nandurbar_Education_Cleaned.csv)',
        'AUDITED_PROCESSED',
      ]
    );

    // Step 6: Insert District Healthcare Summary & 16 Facilities
    const mappedFacilities = healthcareValidatedRows.filter((r) => toBool(r.has_coordinates));
    await conn.query(
      `INSERT INTO healthcare_data (
        district_id, reporting_year, total_records, mapped_coordinates_count,
        missing_coordinates_count, taluka_assigned_records, coordinate_availability_pct,
        data_source, data_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'nandurbar',
        'Audited 2026',
        healthcareValidatedRows.length,
        mappedFacilities.length,
        healthcareValidatedRows.length - mappedFacilities.length,
        0,
        Number(((mappedFacilities.length / healthcareValidatedRows.length) * 100).toFixed(2)),
        'hospital_directory.csv (Nandurbar Audited)',
        'AUDITED_PROCESSED',
      ]
    );

    for (const h of healthcareValidatedRows) {
      const prox = healthcareProximityRows.find(
        (p) => p.Hospital_Name.toLowerCase() === h.Hospital_Name.toLowerCase()
      );
      const hasCoords = toBool(h.has_coordinates);
      await conn.query(
        `INSERT INTO healthcare_facilities (
          sr_no, district_id, hospital_name, address_line, pincode,
          provisional_location, audited_provisional_location, classification_review_status,
          latitude, longitude, has_coordinates, coordinate_review_flag,
          approx_nearest_road_km, nearest_road_class, data_source, data_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          Number(h.Sr_No),
          'nandurbar',
          h.Hospital_Name,
          h.Address_Original_First_Line || h.Location || '',
          String(h.Pincode || ''),
          prox ? prox.provisional_location : h.Town || 'District Directory',
          prox ? prox.audited_provisional_location : 'Unmapped Address Text',
          prox ? prox.classification_review_status : h.coordinate_review_flag,
          hasCoords && h.latitude ? Number(h.latitude) : null,
          hasCoords && h.longitude ? Number(h.longitude) : null,
          hasCoords ? 1 : 0,
          h.coordinate_review_flag,
          prox && prox.approx_nearest_road_km ? Number(prox.approx_nearest_road_km) : null,
          prox ? prox.nearest_road_class : null,
          'hospital_directory.csv (Nandurbar Audited)',
          'AUDITED_PROCESSED',
        ]
      );
    }

    // Step 7: Insert Drinking Water Summary & 6 Coverage Buckets
    const waterBuckets = [
      {
        key: '0',
        label: '0% Coverage',
        hab: Number(nandurbarWater.coverage_0_habitations),
        hh: Number(nandurbarWater.coverage_0_households),
        conn: Number(nandurbarWater.coverage_0_connections),
        order: 1,
      },
      {
        key: '0_25',
        label: '0–25% Coverage',
        hab: Number(nandurbarWater.coverage_0_25_habitations),
        hh: Number(nandurbarWater.coverage_0_25_households),
        conn: Number(nandurbarWater.coverage_0_25_connections),
        order: 2,
      },
      {
        key: '25_50',
        label: '25–50% Coverage',
        hab: Number(nandurbarWater.coverage_25_50_habitations),
        hh: Number(nandurbarWater.coverage_25_50_households),
        conn: Number(nandurbarWater.coverage_25_50_connections),
        order: 3,
      },
      {
        key: '50_75',
        label: '50–75% Coverage',
        hab: Number(nandurbarWater.coverage_50_75_habitations),
        hh: Number(nandurbarWater.coverage_50_75_households),
        conn: Number(nandurbarWater.coverage_50_75_connections),
        order: 4,
      },
      {
        key: '75_100',
        label: '75–100% Coverage',
        hab: Number(nandurbarWater.coverage_75_100_habitations),
        hh: Number(nandurbarWater.coverage_75_100_households),
        conn: Number(nandurbarWater.coverage_75_100_connections),
        order: 5,
      },
      {
        key: '100',
        label: '100% Coverage',
        hab: Number(nandurbarWater.coverage_100_habitations),
        hh: Number(nandurbarWater.coverage_100_households),
        conn: Number(nandurbarWater.coverage_100_connections),
        order: 6,
      },
    ];

    const totalWaterHH = waterBuckets.reduce((s, b) => s + b.hh, 0);
    const totalWaterConn = waterBuckets.reduce((s, b) => s + b.conn, 0);
    const categorizedHab = waterBuckets.reduce((s, b) => s + b.hab, 0);

    await conn.query(
      `INSERT INTO water_data (
        district_id, reporting_year, total_habitations, non_pws_habitations,
        categorized_habitations, total_households, total_reported_connections,
        fhtc_coverage_rate, granularity_note, data_source, data_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'nandurbar',
        '2026-10-18 Snapshot',
        Number(nandurbarWater.total_habitations),
        Number(nandurbarWater.non_pws_habitations),
        categorizedHab,
        totalWaterHH,
        totalWaterConn,
        Number(((totalWaterConn / totalWaterHH) * 100).toFixed(2)),
        'District-level summary only (no taluka or village split)',
        'Jal Jeevan Mission (SevaGap_Water_FHTC_District_Cleaned.csv)',
        'AUDITED_PROCESSED',
      ]
    );

    for (const b of waterBuckets) {
      await conn.query(
        `INSERT INTO water_coverage_buckets (
          district_id, bucket_key, bucket_label, habitations, households, connections, sort_order, data_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        ['nandurbar', b.key, b.label, b.hab, b.hh, b.conn, b.order, 'AUDITED_PROCESSED']
      );
    }

    // Step 8: Insert Road Network Category & Surface Summaries
    for (const r of roadCategoryRows) {
      await conn.query(
        `INSERT INTO road_network_summary (
          district_id, road_class, road_segment_count, total_length_km, average_length_km, data_source, data_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          'nandurbar',
          r.road_class,
          Number(r.Road_Segment_Count),
          Number(r.Total_Length_KM),
          Number(r.Average_Length_KM),
          'OpenStreetMap (Nandurbar_Road_Length_Summary_By_Category.csv)',
          'AUDITED_PROCESSED',
        ]
      );
    }

    for (const s of roadSurfaceRows) {
      await conn.query(
        `INSERT INTO road_surface_summary (
          district_id, surface_category, road_segment_count, percentage, data_status
        ) VALUES (?, ?, ?, ?, ?)`,
        ['nandurbar', s.Surface_Category, Number(s.Road_Segment_Count), Number(s.Percentage), 'AUDITED_PROCESSED']
      );
    }

    // Step 9: Safely clean up orphan legacy PLACEHOLDER districts (only if 0 remaining child rows exist)
    const [orphanCandidates] = await conn.query(
      "SELECT district_id FROM districts WHERE data_status = 'PLACEHOLDER' AND district_id != 'nandurbar'"
    );
    for (const cand of orphanCandidates) {
      let hasProtectedChildren = false;
      for (const childTbl of [...CHILD_TABLES, 'talukas']) {
        const [[childCnt]] = await conn.query(
          `SELECT COUNT(*) AS c FROM \`${childTbl}\` WHERE district_id = ?`,
          [cand.district_id]
        );
        if (Number(childCnt.c) > 0) {
          hasProtectedChildren = true;
          break;
        }
      }
      if (!hasProtectedChildren) {
        await conn.query(
          "DELETE FROM districts WHERE district_id = ? AND data_status = 'PLACEHOLDER'",
          [cand.district_id]
        );
      }
    }

    // Step 10: Validate Nandurbar DB record counts STRICTLY BEFORE committing!
    const expected = {
      districts: 1,
      talukas: bundle.six_taluka_master_features.length,
      villages: bundle.village_education_summary.length,
      education_data: 1,
      healthcare_data: 1,
      healthcare_facilities: healthcareValidatedRows.length,
      healthcare_mapped: mappedFacilities.length,
      water_data: 1,
      water_coverage_buckets: 6,
      road_network_summary: roadCategoryRows.length,
      road_surface_summary: roadSurfaceRows.length,
    };

    const [[dbDist]] = await conn.query("SELECT COUNT(*) AS c FROM districts WHERE district_id = 'nandurbar' AND lgd_code = 486 AND data_status = 'AUDITED_PROCESSED'");
    const [[dbTal]] = await conn.query("SELECT COUNT(*) AS c FROM talukas WHERE district_id = 'nandurbar' AND data_status = 'AUDITED_PROCESSED'");
    const [[dbVil]] = await conn.query("SELECT COUNT(*) AS c FROM villages WHERE district_id = 'nandurbar' AND data_status = 'AUDITED_PROCESSED'");
    const [[dbEdu]] = await conn.query("SELECT COUNT(*) AS c FROM education_data WHERE district_id = 'nandurbar' AND data_status = 'AUDITED_PROCESSED'");
    const [[dbHlt]] = await conn.query("SELECT COUNT(*) AS c FROM healthcare_data WHERE district_id = 'nandurbar' AND data_status = 'AUDITED_PROCESSED'");
    const [[dbHFac]] = await conn.query("SELECT COUNT(*) AS c FROM healthcare_facilities WHERE district_id = 'nandurbar' AND data_status = 'AUDITED_PROCESSED'");
    const [[dbHMap]] = await conn.query("SELECT COUNT(*) AS c FROM healthcare_facilities WHERE district_id = 'nandurbar' AND has_coordinates = 1 AND data_status = 'AUDITED_PROCESSED'");
    const [[dbWat]] = await conn.query("SELECT COUNT(*) AS c FROM water_data WHERE district_id = 'nandurbar' AND data_status = 'AUDITED_PROCESSED'");
    const [[dbWBuc]] = await conn.query("SELECT COUNT(*) AS c FROM water_coverage_buckets WHERE district_id = 'nandurbar' AND data_status = 'AUDITED_PROCESSED'");
    const [[dbRoad]] = await conn.query("SELECT COUNT(*) AS c FROM road_network_summary WHERE district_id = 'nandurbar' AND data_status = 'AUDITED_PROCESSED'");
    const [[dbSurf]] = await conn.query("SELECT COUNT(*) AS c FROM road_surface_summary WHERE district_id = 'nandurbar' AND data_status = 'AUDITED_PROCESSED'");

    const actual = {
      districts: Number(dbDist.c),
      talukas: Number(dbTal.c),
      villages: Number(dbVil.c),
      education_data: Number(dbEdu.c),
      healthcare_data: Number(dbHlt.c),
      healthcare_facilities: Number(dbHFac.c),
      healthcare_mapped: Number(dbHMap.c),
      water_data: Number(dbWat.c),
      water_coverage_buckets: Number(dbWBuc.c),
      road_network_summary: Number(dbRoad.c),
      road_surface_summary: Number(dbSurf.c),
    };

    console.log('[SevaGap DB] Pre-Commit Source-vs-Database Record Count Verification (Nandurbar):');
    let mismatch = false;
    for (const key of Object.keys(expected)) {
      const ok = expected[key] === actual[key];
      if (!ok) mismatch = true;
      console.log(`  - ${key}: expected=${expected[key]}, actual=${actual[key]} [${ok ? 'MATCH' : 'MISMATCH'}]`);
    }

    if (mismatch) {
      throw new Error('Pre-commit verification failed against source datasets; rolling back transaction.');
    }

    // Step 11: Commit ONLY after every verification check passes!
    await conn.commit();
    return actual;
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    if (ownConnection) {
      await conn.end();
    }
  }
}

const isDirectExecution = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirectExecution) {
  const hasConfirm = process.argv.includes(CONFIRM_FLAG);
  if (!hasConfirm) {
    console.warn('\n======================================================================');
    console.warn('  CONTROLLED DATABASE SEEDING — EXPLICIT CONFIRMATION REQUIRED');
    console.warn('======================================================================');
    console.warn('Running the seed script will REPLACE managed SevaGap dataset records:');
    console.warn("  - Child tables: rows matching (district_id = 'nandurbar' AND");
    console.warn("    data_status IN ('AUDITED_PROCESSED', 'PLACEHOLDER')) OR data_status = 'PLACEHOLDER'");
    console.warn("  - Parent districts/talukas: UPSERTed for Nandurbar; orphan PLACEHOLDER");
    console.warn('    districts are removed ONLY if zero child rows reference them.');
    console.warn('  - Custom non-placeholder user rows remain preserved.');
    console.warn('\nNo database changes were executed. To proceed intentionally, run:');
    console.warn(`  npm run db:seed -- ${CONFIRM_FLAG}\n`);
    process.exit(1);
  }

  seedNandurbarDatabase({ confirmReplaceDataset: true })
    .then(() => {
      console.log('[SevaGap DB] Nandurbar audited seed verified and committed successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[SevaGap DB Seed Error]', err.message);
      process.exit(1);
    });
}
