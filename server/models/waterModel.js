import { db } from '../config/db.js';
import {
  NANDURBAR_WATER_DISTRICT,
  NANDURBAR_WATER_BUCKETS,
  NANDURBAR_SCOPE_AND_LIMITATIONS,
} from '../services/dataStore.js';

export const waterModel = {
  async getAll() {
    let summary = NANDURBAR_WATER_DISTRICT;
    let buckets = NANDURBAR_WATER_BUCKETS;
    let source = 'Jal Jeevan Mission (SevaGap_Water_FHTC_District_Cleaned.csv)';

    try {
      if (db.isConnected) {
        const [sumRows] = await db.query('SELECT * FROM water_data WHERE district_id = "nandurbar"');
        const [bucketRows] = await db.query(
          'SELECT * FROM water_coverage_buckets WHERE district_id = "nandurbar" ORDER BY sort_order ASC'
        );
        if (sumRows.length > 0 && bucketRows.length > 0) {
          summary = {
            ...sumRows[0],
            fhtc_coverage_rate: Number(sumRows[0].fhtc_coverage_rate),
          };
          buckets = bucketRows;
          source = 'MySQL Database (sevagap_db) — Jal Jeevan Mission';
        }
      }
    } catch (err) {
      console.warn(`[waterModel] DB query failed (${err.message}). Using processed file store.`);
    }

    return {
      data: {
        districtSummary: summary,
        coverageBuckets: buckets,
        limitations: [
          NANDURBAR_SCOPE_AND_LIMITATIONS[4],
          'The 10 non-PWS habitations fall outside the 6 coverage categories (2,999 categorized habitations + 10 non-PWS = 3,009 total).',
          'Reported FHTC connections (~68.66% of 361,645 households across categorized habitations) do not independently verify water continuity, potability, or seasonal reliability.',
        ],
      },
      source,
    };
  },

  async getByDistrict(districtId) {
    if (String(districtId || '').toLowerCase() !== 'nandurbar') {
      return { data: null, source: 'Nandurbar District Only Scope' };
    }
    return this.getAll();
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
