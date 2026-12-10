// Audited Nandurbar Processed Data Store
// Loads the verified CSV and JSON datasets directly from server/data/processed/.
// Zero multi-district placeholder records exist in this store.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { readCsvFile } from '../utils/csvParser.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROCESSED_DIR = path.join(__dirname, '../data/processed');

function toBool(val) {
  return val === true || String(val).toLowerCase() === 'true' || val === 1 || val === '1';
}

const bundle = JSON.parse(
  fs.readFileSync(path.join(PROCESSED_DIR, 'SevaGap_Backend_Frontend_Handoff_Bundle_AUDITED.json'), 'utf-8')
);
const eduSummaryRows = readCsvFile(path.join(PROCESSED_DIR, 'Nandurbar_Education_Facility_Summary_By_Taluka.csv'));
const healthcareValidatedRows = readCsvFile(path.join(PROCESSED_DIR, 'Nandurbar_Healthcare_Validated.csv'));
const healthcareProximityRows = readCsvFile(path.join(PROCESSED_DIR, 'Nandurbar_Healthcare_Road_Proximity_AUDITED.csv'));
const healthcareQualityRows = readCsvFile(path.join(PROCESSED_DIR, 'Nandurbar_Healthcare_Data_Quality_Summary.csv'));
const waterDistrictRows = readCsvFile(path.join(PROCESSED_DIR, 'SevaGap_Water_FHTC_District_Cleaned.csv'));
const roadCategoryRows = readCsvFile(path.join(PROCESSED_DIR, 'Nandurbar_Road_Length_Summary_By_Category.csv'));
const roadSurfaceRows = readCsvFile(path.join(PROCESSED_DIR, 'Nandurbar_Road_Surface_Summary.csv'));

const nandurbarWaterRow = waterDistrictRows.find(
  (r) => r.district && r.district.toLowerCase() === 'nandurbar'
);

export const NANDURBAR_DISTRICT = {
  district_id: 'nandurbar',
  district_name: bundle.district || 'Nandurbar',
  district_code: 'MH-ND',
  lgd_code: bundle.lgd_code || 486,
  division: 'Nashik',
  region_type: 'Tribal / Rural Dominant (6 Talukas, 955 Villages)',
  population: 'Census 2011 Baseline Only',
  taluka_count: bundle.six_taluka_master_features.length,
  village_count: bundle.village_education_summary.length,
  data_status: 'AUDITED_PROCESSED',
};

export const NANDURBAR_TALUKAS = bundle.six_taluka_master_features
  .map((t) => {
    const eduFac = eduSummaryRows.find(
      (r) => r.taluka_name.toLowerCase() === t.taluka.toLowerCase()
    );
    const villageMatch = bundle.village_education_summary.find(
      (v) => v.taluka_name.toLowerCase() === t.taluka.toLowerCase()
    );
    return {
      taluka_id: t.taluka.toLowerCase(),
      district_id: 'nandurbar',
      taluka_name: t.taluka,
      subdistrict_code: villageMatch ? Number(villageMatch.subdistrictcode) : null,
      total_villages: t.total_villages,
      villages_with_matched_school: t.villages_with_matched_school,
      villages_without_matched_school: t.villages_without_matched_school,
      village_matched_schools: t.village_matched_schools,
      total_schools: t.total_schools,
      electricity_available: eduFac ? Number(eduFac.electricity_available) : 0,
      electricity_not_available: eduFac ? Number(eduFac.electricity_not_available) : 0,
      electricity_not_functional: eduFac ? Number(eduFac.electricity_not_functional) : 0,
      electricity_gap_count: t.electricity_gap_count,
      electricity_gap_pct: t.electricity_gap_pct,
      road_gap_count: t.road_gap_count,
      road_gap_pct: t.road_gap_pct,
      ramps_gap_count: t.ramps_gap_count,
      ramps_gap_pct: t.ramps_gap_pct,
      library_gap_count: t.library_gap_count,
      library_gap_pct: t.library_gap_pct,
      playground_gap_count: t.playground_gap_count,
      playground_gap_pct: t.playground_gap_pct,
      internet_gap_count: t.internet_gap_count,
      internet_gap_pct: t.internet_gap_pct,
      packaged_water_gap_count: t.packaged_water_gap_count,
      packaged_water_gap_pct: t.packaged_water_gap_pct,
      unmatched_village_pct: t.unmatched_village_pct,
      unmatched_village_pct_minmax: t.unmatched_village_pct_minmax,
      electricity_gap_pct_minmax: t.electricity_gap_pct_minmax,
      internet_gap_pct_minmax: t.internet_gap_pct_minmax,
      road_gap_pct_minmax: t.road_gap_pct_minmax,
      mean_measured_gap_index_0_to_1: t.mean_measured_gap_index_0_to_1,
      relative_rank_1_highest_gap: t.relative_rank_1_highest_gap,
      intervention_priority_tier: t.intervention_priority_tier,
      total_households_phase_1: Math.round(t.Total_Households_Phase_I),
      total_coverage_phase_1: Math.round(t.Total_Coverage_Phase_I),
      phase_1_coverage_pct: t.Phase_I_Coverage_Percentage,
      phase_1_uncovered_households: Math.round(t.Phase_I_Uncovered_Households),
      total_households_phase_2: Math.round(t.Total_Households_Phase_II),
      ihhl_reported_phase_2: Math.round(t.IHHL_Reported_Phase_II),
      self_funded_ihhl: Math.round(t.Self_Funded_IHHL),
      total_households_incl_self_funded: Math.round(t.Total_Households_Including_Self_Funded),
      coverage_incl_self_funded: Math.round(t.Coverage_Including_Self_Funded),
      combined_total_difference: Math.round(t.Combined_Total_Difference),
      phase_2_coverage_pct: t.Phase_II_Coverage_Percentage,
      healthcare_taluka_assigned_records: t.healthcare_taluka_assigned_records,
      water_granularity: t.water_granularity,
      sanitation_granularity: t.sanitation_granularity,
      education_granularity: t.education_granularity,
      transport_granularity: t.transport_granularity,
      population_data_vintage_note: t.population_data_vintage_note,
      data_status: 'AUDITED_PROCESSED',
    };
  })
  .sort((a, b) => a.relative_rank_1_highest_gap - b.relative_rank_1_highest_gap);

