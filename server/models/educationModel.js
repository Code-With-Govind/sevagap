import { db } from '../config/db.js';
import {
  NANDURBAR_EDUCATION_DISTRICT,
  NANDURBAR_TALUKAS,
  NANDURBAR_SCOPE_AND_LIMITATIONS,
} from '../services/dataStore.js';

export const educationModel = {
  async getAll() {
    let summary = NANDURBAR_EDUCATION_DISTRICT;
    let talukas = NANDURBAR_TALUKAS;
    let source = 'UDISE+ 2025-26 & Audited Processed Datasets';

    try {
      if (db.isConnected) {
        const [eduRows] = await db.query('SELECT * FROM education_data WHERE district_id = "nandurbar"');
        const [talukaRows] = await db.query('SELECT * FROM talukas ORDER BY relative_rank_1_highest_gap ASC');
        if (eduRows.length > 0 && talukaRows.length > 0) {
          summary = {
            ...eduRows[0],
            unmatched_villages_pct: Number(
              ((eduRows[0].villages_without_matched_school / eduRows[0].total_villages) * 100).toFixed(2)
            ),
          };
          talukas = talukaRows;
          source = 'MySQL Database (sevagap_db) — UDISE+ 2025-26';
        }
      }
    } catch (err) {
      console.warn(`[educationModel] DB query failed (${err.message}). Using processed file store.`);
    }

    return {
      data: {
        districtSummary: summary,
        talukaBreakdown: talukas.map((t) => ({
          taluka_id: t.taluka_id,
          taluka: t.taluka_name,
          total_villages: t.total_villages,
          villages_with_matched_school: t.villages_with_matched_school,
          villages_without_matched_school: t.villages_without_matched_school,
          unmatched_village_pct: Number(t.unmatched_village_pct),
          village_matched_schools: t.village_matched_schools,
          urban_or_unmatched_schools: t.total_schools - t.village_matched_schools,
          total_schools: t.total_schools,
          electricity_gap_pct: Number(t.electricity_gap_pct),
          internet_gap_pct: Number(t.internet_gap_pct),
          road_gap_pct: Number(t.road_gap_pct),
          ramps_gap_pct: Number(t.ramps_gap_pct),
          library_gap_pct: Number(t.library_gap_pct),
          playground_gap_pct: Number(t.playground_gap_pct),
          packaged_water_gap_pct: Number(t.packaged_water_gap_pct),
          mean_measured_gap_index_0_to_1: Number(t.mean_measured_gap_index_0_to_1),
          relative_rank_1_highest_gap: t.relative_rank_1_highest_gap,
          intervention_priority_tier: t.intervention_priority_tier,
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
          { name: 'Rural Village-Matched Schools', value: summary.rural_matched_schools, color: '#3b82f6' },
          { name: 'Urban Records (No villagecode)', value: summary.urban_unmatched_schools, color: '#f59e0b' },
        ],
        villageMatchingSplit: [
          { name: 'Villages With Matched School Record', value: summary.villages_with_matched_school, color: '#10b981' },
          { name: 'Villages Without Matched School Record', value: summary.villages_without_matched_school, color: '#ef4444' },
        ],
        limitations: [
          NANDURBAR_SCOPE_AND_LIMITATIONS[0],
          NANDURBAR_SCOPE_AND_LIMITATIONS[1],
          NANDURBAR_SCOPE_AND_LIMITATIONS[6],
        ],
      },
      source,
    };
  },

  async getByDistrict(districtId) {
    if (String(districtId || '').toLowerCase() !== 'nandurbar') {
      return { data: null, source: 'Nandurbar District Only Scope' };
    }
    const { data, source } = await this.getAll();
    return { data, source };
  },

  async getSummary() {
    const { data, source } = await this.getAll();
    return {
      data: {
        ...data.districtSummary,
        limitations: data.limitations,
      },
      source,
    };
  },
};
