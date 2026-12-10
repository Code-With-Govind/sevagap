// Audited Nandurbar District (LGD 486) Static Dataset Mirror
// Used seamlessly when the Express API server is offline (e.g. static preview),
// matching server/data/processed/ identically. Zero multi-district demo data.
import handoffBundle from '../../server/data/processed/SevaGap_Backend_Frontend_Handoff_Bundle_AUDITED.json';

export const NANDURBAR_SCOPE_LIMITATIONS = handoffBundle.scope_and_limitations;

export const NANDURBAR_TALUKAS = handoffBundle.six_taluka_master_features
  .map((t) => ({
    taluka_id: t.taluka.toLowerCase(),
    taluka_name: t.taluka,
    total_villages: t.total_villages,
    villages_with_matched_school: t.villages_with_matched_school,
    villages_without_matched_school: t.villages_without_matched_school,
    village_matched_schools: t.village_matched_schools,
    urban_or_unmatched_schools: t.total_schools - t.village_matched_schools,
    total_schools: t.total_schools,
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
    total_households_phase_1: t.Total_Households_Phase_I,
    total_coverage_phase_1: t.Total_Coverage_Phase_I,
    phase_1_coverage_pct: t.Phase_I_Coverage_Percentage,
    total_households_phase_2: t.Total_Households_Phase_II,
    ihhl_reported_phase_2: t.IHHL_Reported_Phase_II,
    self_funded_ihhl: t.Self_Funded_IHHL,
    total_households_incl_self_funded: t.Total_Households_Including_Self_Funded,
    phase_2_coverage_pct: t.Phase_II_Coverage_Percentage,
    healthcare_taluka_assigned_records: t.healthcare_taluka_assigned_records,
    water_granularity: t.water_granularity,
    sanitation_granularity: t.sanitation_granularity,
    education_granularity: t.education_granularity,
    transport_granularity: t.transport_granularity,
    population_data_vintage_note: t.population_data_vintage_note,
  }))
  .sort((a, b) => a.relative_rank_1_highest_gap - b.relative_rank_1_highest_gap);

export const NANDURBAR_VILLAGES = handoffBundle.village_education_summary.map((v) => ({
  village_code: v.villagecode,
  subdistrict_code: v.subdistrictcode,
  taluka_id: String(v.taluka_name).toLowerCase(),
  taluka_name: v.taluka_name,
  village_name_english: v.villagenameenglish,
  village_name_local: v.villagelocalname,
  matched_school_count: v.matched_school_count,
  rural_urban_modes: String(v.rural_urban_modes || ''),
  has_matched_school_record: Boolean(v.has_matched_school_record),
}));