export const NANDURBAR_VILLAGES = bundle.village_education_summary.map((v) => ({
  village_code: Number(v.villagecode),
  district_id: 'nandurbar',
  taluka_id: String(v.taluka_name).toLowerCase(),
  subdistrict_code: Number(v.subdistrictcode),
  taluka_name: v.taluka_name,
  village_name_english: v.villagenameenglish,
  village_name_local: v.villagelocalname,
  matched_school_count: Number(v.matched_school_count),
  rural_urban_modes: String(v.rural_urban_modes || ''),
  has_matched_school_record: toBool(v.has_matched_school_record),
  data_status: 'AUDITED_PROCESSED',
}));

const totalSchools = NANDURBAR_TALUKAS.reduce((s, t) => s + t.total_schools, 0);
const ruralMatchedSchools = NANDURBAR_TALUKAS.reduce((s, t) => s + t.village_matched_schools, 0);
const urbanUnmatchedSchools = totalSchools - ruralMatchedSchools;
const totalVillages = NANDURBAR_TALUKAS.reduce((s, t) => s + t.total_villages, 0);
const villagesWithMatched = NANDURBAR_TALUKAS.reduce((s, t) => s + t.villages_with_matched_school, 0);
const villagesWithoutMatched = NANDURBAR_TALUKAS.reduce((s, t) => s + t.villages_without_matched_school, 0);
const totalElecAvail = eduSummaryRows.reduce((s, r) => s + Number(r.electricity_available), 0);
const totalInternetAvail = eduSummaryRows.reduce((s, r) => s + Number(r.internet_available), 0);
const totalRoadAvail = eduSummaryRows.reduce((s, r) => s + Number(r.all_weather_road), 0);

export const NANDURBAR_EDUCATION_DISTRICT = {
  district_id: 'nandurbar',
  district_name: 'Nandurbar',
  academic_year: '2025-26',
  total_schools: totalSchools,
  rural_matched_schools: ruralMatchedSchools,
  urban_unmatched_schools: urbanUnmatchedSchools,
  total_villages: totalVillages,
  villages_with_matched_school: villagesWithMatched,
  villages_without_matched_school: villagesWithoutMatched,
  unmatched_villages_pct: Number(((villagesWithoutMatched / totalVillages) * 100).toFixed(2)),
  school_electrification_rate: Number(((totalElecAvail / totalSchools) * 100).toFixed(2)),
  internet_availability_rate: Number(((totalInternetAvail / totalSchools) * 100).toFixed(2)),
  all_weather_road_rate: Number(((totalRoadAvail / totalSchools) * 100).toFixed(2)),
  data_source: 'UDISE+ 2025-26 (Nandurbar_Education_Cleaned.csv)',
  data_status: 'AUDITED_PROCESSED',
};

