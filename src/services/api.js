// Centralized Axios API Service for SevaGap (Nandurbar District - LGD 486)
// Communicates with Express REST API and lazy-loads the audited Nandurbar static mirror
// only when the backend server is unreachable.

import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    if (import.meta.env.DEV) {
      console.debug(`[SevaGap API Client] ${config.method?.toUpperCase()} ${config.url}`);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.warn(`[SevaGap API Client] Backend unreachable (${error.message}). Using audited Nandurbar local mirror.`);
    return Promise.reject(error);
  }
);

async function loadMirror() {
  return import('../data/nandurbarData');
}

export const sevagapApi = {
  async getDashboardOverview() {
    try {
      const response = await apiClient.get('/analytics/dashboard');
      if (response.data?.success && response.data?.data) {
        return { data: response.data.data, meta: response.data.meta, isOfflineMirror: false };
      }
    } catch {
      // Fallback below
    }
    const m = await loadMirror();
    return { data: m.NANDURBAR_DASHBOARD_FALLBACK, meta: { dataStatus: 'AUDITED_PROCESSED' }, isOfflineMirror: true };
  },

  async getTalukaComparisons() {
    try {
      const response = await apiClient.get('/analytics/district-comparison');
      if (response.data?.success && response.data?.data) {
        return { data: response.data.data, meta: response.data.meta, isOfflineMirror: false };
      }
    } catch {
      // Fallback below
    }
    const m = await loadMirror();
    return { data: m.NANDURBAR_COMPARISONS_FALLBACK, meta: { dataStatus: 'AUDITED_PROCESSED' }, isOfflineMirror: true };
  },

  async getTalukas() {
    try {
      const response = await apiClient.get('/districts/talukas');
      if (response.data?.success && response.data?.data) {
        return { data: response.data.data, meta: response.data.meta, isOfflineMirror: false };
      }
    } catch {
      // Fallback below
    }
    const m = await loadMirror();
    return { data: m.NANDURBAR_TALUKAS, meta: { dataStatus: 'AUDITED_PROCESSED' }, isOfflineMirror: true };
  },

  async getVillages({ taluka = '', search = '', matched = '' } = {}) {
    try {
      const response = await apiClient.get('/districts/villages', {
        params: { taluka, search, matched },
      });
      if (response.data?.success && response.data?.data) {
        return { data: response.data.data, meta: response.data.meta, isOfflineMirror: false };
      }
    } catch {
      // Fallback below
    }
    const m = await loadMirror();
    let list = m.NANDURBAR_VILLAGES;
    if (taluka && taluka.toLowerCase() !== 'all') {
      list = list.filter((v) => v.taluka_name.toLowerCase() === taluka.toLowerCase());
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
        masterVillageTotal: m.NANDURBAR_VILLAGES.length,
      },
      meta: { dataStatus: 'AUDITED_PROCESSED' },
      isOfflineMirror: true,
    };
  },

  async getEducationData() {
    try {
      const response = await apiClient.get('/education');
      if (response.data?.success && response.data?.data) {
        return { data: response.data.data, meta: response.data.meta, isOfflineMirror: false };
      }
    } catch {
      // Fallback below
    }
    const m = await loadMirror();
    return { data: m.NANDURBAR_EDUCATION_FALLBACK, meta: { dataStatus: 'AUDITED_PROCESSED' }, isOfflineMirror: true };
  },

  async getHealthcareData() {
    try {
      const response = await apiClient.get('/healthcare');
      if (response.data?.success && response.data?.data) {
        return { data: response.data.data, meta: response.data.meta, isOfflineMirror: false };
      }
    } catch {
      // Fallback below
    }
    const m = await loadMirror();
    return { data: m.NANDURBAR_HEALTHCARE_FALLBACK, meta: { dataStatus: 'AUDITED_PROCESSED' }, isOfflineMirror: true };
  },

  async getDrinkingWaterData() {
    try {
      const response = await apiClient.get('/water');
      if (response.data?.success && response.data?.data) {
        return { data: response.data.data, meta: response.data.meta, isOfflineMirror: false };
      }
    } catch {
      // Fallback below
    }
    const m = await loadMirror();
    return { data: m.NANDURBAR_WATER_FALLBACK, meta: { dataStatus: 'AUDITED_PROCESSED' }, isOfflineMirror: true };
  },

  async getTransportationData() {
    try {
      const response = await apiClient.get('/analytics/transportation');
      if (response.data?.success && response.data?.data) {
        return { data: response.data.data, meta: response.data.meta, isOfflineMirror: false };
      }
    } catch {
      // Fallback below
    }
    const m = await loadMirror();
    return {
      data: m.NANDURBAR_DASHBOARD_FALLBACK.transportation,
      meta: { dataStatus: 'AUDITED_PROCESSED' },
      isOfflineMirror: true,
    };
  },
};

export default apiClient;