export const NANDURBAR_DASHBOARD_FALLBACK = {
  district: {
    district_id: 'nandurbar',
    district_name: 'Nandurbar',
    district_code: 'MH-ND',
    lgd_code: 486,
    division: 'Nashik',
    region_type: 'Tribal / Rural Dominant (6 Talukas, 955 Villages)',
    population: 'Census 2011 Baseline Only',
    taluka_count: 6,
    village_count: 955,
    data_status: 'AUDITED_PROCESSED',
  },
  summaryCards: [
    {
      id: 'villages-schools',
      title: 'Village Education Matching',
      value: '795 / 955',
      change: '160 villages unmatched (16.75%)',
      trend: 'neutral',
      benchmark: '2,099 schools (1,897 rural + 202 urban)',
      sector: 'education',
      description: '0 matched school record reflects data matching only, not absence of nearby physical access.',
    },
    {
      id: 'healthcare-mapped',
      title: 'Healthcare Directory & GIS',
      value: '4 / 16 Mapped',
      change: '12 missing coords (75%)',
      trend: 'caution',
      benchmark: '0 taluka-assigned records',
      sector: 'healthcare',
      description: '4 coordinate-bearing facilities used for preliminary road proximity; incomplete district inventory.',
    },
    {
      id: 'water-fhtc',
      title: 'Drinking Water (JJM District)',
      value: '68.66%',
      change: '248,313 / 361,645 HH',
      trend: 'up',
      benchmark: '3,009 habitations (10 non-PWS)',
      sector: 'water',
      description: 'District-level reported connection summary only; no taluka or village disaggregation exists.',
    },
    {
      id: 'road-network',
      title: 'OSM Road Network (District)',
      value: '2,501.46 km',
      change: '7,434 OSM records',
      trend: 'neutral',
      benchmark: 'Category sum: 2,501.49 km (Δ 0.03 km)',
      sector: 'transport',
      description: 'Unverified OSM lines at district level; not split by taluka due to missing polygon boundaries.',
    },
  ],
  talukas: NANDURBAR_TALUKAS,
  sanitation: {
    districtTotals: {
      phase1Households: 268407,
      phase1Coverage: 268407,
      phase2Households: 19954,
      phase2Ihhl: 19954,
      selfFundedIhhl: 2,
      combinedHouseholds: 288363,
    },
    talukaBreakdown: [...NANDURBAR_TALUKAS]
      .sort((a, b) => a.taluka_name.localeCompare(b.taluka_name))
      .map((t) => ({
        taluka: t.taluka_name,
        total_households_phase_1: t.total_households_phase_1,
        total_coverage_phase_1: t.total_coverage_phase_1,
        phase_1_coverage_pct: t.phase_1_coverage_pct,
        total_households_phase_2: t.total_households_phase_2,
        ihhl_reported_phase_2: t.ihhl_reported_phase_2,
        self_funded_ihhl: t.self_funded_ihhl,
        total_households_incl_self_funded: t.total_households_incl_self_funded,
        phase_2_coverage_pct: t.phase_2_coverage_pct,
      })),
    limitations: [
      handoffBundle.scope_and_limitations[2],
      'Phase-I reported 100% administrative coverage includes households using community toilets and does not establish universal individual toilet functionality or daily usage.',
      'No village-level sanitation distribution is available in the current dataset.',
    ],
  },
  transportation: {
    meta: {
      total_osm_segments: 7434,
      master_feature_reported_km: 2501.46,
      category_summary_sum_km: 2501.49,
      discrepancy_km: 0.03,
      discrepancy_note:
        'Category summary CSV sums to 2,501.49 km across rounded road-class totals, whereas the audited master/proximity files report 2,501.46 km across 7,434 OSM source records (7,420 LineString + 14 MultiLineString expanded to 7,450 geometries). Both figures are preserved transparently.',
      granularity_note:
        'District-level OpenStreetMap network only (not split by taluka due to missing official boundary polygons; not an official field-verified road inventory).',
    },
    roadCategories: handoffBundle.road_length_by_category.map((r) => ({
      road_class: r.road_class,
      road_segment_count: r.Road_Segment_Count,
      total_length_km: r.Total_Length_KM,
      average_length_km: r.Average_Length_KM,
    })),
    surfaceSummary: [
      { surface_category: 'Not Reported', road_segment_count: 6790, percentage: 91.34 },
      { surface_category: 'Sealed', road_segment_count: 643, percentage: 8.65 },
      { surface_category: 'Unclear / Requires Verification', road_segment_count: 1, percentage: 0.01 },
    ],
  },
  scopeAndLimitations: NANDURBAR_SCOPE_LIMITATIONS,
};

export const NANDURBAR_COMPARISONS_FALLBACK = NANDURBAR_TALUKAS.map((t) => ({
  talukaId: t.taluka_id,
  taluka: t.taluka_name,
  rank: t.relative_rank_1_highest_gap,
  priorityTier: t.intervention_priority_tier,
  relativeGapIndex: t.mean_measured_gap_index_0_to_1,
  unmatchedVillagePct: t.unmatched_village_pct,
  electricityGapPct: t.electricity_gap_pct,
  internetGapPct: t.internet_gap_pct,
  roadGapPct: t.road_gap_pct,
  totalSchools: t.total_schools,
  totalVillages: t.total_villages,
}));

export const NANDURBAR_EDUCATION_FALLBACK = {
  districtSummary: {
    district_id: 'nandurbar',
    district_name: 'Nandurbar',
    academic_year: '2025-26',
    total_schools: 2099,
    rural_matched_schools: 1897,
    urban_unmatched_schools: 202,
    total_villages: 955,
    villages_with_matched_school: 795,
    villages_without_matched_school: 160,
    unmatched_villages_pct: 16.75,
    school_electrification_rate: 65.65,
    internet_availability_rate: 51.12,
    all_weather_road_rate: 91.81,
  },
  talukaBreakdown: NANDURBAR_TALUKAS.map((t) => ({
    ...t,
    taluka: t.taluka_name,
  })),
  ruralUrbanComparison: [
    { indicator: 'Electricity', ruralPct: 62.94, urbanPct: 91.09 },
    { indicator: 'All-Weather Road', ruralPct: 91.2, urbanPct: 97.52 },
    { indicator: 'Ramps (Divyang)', ruralPct: 88.03, urbanPct: 92.57 },
    { indicator: 'Library', ruralPct: 88.3, urbanPct: 90.59 },
    { indicator: 'Playground', ruralPct: 74.49, urbanPct: 82.67 },
    { indicator: 'Internet', ruralPct: 48.87, urbanPct: 72.28 },
  ],
  schoolMatchingSplit: [
    { name: 'Rural Village-Matched Schools', value: 1897, color: '#3b82f6' },
    { name: 'Urban Records (No villagecode)', value: 202, color: '#f59e0b' },
  ],
  villageMatchingSplit: [
    { name: 'Villages With Matched School Record', value: 795, color: '#10b981' },
    { name: 'Villages Without Matched School Record', value: 160, color: '#ef4444' },
  ],
  limitations: [
    NANDURBAR_SCOPE_LIMITATIONS[0],
    NANDURBAR_SCOPE_LIMITATIONS[1],
    NANDURBAR_SCOPE_LIMITATIONS[6],
  ],
};

