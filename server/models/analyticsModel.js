import { db } from '../config/db.js';
import { districtModel } from './districtModel.js';
import { educationModel } from './educationModel.js';
import { healthcareModel } from './healthcareModel.js';
import { waterModel } from './waterModel.js';
import {
  NANDURBAR_ROAD_CATEGORIES,
  NANDURBAR_ROAD_SURFACES,
  NANDURBAR_ROAD_META,
  NANDURBAR_SCOPE_AND_LIMITATIONS,
} from '../services/dataStore.js';

export const analyticsModel = {
  async getTransportation() {
    let categories = NANDURBAR_ROAD_CATEGORIES;
    let surfaces = NANDURBAR_ROAD_SURFACES;
    let source = 'OpenStreetMap (Nandurbar Audited)';

    try {
      if (db.isConnected) {
        const [catRows] = await db.query(
          'SELECT road_class, road_segment_count, total_length_km, average_length_km FROM road_network_summary WHERE district_id = "nandurbar" ORDER BY total_length_km DESC'
        );
        const [surfRows] = await db.query(
          'SELECT surface_category, road_segment_count, percentage FROM road_surface_summary WHERE district_id = "nandurbar" ORDER BY road_segment_count DESC'
        );
        if (catRows.length > 0 && surfRows.length > 0) {
          categories = catRows.map((c) => ({
            ...c,
            total_length_km: Number(c.total_length_km),
            average_length_km: Number(c.average_length_km),
          }));
          surfaces = surfRows.map((s) => ({
            ...s,
            percentage: Number(s.percentage),
          }));
          source = 'MySQL Database (sevagap_db) — OpenStreetMap';
        }
      }
    } catch (err) {
      console.warn(`[analyticsModel] Road DB query failed (${err.message}). Using processed file store.`);
    }

    return {
      data: {
        meta: NANDURBAR_ROAD_META,
        roadCategories: categories,
        surfaceSummary: surfaces,
        limitations: [
          NANDURBAR_SCOPE_AND_LIMITATIONS[5],
          NANDURBAR_ROAD_META.discrepancy_note,
        ],
      },
      source,
    };
  },

  async getSanitation() {
    const { data: talukas, source } = await districtModel.getTalukas();
    const sorted = [...talukas].sort((a, b) => a.taluka_name.localeCompare(b.taluka_name));

    const totals = sorted.reduce(
      (acc, t) => ({
        phase1Households: acc.phase1Households + Number(t.total_households_phase_1),
        phase1Coverage: acc.phase1Coverage + Number(t.total_coverage_phase_1),
        phase2Households: acc.phase2Households + Number(t.total_households_phase_2),
        phase2Ihhl: acc.phase2Ihhl + Number(t.ihhl_reported_phase_2),
        selfFundedIhhl: acc.selfFundedIhhl + Number(t.self_funded_ihhl),
        combinedHouseholds: acc.combinedHouseholds + Number(t.total_households_incl_self_funded),
      }),
      {
        phase1Households: 0,
        phase1Coverage: 0,
        phase2Households: 0,
        phase2Ihhl: 0,
        selfFundedIhhl: 0,
        combinedHouseholds: 0,
      }
    );

    return {
      data: {
        districtTotals: totals,
        talukaBreakdown: sorted.map((t) => ({
          taluka: t.taluka_name,
          total_households_phase_1: Number(t.total_households_phase_1),
          total_coverage_phase_1: Number(t.total_coverage_phase_1),
          phase_1_coverage_pct: Number(t.phase_1_coverage_pct),
          total_households_phase_2: Number(t.total_households_phase_2),
          ihhl_reported_phase_2: Number(t.ihhl_reported_phase_2),
          self_funded_ihhl: Number(t.self_funded_ihhl),
          total_households_incl_self_funded: Number(t.total_households_incl_self_funded),
          phase_2_coverage_pct: Number(t.phase_2_coverage_pct),
        })),
        limitations: [
          NANDURBAR_SCOPE_AND_LIMITATIONS[2],
          'Phase-I reported 100% administrative coverage includes households using community toilets and does not establish universal individual toilet functionality or daily usage.',
          'No village-level sanitation distribution is available in the current dataset.',
        ],
      },
      source,
    };
  },

  async getDashboard() {
    const [districtRes, talukasRes, eduRes, healthRes, waterRes, transportRes, sanitationRes] =
      await Promise.all([
        districtModel.getById('nandurbar'),
        districtModel.getTalukas(),
        educationModel.getAll(),
        healthcareModel.getAll(),
        waterModel.getAll(),
        this.getTransportation(),
        this.getSanitation(),
      ]);

    const edu = eduRes.data.districtSummary;
    const hlt = healthRes.data.districtSummary;
    const wat = waterRes.data.districtSummary;
    const trp = transportRes.data.meta;
    const san = sanitationRes.data.districtTotals;

    const summaryCards = [
      {
        id: 'villages-schools',
        title: 'Village Education Matching',
        value: `${edu.villages_with_matched_school} / ${edu.total_villages}`,
        change: `${edu.villages_without_matched_school} villages unmatched (${edu.unmatched_villages_pct}%)`,
        trend: 'neutral',
        benchmark: `${edu.total_schools.toLocaleString()} schools (${edu.rural_matched_schools.toLocaleString()} rural + ${edu.urban_unmatched_schools} urban)`,
        sector: 'education',
        description: '0 matched school record reflects data matching only, not absence of nearby physical access.',
      },
      {
        id: 'healthcare-mapped',
        title: 'Healthcare Directory & GIS',
        value: `${hlt.mapped_coordinates_count} / ${hlt.total_records} Mapped`,
        change: `${hlt.missing_coordinates_count} missing coords (75%)`,
        trend: 'caution',
        benchmark: '0 taluka-assigned records',
        sector: 'healthcare',
        description: '4 coordinate-bearing facilities used for preliminary road proximity; incomplete district inventory.',
      },
      {
        id: 'water-fhtc',
        title: 'Drinking Water (JJM District)',
        value: `${wat.fhtc_coverage_rate}%`,
        change: `${wat.total_reported_connections.toLocaleString()} / ${wat.total_households.toLocaleString()} HH`,
        trend: 'up',
        benchmark: `${wat.total_habitations.toLocaleString()} habitations (10 non-PWS)`,
        sector: 'water',
        description: 'District-level reported connection summary only; no taluka or village disaggregation exists.',
      },
      {
        id: 'road-network',
        title: 'OSM Road Network (District)',
        value: `${trp.master_feature_reported_km.toLocaleString()} km`,
        change: `${trp.total_osm_segments.toLocaleString()} OSM records`,
        trend: 'neutral',
        benchmark: `Category sum: ${trp.category_summary_sum_km.toLocaleString()} km (Δ ${trp.discrepancy_km} km)`,
        sector: 'transport',
        description: 'Unverified OSM lines at district level; not split by taluka due to missing polygon boundaries.',
      },
    ];

    return {
      data: {
        district: districtRes.data,
        summaryCards,
        talukas: talukasRes.data,
        sanitation: sanitationRes.data,
        transportation: transportRes.data,
        educationSummary: edu,
        healthcareSummary: hlt,
        waterSummary: wat,
        sanitationSummary: san,
        scopeAndLimitations: NANDURBAR_SCOPE_AND_LIMITATIONS,
      },
      source: 'Nandurbar Audited Multi-Module Analytics Engine',
    };
  },

  async getDistrictComparison() {
    const { data: talukas, source } = await districtModel.getTalukas();
    const comparisons = talukas.map((t) => ({
      talukaId: t.taluka_id,
      taluka: t.taluka_name,
      rank: t.relative_rank_1_highest_gap,
      priorityTier: t.intervention_priority_tier,
      relativeGapIndex: Number(t.mean_measured_gap_index_0_to_1),
      unmatchedVillagePct: Number(t.unmatched_village_pct),
      electricityGapPct: Number(t.electricity_gap_pct),
      internetGapPct: Number(t.internet_gap_pct),
      roadGapPct: Number(t.road_gap_pct),
      totalSchools: t.total_schools,
      totalVillages: t.total_villages,
    }));

    return {
      data: comparisons,
      source,
    };
  },
};