export const NANDURBAR_HEALTHCARE_FACILITIES = healthcareValidatedRows.map((h) => {
  const prox = healthcareProximityRows.find(
    (p) => p.Hospital_Name.toLowerCase() === h.Hospital_Name.toLowerCase()
  );
  const hasCoords = toBool(h.has_coordinates);
  return {
    sr_no: Number(h.Sr_No),
    district_id: 'nandurbar',
    hospital_name: h.Hospital_Name,
    address_line: h.Address_Original_First_Line || h.Location || '',
    pincode: String(h.Pincode || ''),
    provisional_location: prox ? prox.provisional_location : h.Town || 'District Directory',
    audited_provisional_location: prox ? prox.audited_provisional_location : 'Unmapped Address Text',
    classification_review_status: prox ? prox.classification_review_status : h.coordinate_review_flag,
    latitude: hasCoords && h.latitude ? Number(h.latitude) : null,
    longitude: hasCoords && h.longitude ? Number(h.longitude) : null,
    has_coordinates: hasCoords,
    coordinate_review_flag: h.coordinate_review_flag,
    approx_nearest_road_km: prox && prox.approx_nearest_road_km ? Number(prox.approx_nearest_road_km) : null,
    nearest_road_class: prox ? prox.nearest_road_class : null,
    data_source: 'hospital_directory.csv (Nandurbar Audited)',
    data_status: 'AUDITED_PROCESSED',
  };
});

export const NANDURBAR_MAPPED_HEALTHCARE_FACILITIES = NANDURBAR_HEALTHCARE_FACILITIES.filter(
  (f) => f.has_coordinates
);

export const NANDURBAR_HEALTHCARE_QUALITY = healthcareQualityRows.map((r) => ({
  metric: r.Metric,
  count: Number(r.Count),
  percentage: Number(r.Percentage),
}));

export const NANDURBAR_HEALTHCARE_DISTRICT = {
  district_id: 'nandurbar',
  district_name: 'Nandurbar',
  reporting_year: 'Audited 2026',
  total_records: NANDURBAR_HEALTHCARE_FACILITIES.length,
  mapped_coordinates_count: NANDURBAR_MAPPED_HEALTHCARE_FACILITIES.length,
  missing_coordinates_count: NANDURBAR_HEALTHCARE_FACILITIES.length - NANDURBAR_MAPPED_HEALTHCARE_FACILITIES.length,
  taluka_assigned_records: 0,
  coordinate_availability_pct: Number(
    ((NANDURBAR_MAPPED_HEALTHCARE_FACILITIES.length / NANDURBAR_HEALTHCARE_FACILITIES.length) * 100).toFixed(2)
  ),
  data_source: 'hospital_directory.csv (Nandurbar Audited)',
  data_status: 'AUDITED_PROCESSED',
};

export const NANDURBAR_WATER_BUCKETS = [
  {
    bucket_key: '0',
    bucket_label: '0% Coverage',
    habitations: Number(nandurbarWaterRow.coverage_0_habitations),
    households: Number(nandurbarWaterRow.coverage_0_households),
    connections: Number(nandurbarWaterRow.coverage_0_connections),
    sort_order: 1,
  },
  {
    bucket_key: '0_25',
    bucket_label: '0–25% Coverage',
    habitations: Number(nandurbarWaterRow.coverage_0_25_habitations),
    households: Number(nandurbarWaterRow.coverage_0_25_households),
    connections: Number(nandurbarWaterRow.coverage_0_25_connections),
    sort_order: 2,
  },
  {
    bucket_key: '25_50',
    bucket_label: '25–50% Coverage',
    habitations: Number(nandurbarWaterRow.coverage_25_50_habitations),
    households: Number(nandurbarWaterRow.coverage_25_50_households),
    connections: Number(nandurbarWaterRow.coverage_25_50_connections),
    sort_order: 3,
  },
  {
    bucket_key: '50_75',
    bucket_label: '50–75% Coverage',
    habitations: Number(nandurbarWaterRow.coverage_50_75_habitations),
    households: Number(nandurbarWaterRow.coverage_50_75_households),
    connections: Number(nandurbarWaterRow.coverage_50_75_connections),
    sort_order: 4,
  },
  {
    bucket_key: '75_100',
    bucket_label: '75–100% Coverage',
    habitations: Number(nandurbarWaterRow.coverage_75_100_habitations),
    households: Number(nandurbarWaterRow.coverage_75_100_households),
    connections: Number(nandurbarWaterRow.coverage_75_100_connections),
    sort_order: 5,
  },
  {
    bucket_key: '100',
    bucket_label: '100% Coverage',
    habitations: Number(nandurbarWaterRow.coverage_100_habitations),
    households: Number(nandurbarWaterRow.coverage_100_households),
    connections: Number(nandurbarWaterRow.coverage_100_connections),
    sort_order: 6,
  },
];