export const NANDURBAR_HEALTHCARE_FALLBACK = {
  districtSummary: {
    district_id: 'nandurbar',
    district_name: 'Nandurbar',
    reporting_year: 'Audited 2026',
    total_records: 16,
    mapped_coordinates_count: 4,
    missing_coordinates_count: 12,
    taluka_assigned_records: 0,
    coordinate_availability_pct: 25.0,
  },
  mappedFacilities: handoffBundle.healthcare_road_proximity_4_facilities.map((f, i) => ({
    sr_no: i + 1,
    hospital_name: f.Hospital_Name,
    provisional_location: f.provisional_location,
    audited_provisional_location:
      f.Hospital_Name === 'Sushrut Nursing Home' ? 'Needs Verification' : f.provisional_location,
    classification_review_status:
      f.Hospital_Name === 'Sushrut Nursing Home'
        ? 'NEEDS VERIFICATION — ADDRESS CONTAINS BOTH SHAHADA AND NANDURBAR'
        : 'MATCH — SOURCE ADDRESS REVIEWED',
    pincode: String(f.Pincode),
    latitude: f.latitude,
    longitude: f.longitude,
    has_coordinates: true,
    coordinate_review_flag: f.coordinate_review_flag,
    approx_nearest_road_km: f.approx_nearest_road_km,
    nearest_road_class: f.nearest_road_class,
  })),
  allValidatedFacilities: [
    { sr_no: 18089, hospital_name: 'Kulkarni Hospital', pincode: '425409', address_line: 'Kulkarni Hospita,Dongargaon Road, Shahada', has_coordinates: false, coordinate_review_flag: 'Missing coordinates' },
    { sr_no: 18090, hospital_name: 'Radha Clinic', pincode: '425409', address_line: 'Near Bus Stand, Shahada', has_coordinates: true, latitude: 21.5450142, longitude: 74.4725287, approx_nearest_road_km: 11.5083, nearest_road_class: 'Village road', coordinate_review_flag: 'Within preliminary range' },
    { sr_no: 18091, hospital_name: 'Rukmini Accident And Maternity Clinic', pincode: '425409', address_line: 'Juna Mohida Road, Near Swami Samartha Kendra , Shahada', has_coordinates: false, coordinate_review_flag: 'Missing coordinates' },
    { sr_no: 18092, hospital_name: 'Shatayu Surgical and General Hospital', pincode: '425409', address_line: 'J. B. Chambers Opposite Purushottam Market, Dondaicha Road,Shahada', has_coordinates: false, coordinate_review_flag: 'Missing coordinates' },
    { sr_no: 18093, hospital_name: 'Shreyas Accident And General Hospital', pincode: '425409', address_line: 'Polot No. 15, Kashima Naga', has_coordinates: false, coordinate_review_flag: 'Missing coordinates' },
    { sr_no: 18094, hospital_name: 'Sudharshan Netralay', pincode: '425409', address_line: 'Dongargaon Road', has_coordinates: false, coordinate_review_flag: 'Missing coordinates' },
    { sr_no: 18095, hospital_name: 'Sushrut Nursing Home', pincode: '425409', address_line: 'Khetiya Road, Shahada', has_coordinates: true, latitude: 21.5496742, longitude: 74.4700214, approx_nearest_road_km: 11.9404, nearest_road_class: 'Village road', coordinate_review_flag: 'Within preliminary range', classification_review_status: 'NEEDS VERIFICATION — ADDRESS CONTAINS BOTH SHAHADA AND NANDURBAR' },
    { sr_no: 18096, hospital_name: 'Aadhar Clinic', pincode: '425412', address_line: 'Plot No. 19, Raghuvir Nagar Khodai Mata Road', has_coordinates: false, coordinate_review_flag: 'Missing coordinates' },
    { sr_no: 18097, hospital_name: 'Kantalaxmi Shah Eye Hospital', pincode: '425412', address_line: 'Hole Tarfe Haweli', has_coordinates: false, coordinate_review_flag: 'Missing coordinates' },
    { sr_no: 18098, hospital_name: 'Madhuram Eye Hospital', pincode: '425412', address_line: 'Viral Vihar, Khodai Mataroad', has_coordinates: true, latitude: 21.3695814, longitude: 74.2525264, approx_nearest_road_km: 0.0009, nearest_road_class: 'Village road', coordinate_review_flag: 'Within preliminary range' },
    { sr_no: 18099, hospital_name: 'Nandurbar Hospital Pvt Ltd', pincode: '425412', address_line: 'Dhule Road', has_coordinates: true, latitude: 21.3585725, longitude: 74.2591852, approx_nearest_road_km: 0.0073, nearest_road_class: 'Village road', coordinate_review_flag: 'Within preliminary range' },
    { sr_no: 18100, hospital_name: 'Patel Surgical and Endoscopic Clinic', pincode: '425412', address_line: '25, Lokmanya Colony', has_coordinates: false, coordinate_review_flag: 'Missing coordinates' },
    { sr_no: 18101, hospital_name: 'Shaishav Children Hospital', pincode: '425412', address_line: '27, Shri Ram Colony, Mohida Road, Shahaba', has_coordinates: false, coordinate_review_flag: 'Missing coordinates' },
    { sr_no: 18102, hospital_name: 'Suryakanta Eye Hospital', pincode: '425412', address_line: 'Near Muncipal Council', has_coordinates: false, coordinate_review_flag: 'Missing coordinates' },
    { sr_no: 18103, hospital_name: 'Vivekanand Hospital', pincode: '425412', address_line: 'Desaipura Nandurbar, Tal', has_coordinates: false, coordinate_review_flag: 'Missing coordinates' },
    { sr_no: 18104, hospital_name: 'Children and General Hospital', pincode: '425423', address_line: 'Manik Chowk, Near Hutatma Shirish Kumar Smarak', has_coordinates: false, coordinate_review_flag: 'Missing coordinates' },
  ],
  qualitySummary: [
    { metric: 'Total Healthcare Facilities', count: 16, percentage: 100.0 },
    { metric: 'Facilities with Coordinates', count: 4, percentage: 25.0 },
    { metric: 'Facilities Missing Coordinates', count: 12, percentage: 75.0 },
  ],
  provisionalLocationBreakdown: [
    { name: 'Nandurbar (Provisional Address Text)', value: 9, color: '#0284c7' },
    { name: 'Shahada (Provisional Address Text)', value: 5, color: '#10b981' },
    { name: 'Needs Verification (Ambiguous Address)', value: 2, color: '#f59e0b' },
  ],
  limitations: [
    NANDURBAR_SCOPE_LIMITATIONS[3],
    'The district healthcare dataset contains 16 directory records (0 officially assigned to talukas); only 4 have valid coordinates (25%) while 12 are missing coordinates (75%).',
    'Road-proximity distances are approximate straight-line distances to mapped OSM segments for those 4 coordinate-bearing facilities only, NOT driving or travel times.',
  ],
};

