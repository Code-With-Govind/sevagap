import { db } from '../config/db.js';
import {
  NANDURBAR_HEALTHCARE_DISTRICT,
  NANDURBAR_HEALTHCARE_FACILITIES,
  NANDURBAR_HEALTHCARE_QUALITY,
  NANDURBAR_SCOPE_AND_LIMITATIONS,
} from '../services/dataStore.js';

export const healthcareModel = {
  async getAll() {
    let summary = NANDURBAR_HEALTHCARE_DISTRICT;
    let facilities = NANDURBAR_HEALTHCARE_FACILITIES;
    let source = 'hospital_directory.csv (Nandurbar Audited)';

    try {
      if (db.isConnected) {
        const [sumRows] = await db.query('SELECT * FROM healthcare_data WHERE district_id = "nandurbar"');
        const [facRows] = await db.query('SELECT * FROM healthcare_facilities ORDER BY sr_no ASC');
        if (sumRows.length > 0 && facRows.length > 0) {
          summary = sumRows[0];
          facilities = facRows.map((f) => ({
            ...f,
            has_coordinates: Boolean(f.has_coordinates),
            latitude: f.latitude !== null ? Number(f.latitude) : null,
            longitude: f.longitude !== null ? Number(f.longitude) : null,
            approx_nearest_road_km: f.approx_nearest_road_km !== null ? Number(f.approx_nearest_road_km) : null,
          }));
          source = 'MySQL Database (sevagap_db) — hospital_directory.csv';
        }
      }
    } catch (err) {
      console.warn(`[healthcareModel] DB query failed (${err.message}). Using processed file store.`);
    }

    const mappedFacilities = facilities.filter((f) => f.has_coordinates);

    return {
      data: {
        districtSummary: summary,
        allValidatedFacilities: facilities,
        mappedFacilities,
        qualitySummary: NANDURBAR_HEALTHCARE_QUALITY,
        provisionalLocationBreakdown: [
          { name: 'Nandurbar (Provisional Address Text)', value: 9, color: '#0284c7' },
          { name: 'Shahada (Provisional Address Text)', value: 5, color: '#10b981' },
          { name: 'Needs Verification (Ambiguous Address)', value: 2, color: '#f59e0b' },
        ],
        limitations: [
          NANDURBAR_SCOPE_AND_LIMITATIONS[3],
          'The district healthcare dataset contains 16 directory records (0 officially assigned to talukas); only 4 have valid coordinates (25%) while 12 are missing coordinates (75%).',
          'Road-proximity distances are approximate straight-line distances to mapped OSM segments for those 4 coordinate-bearing facilities only, NOT driving or travel times.',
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

  async getFacilities() {
    const { data, source } = await this.getAll();
    return {
      data: data.mappedFacilities,
      source,
      extraMeta: {
        totalValidatedRecords: data.allValidatedFacilities.length,
        mappedFacilitiesWithCoordinates: data.mappedFacilities.length,
        missingCoordinatesCount: data.allValidatedFacilities.length - data.mappedFacilities.length,
        note: 'Only 4 of 16 validated records have usable coordinates; these 4 do not represent the complete district healthcare network.',
      },
    };
  },
};
