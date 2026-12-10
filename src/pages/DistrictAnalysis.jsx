import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  MapPin,
  Award,
  CheckCircle2,
  Search,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  School,
  Droplet,
  Activity,
  Route as RouteIcon,
} from 'lucide-react';
import SectionHeader from '../components/common/SectionHeader';
import PercentageIndicator from '../components/common/PercentageIndicator';
import ReusableBarChart from '../components/charts/ReusableBarChart';
import { sevagapApi } from '../services/api';

const PAGE_SIZE = 25;

export default function DistrictAnalysis() {
  const [searchParams, setSearchParams] = useSearchParams();
  const talukaParam = searchParams.get('taluka') || searchParams.get('id');

  const [talukas, setTalukas] = useState([]);
  const [overview, setOverview] = useState(null);
  const [villages, setVillages] = useState([]);
  const [loading, setLoading] = useState(true);

  // Village Explorer filters
  const [villageTalukaFilter, setVillageTalukaFilter] = useState('selected'); // 'selected' | 'all'
  const [matchedFilter, setMatchedFilter] = useState('all'); // 'all' | 'true' | 'false'
  const [villageSearch, setVillageSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    let ignore = false;
    async function loadInitial() {
      try {
        const [talRes, dashRes, vilRes] = await Promise.all([
          sevagapApi.getTalukas(),
          sevagapApi.getDashboardOverview(),
          sevagapApi.getVillages(),
        ]);
        if (!ignore) {
          setTalukas(talRes.data || []);
          setOverview(dashRes.data || null);
          setVillages(vilRes.data?.villages || []);
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    loadInitial();
    return () => {
      ignore = true;
    };
  }, []);

  const selectedTaluka = useMemo(() => {
    if (talukas.length === 0) return null;
    if (!talukaParam) return talukas[0];
    return (
      talukas.find(
        (t) =>
          t.taluka_id.toLowerCase() === talukaParam.toLowerCase() ||
          t.taluka_name.toLowerCase() === talukaParam.toLowerCase()
      ) || talukas[0]
    );
  }, [talukas, talukaParam]);

  const handleTalukaChange = (talukaId) => {
    setSearchParams({ taluka: talukaId });
    setCurrentPage(1);
  };

  const filteredVillages = useMemo(() => {
    let list = villages;
    if (villageTalukaFilter === 'selected' && selectedTaluka) {
      list = list.filter((v) => v.taluka_id === selectedTaluka.taluka_id);
    }
    if (matchedFilter === 'true') {
      list = list.filter((v) => v.has_matched_school_record === true);
    } else if (matchedFilter === 'false') {
      list = list.filter((v) => v.has_matched_school_record === false);
    }
    if (villageSearch.trim()) {
      const q = villageSearch.trim().toLowerCase();
      list = list.filter(
        (v) =>
          v.village_name_english.toLowerCase().includes(q) ||
          (v.village_name_local && v.village_name_local.includes(villageSearch.trim())) ||
          String(v.village_code).includes(q)
      );
    }
    return list;
  }, [villages, villageTalukaFilter, selectedTaluka, matchedFilter, villageSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredVillages.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedVillages = filteredVillages.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  if (loading || !selectedTaluka) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[40vh] space-y-3">
        <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-500 font-medium">Loading Nandurbar 6-Taluka &amp; 955-Village Explorer...</p>
      </div>
    );
  }

  const gapChartData = talukas.map((t) => ({
    name: t.taluka_name,
    gapIndex: Number(t.mean_measured_gap_index_0_to_1),
  }));

  const roadMeta = overview?.transportation?.meta;

  return (
    <div className="space-y-8">
      {/* Scope Banner */}
      <div className="p-3 bg-sky-50 border border-sky-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-sky-950">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded font-black bg-sky-700 text-white text-[10px] shrink-0">
            6 TALUKAS • 955 VILLAGES
          </span>
          <span>
            Taluka comparisons reflect the 4-indicator <strong>Relative Education Gap Index</strong> and <strong>Administrative Sanitation Coverage</strong>. Healthcare, Drinking Water, and Roads remain district-level context.
          </span>
        </div>
      </div>

      <SectionHeader
        badge="Nandurbar Taluka & Village Benchmarking"
        title="Taluka Disparity &amp; 955-Village Explorer"
        subtitle="Inspect relative education gaps, reported block sanitation, district-level service context, and village-level school matching"
        action={
          <div className="flex items-center gap-2">
            <label htmlFor="taluka-select" className="text-xs font-semibold text-slate-700">
              Select Taluka:
            </label>
            <select
              id="taluka-select"
              value={selectedTaluka.taluka_id}
              onChange={(e) => handleTalukaChange(e.target.value)}
              className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              {talukas.map((t) => (
                <option key={t.taluka_id} value={t.taluka_id}>
                  Rank #{t.relative_rank_1_highest_gap} — {t.taluka_name} ({t.total_villages} villages)
                </option>
              ))}
            </select>
          </div>
        }
      />

      {/* Selected Taluka Profile Spotlight */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                <MapPin className="w-3.5 h-3.5" />
                Nandurbar District (LGD 486)
              </span>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {selectedTaluka.intervention_priority_tier}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {selectedTaluka.taluka_name} Taluka
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              <strong>{selectedTaluka.total_villages}</strong> Master Villages ({selectedTaluka.villages_with_matched_school} matched,{' '}
              <strong>{selectedTaluka.villages_without_matched_school}</strong> unmatched records) •{' '}
              <strong>{selectedTaluka.total_schools}</strong> Schools ({selectedTaluka.village_matched_schools} rural village-matched)
            </p>
          </div>

          <div className="flex items-center gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div className="text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Relative Education Gap (0–1)
              </span>
              <span className="text-2xl font-black text-slate-900 font-mono">
                {Number(selectedTaluka.mean_measured_gap_index_0_to_1).toFixed(4)}
              </span>
              <span className="text-xs text-slate-500 block">
                Rank #{selectedTaluka.relative_rank_1_highest_gap} of 6 (Higher = Larger Gap)
              </span>
            </div>
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-white shadow-md ${
                selectedTaluka.intervention_priority_tier.includes('High')
                  ? 'bg-rose-600'
                  : selectedTaluka.intervention_priority_tier.includes('Moderate')
                  ? 'bg-amber-500'
                  : 'bg-emerald-600'
              }`}
            >
              <Award className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* 4 Measured Education Gap Indicators */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
            <School className="w-4 h-4 text-indigo-600" />
            <span>Four Indicators Defining the Relative Education Gap Index ({selectedTaluka.taluka_name})</span>
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
              <PercentageIndicator
                label="Unmatched Villages"
                value={Number(selectedTaluka.unmatched_village_pct)}
                target="Min-Max Normalized"
                status={selectedTaluka.unmatched_village_pct >= 20 ? 'caution' : selectedTaluka.unmatched_village_pct >= 10 ? 'warning' : 'good'}
              />
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
              <PercentageIndicator
                label="School Electricity Gap"
                value={Number(selectedTaluka.electricity_gap_pct)}
                target={`${selectedTaluka.electricity_gap_count} / ${selectedTaluka.total_schools} schools`}
                status={selectedTaluka.electricity_gap_pct >= 40 ? 'caution' : selectedTaluka.electricity_gap_pct >= 20 ? 'warning' : 'good'}
              />
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
              <PercentageIndicator
                label="School Internet Gap"
                value={Number(selectedTaluka.internet_gap_pct)}
                target={`${selectedTaluka.internet_gap_count} / ${selectedTaluka.total_schools} schools`}
                status={selectedTaluka.internet_gap_pct >= 60 ? 'caution' : selectedTaluka.internet_gap_pct >= 35 ? 'warning' : 'good'}
              />
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
              <PercentageIndicator
                label="School Road Access Gap"
                value={Number(selectedTaluka.road_gap_pct)}
                target={`${selectedTaluka.road_gap_count} / ${selectedTaluka.total_schools} schools`}
                status={selectedTaluka.road_gap_pct >= 15 ? 'caution' : selectedTaluka.road_gap_pct >= 5 ? 'warning' : 'good'}
              />
            </div>
          </div>
        </div>

        {/* Dedicated Taluka Sanitation + District-Only Service Context */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
          {/* Sanitation Section for Selected Taluka */}
          <div className="p-4 rounded-xl border border-purple-200 bg-purple-50/30 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-purple-900 uppercase">
                Sanitation — {selectedTaluka.taluka_name} Block
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                Administrative Reported
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="bg-white p-2.5 rounded-lg border border-purple-100">
                <span className="text-[10px] text-slate-500 block">Phase-I HH</span>
                <span className="font-bold font-mono text-slate-900">
                  {Number(selectedTaluka.total_households_phase_1).toLocaleString()}
                </span>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-purple-100">
                <span className="text-[10px] text-slate-500 block">Phase-II IHHL</span>
                <span className="font-bold font-mono text-slate-900">
                  {Number(selectedTaluka.ihhl_reported_phase_2).toLocaleString()}
                  {selectedTaluka.self_funded_ihhl > 0 ? ` (+${selectedTaluka.self_funded_ihhl})` : ''}
                </span>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-purple-100">
                <span className="text-[10px] text-slate-500 block">Combined Total</span>
                <span className="font-bold font-mono text-purple-800">
                  {Number(selectedTaluka.total_households_incl_self_funded).toLocaleString()}
                </span>
              </div>
            </div>
            <p className="text-[11px] text-purple-950/80 leading-relaxed">
              Reported at 100% administrative coverage in Phase-I &amp; Phase-II; includes community toilets in Phase-I and does not verify daily usage or village distribution.
            </p>
          </div>

          {/* District-Level Context Only (Healthcare, Water, Transport) */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
            <span className="text-xs font-bold text-slate-800 uppercase block">
              District-Level Context Only (No Taluka Disaggregation Available)
            </span>
            <div className="space-y-2 text-[11px] text-slate-700">
              <div className="flex items-start gap-2">
                <Activity className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Healthcare:</strong> 0 records officially assigned to individual talukas (16 district records total; only 4 have coordinates for preliminary road proximity).
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Droplet className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Drinking Water (JJM):</strong> District-level summary only (3,009 habitations, 10 non-PWS, 361,645 households, ~68.66% reported connections). No taluka values invented.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <RouteIcon className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Transportation (OSM Roads):</strong> {roadMeta?.master_feature_reported_km || 2501.46} km master total ({roadMeta?.category_summary_sum_km || 2501.49} km category sum; Δ 0.03 km) across 7,434 OSM lines at district level only.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Relative Gap Index Chart Across 6 Talukas */}
      <ReusableBarChart
        data={gapChartData}
        xKey="name"
        bars={[{ key: 'gapIndex', name: 'Relative Education Gap Index (0 to 1)', color: '#4f46e5' }]}
        height={300}
        title="Six-Taluka Relative Education Gap Index (Min-Max Normalized)"
        subtitle="1.0000 = highest measured gap in the 6-taluka Nandurbar set (Akrani); 0.0022 = lowest measured gap (Nandurbar Taluka)"
      />

      {/* 955-Village Explorer */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-slate-900">Nandurbar Village Education Matching Explorer</h3>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                Showing {filteredVillages.length} of {villages.length} Master Villages
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              &quot;No matched record&quot; indicates no UDISE+ rural school record matched that LGD villagecode (202 urban records lack villagecode); it does not establish absence of a physical school.
            </p>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Village taluka scope"
              value={villageTalukaFilter}
              onChange={(e) => {
                setVillageTalukaFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="selected">Selected Taluka ({selectedTaluka.taluka_name})</option>
              <option value="all">All 6 Talukas (955 Villages)</option>
            </select>

            <select
              aria-label="School match filter"
              value={matchedFilter}
              onChange={(e) => {
                setMatchedFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="all">All Villages</option>
              <option value="true">Has Matched Record (795)</option>
              <option value="false">No Matched Record (160)</option>
            </select>

            <div className="relative w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search English, Marathi, code..."
                value={villageSearch}
                onChange={(e) => {
                  setVillageSearch(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] bg-slate-50/70">
                <th className="py-2.5 px-3">Village Code</th>
                <th className="py-2.5 px-3">Village Name (English)</th>
                <th className="py-2.5 px-3">Local Name (Marathi)</th>
                <th className="py-2.5 px-3">Taluka</th>
                <th className="py-2.5 px-3 text-right">Matched Schools</th>
                <th className="py-2.5 px-3 text-center">Matching Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedVillages.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-400">
                    No villages match the current filter criteria.
                  </td>
                </tr>
              ) : (
                paginatedVillages.map((v) => (
                  <tr key={v.village_code} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-mono text-slate-500">{v.village_code}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">{v.village_name_english}</td>
                    <td className="py-2.5 px-3 text-slate-600">{v.village_name_local || '—'}</td>
                    <td className="py-2.5 px-3 text-slate-600">{v.taluka_name}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                      {v.matched_school_count}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {v.has_matched_school_record ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3 h-3" />
                          Matched Record
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800">
                          <AlertCircle className="w-3 h-3" />
                          No Matched Record
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-600">
          <span>
            Page <strong>{safePage}</strong> of <strong>{totalPages}</strong> ({filteredVillages.length} records)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