const totalWaterHH = NANDURBAR_WATER_BUCKETS.reduce((s, b) => s + b.households, 0);
const totalWaterConn = NANDURBAR_WATER_BUCKETS.reduce((s, b) => s + b.connections, 0);
const categorizedHab = NANDURBAR_WATER_BUCKETS.reduce((s, b) => s + b.habitations, 0);

export const NANDURBAR_WATER_DISTRICT = {
  district_id: 'nandurbar',
  district_name: 'Nandurbar',
  reporting_year: '2026-10-18 Snapshot',
  total_habitations: Number(nandurbarWaterRow.total_habitations),
  non_pws_habitations: Number(nandurbarWaterRow.non_pws_habitations),
  categorized_habitations: categorizedHab,
  total_households: totalWaterHH,
  total_reported_connections: totalWaterConn,
  fhtc_coverage_rate: Number(((totalWaterConn / totalWaterHH) * 100).toFixed(2)),
  granularity_note: 'District-level summary only (no taluka or village breakdown available)',
  data_source: 'Jal Jeevan Mission (SevaGap_Water_FHTC_District_Cleaned.csv)',
  data_status: 'AUDITED_PROCESSED',
};

export const NANDURBAR_ROAD_CATEGORIES = roadCategoryRows.map((r) => ({
  road_class: r.road_class,
  road_segment_count: Number(r.Road_Segment_Count),
  total_length_km: Number(r.Total_Length_KM),
  average_length_km: Number(r.Average_Length_KM),
}));

export const NANDURBAR_ROAD_SURFACES = roadSurfaceRows.map((s) => ({
  surface_category: s.Surface_Category,
  road_segment_count: Number(s.Road_Segment_Count),
  percentage: Number(s.Percentage),
}));

const roadCategorySumKm = Number(
  NANDURBAR_ROAD_CATEGORIES.reduce((s, c) => s + c.total_length_km, 0).toFixed(2)
);
const totalOsmSegments = NANDURBAR_ROAD_CATEGORIES.reduce((s, c) => s + c.road_segment_count, 0);

export const NANDURBAR_ROAD_META = {
  total_osm_segments: totalOsmSegments,
  master_feature_reported_km: bundle.six_taluka_master_features[0].transport_district_total_road_km,
  category_summary_sum_km: roadCategorySumKm,
  discrepancy_km: Number(
    Math.abs(roadCategorySumKm - bundle.six_taluka_master_features[0].transport_district_total_road_km).toFixed(2)
  ),
  discrepancy_note:
    'Category summary CSV sums to 2,501.49 km across rounded road-class totals, whereas the audited master/proximity files report 2,501.46 km across 7,434 OSM source records (7,420 LineString + 14 MultiLineString expanded to 7,450 geometries). Both figures are preserved transparently.',
  granularity_note:
    'District-level OpenStreetMap network only (not split by taluka due to missing official boundary polygons; not an official field-verified road inventory).',
};

export const NANDURBAR_SCOPE_AND_LIMITATIONS = bundle.scope_and_limitations;

export const NANDURBAR_SOURCE_COUNTS = {
  districts: 1,
  talukas: NANDURBAR_TALUKAS.length,
  villages: NANDURBAR_VILLAGES.length,
  totalSchools,
  ruralMatchedSchools,
  urbanUnmatchedSchools,
  villagesWithMatched,
  villagesWithoutMatched,
  healthcareValidatedTotal: NANDURBAR_HEALTHCARE_FACILITIES.length,
  healthcareMappedTotal: NANDURBAR_MAPPED_HEALTHCARE_FACILITIES.length,
  waterHabitationsTotal: NANDURBAR_WATER_DISTRICT.total_habitations,
  waterBucketsTotal: NANDURBAR_WATER_BUCKETS.length,
  roadCategoriesTotal: NANDURBAR_ROAD_CATEGORIES.length,
  roadSurfaceCategoriesTotal: NANDURBAR_ROAD_SURFACES.length,
};
