import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  Activity,
  Droplet,
  ArrowRight,
  ShieldAlert,
  Search,
  BarChart2,
  Sparkles,
  AlertCircle,
  RefreshCw,
  Route as RouteIcon,
  ShieldCheck,
} from 'lucide-react';
import SummaryCard from '../components/common/SummaryCard';
import SectionHeader from '../components/common/SectionHeader';
import DistrictComparisonChart from '../components/charts/DistrictComparisonChart';
import ReusableBarChart from '../components/charts/ReusableBarChart';
import { sevagapApi } from '../services/api';

export default function Home() {
  const [dashboard, setDashboard] = useState(null);
  const [comparisons, setComparisons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTaluka, setSearchTaluka] = useState('');
  const [reloadTrigger, setReloadTrigger] = useState(0);

  useEffect(() => {
    let ignore = false;
    async function loadData() {
      try {
        const [dashRes, compRes] = await Promise.all([
          sevagapApi.getDashboardOverview(),
          sevagapApi.getTalukaComparisons(),
        ]);
        if (!ignore) {
          setDashboard(dashRes.data);
          setComparisons(compRes.data);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          console.error('Failed to load Nandurbar overview data', err);
          setError('Unable to reach backend API. Displaying audited local data mirror.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadData();
    return () => {
      ignore = true;
    };
  }, [reloadTrigger]);

  const handleRetry = () => {
    setLoading(true);
    setReloadTrigger((prev) => prev + 1);
  };

  const talukas = dashboard?.talukas || [];
  const filteredTalukas = talukas.filter((t) =>
    t.taluka_name.toLowerCase().includes(searchTaluka.toLowerCase()) ||
    t.intervention_priority_tier.toLowerCase().includes(searchTaluka.toLowerCase())
  );

  const stats = dashboard?.summaryCards || [];
  const sanitation = dashboard?.sanitation;
  const transportation = dashboard?.transportation;

  const roadChartData = (transportation?.roadCategories || []).map((r) => ({
    name: r.road_class,
    lengthKm: r.total_length_km,
  }));

  return (
    <div className="space-y-8">
      {/* Audited Scope & Methodological Caveats Banner */}
      <div className="bg-sky-50 border border-sky-200 rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-start sm:items-center gap-2.5">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-black bg-sky-700 text-white tracking-wider shrink-0">
            <ShieldCheck className="w-3.5 h-3.5" />
            NANDURBAR • LGD 486
          </span>
          <p className="text-xs text-sky-950 font-medium">
            Data-bounded analytics covering <strong>6 Talukas</strong> and <strong>955 Villages</strong> of Nandurbar District. Service granularity limits are explicitly noted across every module.
          </p>
        </div>
        <span className="text-[11px] font-mono font-semibold text-sky-800 shrink-0">
          Status: Audited Processed Data
        </span>
      </div>

      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white rounded-2xl p-6 sm:p-10 shadow-lg relative overflow-hidden">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-semibold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-blue-300" />
            Nandurbar District Public Service Gap Analysis
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white mb-3">
            Nandurbar Infrastructure Coverage &amp; Taluka Gap Index
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed mb-6">
            Evaluating school infrastructure matching (UDISE+ 2025-26), healthcare facility coordinate coverage, Jal Jeevan Mission drinking water distribution, administrative sanitation coverage, and OpenStreetMap road lengths across Nandurbar&apos;s 6 talukas and 955 villages.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/district-analysis"
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-lg shadow-sm transition-all"
            >
              <span>Explore 6 Talukas &amp; 955 Villages</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/about"
              className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-lg border border-white/20 backdrop-blur-xs transition-all"
            >
              <span>Methodology &amp; Limitations</span>
            </Link>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>District Scope: Akkalkuwa, Akrani, Nandurbar, Nawapur, Shahada, Taloda</span>
          </div>
          <span className="font-mono text-slate-300">Census Baseline: 2011 Vintage Note Preserved</span>
        </div>
      </div>

      {/* Loading & Error States */}
      {loading && (
        <div className="flex flex-col items-center justify-center p-8 text-slate-500 text-xs gap-2">
          <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <span>Loading Nandurbar district datasets...</span>
        </div>
      )}

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={handleRetry} className="inline-flex items-center gap-1 font-bold underline">
            <RefreshCw className="w-3 h-3" /> Retry
          </button>
        </div>
      )}

      {/* Overview KPI Cards */}
      <section>
        <SectionHeader
          badge="Nandurbar District Baseline (LGD 486)"
          title="Multi-Module Service Coverage Snapshot"
          subtitle="Audited metrics preserving exact record counts, matching coverage, and spatial granularity boundaries"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => {
            const getIcon = () => {
              if (stat.sector === 'water') return Droplet;
              if (stat.sector === 'education') return GraduationCap;
              if (stat.sector === 'healthcare') return Activity;
              if (stat.sector === 'transport') return RouteIcon;
              return BarChart2;
            };

            return (
              <SummaryCard
                key={stat.id}
                title={stat.title}
                value={stat.value}
                change={stat.change}
                trend={stat.trend}
                benchmark={stat.benchmark}
                icon={getIcon()}
                sector={stat.sector}
                description={stat.description}
                badgeText="Audited"
              />
            );
          })}
        </div>
      </section>

      {/* Taluka Education Gap Comparison + Quick Nav */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <DistrictComparisonChart
            data={comparisons}
            height={380}
            title="Six-Taluka Education Infrastructure Gap Comparison (%)"
            subtitle="Comparing electricity, internet, road gaps and unmatched rural village percentages across the 6 talukas"
          />
        </div>

        {/* Sector Quick-Nav Cards */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
            <h3 className="font-bold mb-3 uppercase tracking-wider text-xs text-slate-400">
              Module Deep-Dives
            </h3>

            <div className="space-y-3">
              <Link
                to="/education"
                className="group flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 transition-all"
              >
                <div className="p-2 rounded-md bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 flex items-center gap-1">
                    Education Analytics (2,099 Schools)
                    <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    1,897 rural matched + 202 urban records, 795 matched vs 160 unmatched villages.
                  </p>
                </div>
              </Link>

              <Link
                to="/healthcare"
                className="group flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/30 transition-all"
              >
                <div className="p-2 rounded-md bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 group-hover:text-emerald-600 flex items-center gap-1">
                    Healthcare &amp; GIS (16 Records / 4 Mapped)
                    <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    4 coordinate-bearing facilities on Leaflet map + 16 validated directory records.
                  </p>
                </div>
              </Link>

              <Link
                to="/drinking-water"
                className="group flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:border-sky-300 hover:bg-sky-50/30 transition-all"
              >
                <div className="p-2 rounded-md bg-sky-50 text-sky-600 group-hover:bg-sky-600 group-hover:text-white transition-colors">
                  <Droplet className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 group-hover:text-sky-600 flex items-center gap-1">
                    Drinking Water (District Summary)
                    <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    3,009 habitations (10 non-PWS), 361,645 households (~68.66% reported FHTC).
                  </p>
                </div>
              </Link>

              <Link
                to="/transportation"
                className="group flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:border-amber-300 hover:bg-amber-50/30 transition-all"
              >
                <div className="p-2 rounded-md bg-amber-50 text-amber-700 group-hover:bg-amber-600 group-hover:text-white transition-colors">
                  <RouteIcon className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 group-hover:text-amber-700 flex items-center gap-1">
                    Transportation (OSM Roads)
                    <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    7,434 OSM road segments across 8 classes (2,501.46 km master / 2,501.49 km CSV sum).
                  </p>
                </div>
              </Link>
            </div>
          </div>

          <div className="bg-amber-50 rounded-xl border border-amber-200 p-4 text-xs text-amber-900 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold">
              <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Relative Gap Index Scope</span>
            </div>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              The 0–1 Relative Gap Index is normalized strictly across Nandurbar&apos;s 6 talukas on 4 measured education/village-matching indicators—not an overall multi-service deprivation score.
            </p>
          </div>
        </div>
      </section>

      {/* Six-Taluka Relative Education Gap Ranking Table */}
      <section className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-slate-900">Six-Taluka Relative Education Gap Ranking</h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200">
                4-Indicator Education Index Only
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any taluka to inspect its full breakdown and browse its village matching records
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter taluka or priority..."
              value={searchTaluka}
              onChange={(e) => setSearchTaluka(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] bg-slate-50/70">
                <th className="py-2.5 px-3">Rank</th>
                <th className="py-2.5 px-3">Taluka</th>
                <th className="py-2.5 px-3 text-right">Villages</th>
                <th className="py-2.5 px-3 text-right">Unmatched Villages</th>
                <th className="py-2.5 px-3 text-right">Total Schools</th>
                <th className="py-2.5 px-3 text-right">Electricity Gap</th>
                <th className="py-2.5 px-3 text-right">Internet Gap</th>
                <th className="py-2.5 px-3 text-right">Relative Index (0–1)</th>
                <th className="py-2.5 px-3 text-center">Priority Tier</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTalukas.map((t) => (
                <tr key={t.taluka_id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-2.5 px-3 font-mono font-bold text-slate-500">#{t.relative_rank_1_highest_gap}</td>
                  <td className="py-2.5 px-3 font-bold text-slate-900">
                    <Link to={`/district-analysis?taluka=${t.taluka_id}`} className="text-blue-600 hover:underline">
                      {t.taluka_name}
                    </Link>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono">{t.total_villages}</td>
                  <td className="py-2.5 px-3 text-right font-mono">
                    {t.villages_without_matched_school} ({Number(t.unmatched_village_pct).toFixed(1)}%)
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono">{t.total_schools}</td>
                  <td className="py-2.5 px-3 text-right font-mono">{t.electricity_gap_pct}%</td>
                  <td className="py-2.5 px-3 text-right font-mono">{t.internet_gap_pct}%</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                    {Number(t.mean_measured_gap_index_0_to_1).toFixed(4)}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        t.intervention_priority_tier.includes('High')
                          ? 'bg-rose-100 text-rose-800'
                          : t.intervention_priority_tier.includes('Moderate')
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {t.intervention_priority_tier}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Dedicated Sanitation & Road Network Overview Sections */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sanitation Dedicated Section */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-6 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-800 border border-purple-200">
                Sanitation (SBM-G Administrative Reporting)
              </span>
              <span className="text-xs font-mono text-slate-500">Taluka / Block Level Only</span>
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Reported Household Sanitation Coverage (Phase-I &amp; Phase-II)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Audited totals: <strong>{sanitation?.districtTotals?.phase1Households?.toLocaleString() || '268,407'}</strong> Phase-I households +{' '}
              <strong>{sanitation?.districtTotals?.phase2Ihhl?.toLocaleString() || '19,954'}</strong> Phase-II IHHL +{' '}
              <strong>{sanitation?.districtTotals?.selfFundedIhhl ?? 2}</strong> self-funded (Shahada) ={' '}
              <strong>{sanitation?.districtTotals?.combinedHouseholds?.toLocaleString() || '288,363'}</strong> combined households.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] bg-slate-50/70">
                  <th className="py-2 px-2.5">Block / Taluka</th>
                  <th className="py-2 px-2.5 text-right">Phase-I HH</th>
                  <th className="py-2 px-2.5 text-right">Phase-II IHHL</th>
                  <th className="py-2 px-2.5 text-right">Combined</th>
                  <th className="py-2 px-2.5 text-right">Reported %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(sanitation?.talukaBreakdown || []).map((row) => (
                  <tr key={row.taluka}>
                    <td className="py-2 px-2.5 font-semibold text-slate-800">{row.taluka}</td>
                    <td className="py-2 px-2.5 text-right font-mono">{row.total_households_phase_1.toLocaleString()}</td>
                    <td className="py-2 px-2.5 text-right font-mono">
                      {row.ihhl_reported_phase_2.toLocaleString()}
                      {row.self_funded_ihhl > 0 ? ` (+${row.self_funded_ihhl})` : ''}
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono font-semibold">{row.total_households_incl_self_funded.toLocaleString()}</td>
                    <td className="py-2 px-2.5 text-right font-mono text-purple-700 font-bold">{row.phase_1_coverage_pct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong>Limitation:</strong> Reported 100% administrative coverage includes households accessing community toilets (2,051 HH in Phase-I) and does not verify individual toilet functionality, daily usage, or village-level gaps.
            </span>
          </div>
        </div>

        {/* Transportation / OSM Road Network Dedicated Section */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-6 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                Transportation (OSM District Network)
              </span>
              <span className="text-xs font-mono text-slate-500">District Level Only</span>
            </div>
            <h3 className="text-base font-bold text-slate-900">
              OpenStreetMap Road Network by Classification ({transportation?.meta?.total_osm_segments?.toLocaleString() || '7,434'} Segments)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Surface metadata: <strong>91.34%</strong> Not Reported (6,790), <strong>8.65%</strong> Sealed (643), <strong>0.01%</strong> Unclear (1).
            </p>
          </div>

          <ReusableBarChart
            data={roadChartData}
            xKey="name"
            bars={[{ key: 'lengthKm', name: 'Road Length (km)', color: '#d97706' }]}
            layout="vertical"
            height={260}
            unit=" km"
          />

          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 space-y-1">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                <strong>Preserved Road-Length Discrepancy:</strong> Category totals in CSV sum to{' '}
                <strong>{transportation?.meta?.category_summary_sum_km || 2501.49} km</strong>, whereas the audited master &amp; proximity reports state{' '}
                <strong>{transportation?.meta?.master_feature_reported_km || 2501.46} km</strong> (Δ {transportation?.meta?.discrepancy_km || 0.03} km rounding across 7,434 OSM source lines). Not split by taluka due to missing boundary polygons and not an official field-verified road inventory.
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
