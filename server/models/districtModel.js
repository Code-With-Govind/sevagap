import { db } from '../config/db.js';
import {
  NANDURBAR_DISTRICT,
  NANDURBAR_TALUKAS,
  NANDURBAR_VILLAGES,
  NANDURBAR_SCOPE_AND_LIMITATIONS,
} from '../services/dataStore.js';

export const districtModel = {
  async getAll() {
    try {
      if (db.isConnected) {
        const [rows] = await db.query(
          'SELECT district_id, district_name, district_code, lgd_code, division, region_type, population, taluka_count, village_count, data_status, created_at, updated_at FROM districts ORDER BY district_name ASC'
        );
        if (rows.length > 0) return { data: rows, source: 'MySQL Database (sevagap_db)' };
      }
    } catch (err) {
      console.warn(`[districtModel] DB query failed (${err.message}). Using processed file store.`);
    }
    return { data: [NANDURBAR_DISTRICT], source: 'Audited Processed Datasets (server/data/processed)' };
  },

  async getById(districtId) {
    const cleanId = String(districtId || '').toLowerCase();
    try {
      if (db.isConnected) {
        const [rows] = await db.query(
          'SELECT district_id, district_name, district_code, lgd_code, division, region_type, population, taluka_count, village_count, data_status, created_at, updated_at FROM districts WHERE district_id = ?',
          [cleanId]
        );
        if (rows.length > 0) {
          return { data: rows[0], source: 'MySQL Database (sevagap_db)' };
        }
        return { data: null, source: 'MySQL Database (sevagap_db)' };
      }
    } catch (err) {
      console.warn(`[districtModel] DB query failed (${err.message}). Using processed file store.`);
    }
    if (cleanId !== NANDURBAR_DISTRICT.district_id) {
      return { data: null, source: 'Audited Processed Datasets (server/data/processed)' };
    }
    return { data: NANDURBAR_DISTRICT, source: 'Audited Processed Datasets (server/data/processed)' };
  },

  async getTalukas() {
    try {
      if (db.isConnected) {
        const [rows] = await db.query(
          'SELECT * FROM talukas ORDER BY relative_rank_1_highest_gap ASC'
        );
        if (rows.length > 0) return { data: rows, source: 'MySQL Database (sevagap_db)' };
      }
    } catch (err) {
      console.warn(`[districtModel] Talukas DB query failed (${err.message}). Using processed file store.`);
    }
    return { data: NANDURBAR_TALUKAS, source: 'Audited Processed Datasets (server/data/processed)' };
  },

  async getTalukaById(talukaId) {
    const clean = String(talukaId || '').trim().toLowerCase();
    try {
      if (db.isConnected) {
        const [rows] = await db.query(
          'SELECT * FROM talukas WHERE LOWER(taluka_id) = ? OR LOWER(taluka_name) = ?',
          [clean, clean]
        );
        if (rows.length > 0) return { data: rows[0], source: 'MySQL Database (sevagap_db)' };
        return { data: null, source: 'MySQL Database (sevagap_db)' };
      }
    } catch (err) {
      console.warn(`[districtModel] Taluka DB query failed (${err.message}). Using processed file store.`);
    }
    const found = NANDURBAR_TALUKAS.find(
      (t) => t.taluka_id.toLowerCase() === clean || t.taluka_name.toLowerCase() === clean
    );
    return { data: found || null, source: 'Audited Processed Datasets (server/data/processed)' };
  },

  async getVillages({ taluka = '', search = '', matched = '' } = {}) {
    try {
      if (db.isConnected) {
        const conditions = [];
        const params = [];
        if (taluka && taluka.toLowerCase() !== 'all') {
          conditions.push('LOWER(taluka_name) = ?');
          params.push(taluka.trim().toLowerCase());
        }
        if (matched === 'true') {
          conditions.push('has_matched_school_record = 1');
        } else if (matched === 'false') {
          conditions.push('has_matched_school_record = 0');
        }
        if (search && search.trim()) {
          conditions.push('(LOWER(village_name_english) LIKE ? OR village_name_local LIKE ? OR CAST(village_code AS CHAR) LIKE ?)');
          const likeTerm = `%${search.trim().toLowerCase()}%`;
          params.push(likeTerm, `%${search.trim()}%`, `%${search.trim()}%`);
        }
        const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
        const [rows] = await db.query(
          `SELECT village_code, district_id, taluka_id, subdistrict_code, taluka_name, village_name_english, village_name_local, matched_school_count, rural_urban_modes, has_matched_school_record FROM villages ${whereSql} ORDER BY taluka_name ASC, village_name_english ASC`,
          params
        );
        return {
          data: {
            villages: rows.map((r) => ({ ...r, has_matched_school_record: Boolean(r.has_matched_school_record) })),
            totalCount: rows.length,
            masterVillageTotal: 955,
            limitations: NANDURBAR_SCOPE_AND_LIMITATIONS.slice(0, 2),
          },
          source: 'MySQL Database (sevagap_db)',
        };
      }
    } catch (err) {
      console.warn(`[districtModel] Villages DB query failed (${err.message}). Using processed file store.`);
    }

    let list = NANDURBAR_VILLAGES;
    if (taluka && taluka.toLowerCase() !== 'all') {
      list = list.filter((v) => v.taluka_name.toLowerCase() === taluka.trim().toLowerCase());
    }
    if (matched === 'true') {
      list = list.filter((v) => v.has_matched_school_record === true);
    } else if (matched === 'false') {
      list = list.filter((v) => v.has_matched_school_record === false);
    }
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (v) =>
          v.village_name_english.toLowerCase().includes(q) ||
          (v.village_name_local && v.village_name_local.includes(search.trim())) ||
          String(v.village_code).includes(q)
      );
    }

    return {
      data: {
        villages: list,
        totalCount: list.length,
        masterVillageTotal: NANDURBAR_VILLAGES.length,
        limitations: NANDURBAR_SCOPE_AND_LIMITATIONS.slice(0, 2),
      },
      source: 'Audited Processed Datasets (server/data/processed)',
    };
  },
};
