// Automated Endpoint & Dataset Integrity Verification Suite using Supertest
import request from 'supertest';
import app from './app.js';

async function runTestSuite() {
  console.log(`[Test Suite] Verifying Nandurbar-only API endpoints and dataset record counts...\n`);

  const checks = [
    {
      name: 'GET /api/health',
      path: '/api/health',
      expectedStatus: 200,
      validate: (body) => body.status === 'UP',
    },
    {
      name: 'GET /api/districts (Returns strictly 1 district: Nandurbar)',
      path: '/api/districts',
      expectedStatus: 200,
      validate: (body) =>
        body.success === true &&
        body.meta?.dataStatus === 'AUDITED_PROCESSED' &&
        Array.isArray(body.data) &&
        body.data.length === 1 &&
        body.data[0].district_id === 'nandurbar' &&
        body.data[0].lgd_code === 486,
    },
    {
      name: 'GET /api/districts/nandurbar (Valid single district)',
      path: '/api/districts/nandurbar',
      expectedStatus: 200,
      validate: (body) =>
        body.success === true && body.data?.district_id === 'nandurbar' && body.data?.village_count === 955,
    },
    {
      name: 'GET /api/districts/pune (Outside Nandurbar scope -> 404)',
      path: '/api/districts/pune',
      expectedStatus: 404,
      validate: (body) => body.success === false && body.error?.code === 'DISTRICT_NOT_FOUND',
    },
    {
      name: 'GET /api/districts/talukas (6 Talukas ranked by Relative Gap Index)',
      path: '/api/districts/talukas',
      expectedStatus: 200,
      validate: (body) =>
        body.success === true &&
        Array.isArray(body.data) &&
        body.data.length === 6 &&
        body.data[0].taluka_name === 'Akrani' &&
        body.data[0].relative_rank_1_highest_gap === 1,
    },
    {
      name: 'GET /api/districts/talukas/akrani (Single taluka)',
      path: '/api/districts/talukas/akrani',
      expectedStatus: 200,
      validate: (body) =>
        body.success === true && body.data?.taluka_name === 'Akrani' && body.data?.total_villages === 167,
    },
    {
      name: 'GET /api/districts/villages (All 955 Villages)',
      path: '/api/districts/villages',
      expectedStatus: 200,
      validate: (body) =>
        body.success === true &&
        body.data?.totalCount === 955 &&
        body.data?.masterVillageTotal === 955 &&
        Array.isArray(body.data?.villages) &&
        body.data.villages.length === 955,
    },
    {
      name: 'GET /api/districts/villages?taluka=Akrani&matched=false (79 unmatched Akrani villages)',
      path: '/api/districts/villages?taluka=Akrani&matched=false',
      expectedStatus: 200,
      validate: (body) => body.success === true && body.data?.totalCount === 79,
    },
    {
      name: 'GET /api/education (2,099 schools, 1,897 rural, 202 urban, 795 matched, 160 unmatched)',
      path: '/api/education',
      expectedStatus: 200,
      validate: (body) =>
        body.success === true &&
        body.data?.districtSummary?.total_schools === 2099 &&
        body.data?.districtSummary?.rural_matched_schools === 1897 &&
        body.data?.districtSummary?.urban_unmatched_schools === 202 &&
        body.data?.districtSummary?.villages_with_matched_school === 795 &&
        body.data?.districtSummary?.villages_without_matched_school === 160 &&
        body.data?.talukaBreakdown?.length === 6,
    },
    {
      name: 'GET /api/education/summary',
      path: '/api/education/summary',
      expectedStatus: 200,
      validate: (body) => body.success === true && body.data?.total_schools === 2099,
    },
    {
      name: 'GET /api/education/nandurbar',
      path: '/api/education/nandurbar',
      expectedStatus: 200,
      validate: (body) => body.success === true && body.data?.districtSummary?.district_id === 'nandurbar',
    },
    {
      name: 'GET /api/healthcare (16 validated records, 4 mapped, 12 missing)',
      path: '/api/healthcare',
      expectedStatus: 200,
      validate: (body) =>
        body.success === true &&
        body.data?.allValidatedFacilities?.length === 16 &&
        body.data?.mappedFacilities?.length === 4 &&
        body.data?.districtSummary?.missing_coordinates_count === 12,
    },
    {
      name: 'GET /api/healthcare/facilities (4 coordinate-bearing facilities)',
      path: '/api/healthcare/facilities',
      expectedStatus: 200,
      validate: (body) =>
        body.success === true &&
        Array.isArray(body.data) &&
        body.data.length === 4 &&
        body.meta?.totalValidatedRecords === 16,
    },
    {
      name: 'GET /api/healthcare/nandurbar',
      path: '/api/healthcare/nandurbar',
      expectedStatus: 200,
      validate: (body) => body.success === true && body.data?.districtSummary?.total_records === 16,
    },
    {
      name: 'GET /api/water (3,009 habitations, 10 non-PWS, 361,645 HH, 6 buckets)',
      path: '/api/water',
      expectedStatus: 200,
      validate: (body) =>
        body.success === true &&
        body.data?.districtSummary?.total_habitations === 3009 &&
        body.data?.districtSummary?.non_pws_habitations === 10 &&
        body.data?.districtSummary?.total_households === 361645 &&
        body.data?.coverageBuckets?.length === 6,
    },
    {
      name: 'GET /api/water/summary',
      path: '/api/water/summary',
      expectedStatus: 200,
      validate: (body) => body.success === true && body.data?.total_habitations === 3009,
    },
    {
      name: 'GET /api/water/nandurbar',
      path: '/api/water/nandurbar',
      expectedStatus: 200,
      validate: (body) => body.success === true && body.data?.coverageBuckets?.length === 6,
    },
    {
      name: 'GET /api/analytics/dashboard (Combined KPIs + Sanitation + Transportation)',
      path: '/api/analytics/dashboard',
      expectedStatus: 200,
      validate: (body) =>
        body.success === true &&
        body.data?.district?.district_id === 'nandurbar' &&
        body.data?.talukas?.length === 6 &&
        body.data?.transportation?.roadCategories?.length === 8 &&
        body.data?.sanitation?.talukaBreakdown?.length === 6,
    },
    {
      name: 'GET /api/analytics/district-comparison (6 Talukas Relative Gap)',
      path: '/api/analytics/district-comparison',
      expectedStatus: 200,
      validate: (body) => body.success === true && body.data?.length === 6,
    },
    {
      name: 'GET /api/analytics/sanitation (Phase-I 268,407 HH + Phase-II 19,954 IHHL)',
      path: '/api/analytics/sanitation',
      expectedStatus: 200,
      validate: (body) =>
        body.success === true &&
        body.data?.districtTotals?.phase1Households === 268407 &&
        body.data?.districtTotals?.phase2Ihhl === 19954 &&
        body.data?.districtTotals?.selfFundedIhhl === 2,
    },
    {
      name: 'GET /api/analytics/transportation (8 road categories, discrepancy preserved)',
      path: '/api/analytics/transportation',
      expectedStatus: 200,
      validate: (body) =>
        body.success === true &&
        body.data?.roadCategories?.length === 8 &&
        body.data?.meta?.master_feature_reported_km === 2501.46 &&
        body.data?.meta?.category_summary_sum_km === 2501.49 &&
        body.data?.meta?.total_osm_segments === 7434,
    },
  ];

  let passed = 0;
  let failed = 0;

  for (const t of checks) {
    try {
      const res = await request(app).get(t.path);
      const ok = res.status === t.expectedStatus && t.validate(res.body);
      if (ok) {
        console.log(`  PASS: [${res.status}] ${t.name}`);
        passed++;
      } else {
        console.error(`  FAIL: [Expected ${t.expectedStatus}, got ${res.status}] ${t.name}`);
        console.error(`    Body preview:`, JSON.stringify(res.body).slice(0, 300));
        failed++;
      }
    } catch (err) {
      console.error(`  ERROR on ${t.name}:`, err.message);
      failed++;
    }
  }

  console.log(`\n========================================`);
  console.log(`Test Results: ${passed} Passed, ${failed} Failed`);
  console.log(`========================================\n`);

  process.exit(failed > 0 ? 1 : 0);
}

runTestSuite();