export const NANDURBAR_WATER_FALLBACK = {
  districtSummary: {
    district_id: 'nandurbar',
    district_name: 'Nandurbar',
    reporting_year: '2026-10-18 Snapshot',
    total_habitations: 3009,
    non_pws_habitations: 10,
    categorized_habitations: 2999,
    total_households: 361645,
    total_reported_connections: 248313,
    fhtc_coverage_rate: 68.66,
    granularity_note: 'District-level summary only (no taluka or village breakdown available)',
  },
  coverageBuckets: [
    { bucket_key: '0', bucket_label: '0% Coverage', habitations: 889, households: 32607, connections: 0 },
    { bucket_key: '0_25', bucket_label: '0–25% Coverage', habitations: 267, households: 28978, connections: 3652 },
    { bucket_key: '25_50', bucket_label: '25–50% Coverage', habitations: 263, households: 47232, connections: 19227 },
    { bucket_key: '50_75', bucket_label: '50–75% Coverage', habitations: 260, households: 58537, connections: 36631 },
    { bucket_key: '75_100', bucket_label: '75–100% Coverage', habitations: 241, households: 49291, connections: 43803 },
    { bucket_key: '100', bucket_label: '100% Coverage', habitations: 1079, households: 145000, connections: 145000 },
  ],
  limitations: [
    NANDURBAR_SCOPE_LIMITATIONS[4],
    'The 10 non-PWS habitations fall outside the 6 coverage categories (2,999 categorized habitations + 10 non-PWS = 3,009 total).',
    'Reported FHTC connections (~68.66% of 361,645 households across categorized habitations) do not independently verify water continuity, potability, or seasonal reliability.',
  ],
};
