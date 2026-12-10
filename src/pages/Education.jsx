import { useState, useEffect } from 'react';
import {
  School,
  ExternalLink,
  AlertCircle,
  RefreshCw,
  MapPin,
  Wifi,
  ShieldAlert,
} from 'lucide-react';
import SectionHeader from '../components/common/SectionHeader';
import SummaryCard from '../components/common/SummaryCard';
import ReusableBarChart from '../components/charts/ReusableBarChart';
import ReusablePieChart from '../components/charts/ReusablePieChart';
import { sevagapApi } from '../services/api';

export default function Education() {
  const [eduData, setEduData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadTrigger, setReloadTrigger] = useState(0);

  useEffect(() => {
    let ignore = false;
    async function loadData() {
      try {
        const res = await sevagapApi.getEducationData();
        if (!ignore) {
          setEduData(res.data);
          setError(null);
        }
      } catch (e) {
        if (!ignore) {
          console.error(e);
          setError('Unable to fetch education metrics from server. Displaying audited local mirror.');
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

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[40vh] space-y-3">
        <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-500 font-medium">Loading Nandurbar UDISE+ Education Analytics...</p>
      </div>
    );
  }

  if (error && !eduData) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-8 text-center max-w-lg mx-auto my-8">
        <AlertCircle className="w-8 h-8 text-rose-600 mx-auto mb-2" />
        <h3 className="text-sm font-bold text-rose-900 mb-1">Failed to Load Education Data</h3>
        <p className="text-xs text-rose-700 mb-4">{error}</p>
        <button
          onClick={handleRetry}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  const s = eduData?.districtSummary;
  const talukas = eduData?.talukaBreakdown || [];

  return (
    <div className="space-y-8">
      {/* Methodological Distinction Notice */}
      <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-lg flex items-start gap-2.5 text-xs text-indigo-950">
        <ShieldAlert className="w-4 h-4 text-indigo-700 shrink-0 mt-0.5" />
        <div>
          <strong>Data Matching Scope (UDISE+ 2025-26):</strong> Nandurbar has <strong>{s.total_schools.toLocaleString()}</strong> school records ({s.rural_matched_schools.toLocaleString()} rural records matched to <strong>{s.villages_with_matched_school}</strong> villages; <strong>{s.urban_unmatched_schools}</strong> urban records lack a <code>villagecode</code>).{' '}
          <strong>{s.villages_without_matched_school}</strong> of <strong>{s.total_villages}</strong> villages have zero matched school records—this reflects record matching only and does not prove absence of a school or nearby access.
        </div>
      </div>

      <SectionHeader
        badge="UDISE+ 2025-26 • Nandurbar (LGD 486)"
        title="School Infrastructure Gaps &amp; Village Matching"
        subtitle="Separating school records, village-matching coverage, and 6-taluka relative infrastructure gap indicators"
        action={
          <a
            href="https://udiseplus.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-blue-600 hover:text-blue-800 shadow-xs transition-colors"
          >
            <span>UDISE+ Portal</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        }
      />

      {/* 4 Separate Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          title="Total Cleaned School Records"
          value={s.total_schools.toLocaleString()}
          change={`${s.rural_matched_schools.toLocaleString()} rural matched`}
          benchmark={`${s.urban_unmatched_schools} urban (no villagecode)`}
          trend="neutral"
          sector="education"
          icon={School}
          description="Unique schools in Nandurbar_Education_Cleaned.csv (0 duplicates)."
        />
        <SummaryCard
          title="Matched Master Villages"
          value={`${s.villages_with_matched_school} / ${s.total_villages}`}
          change={`${((s.villages_with_matched_school / s.total_villages) * 100).toFixed(2)}% matched`}
          benchmark="Rural UDISE+ linkage"
          trend="up"
          sector="education"
          icon={MapPin}
          description="Unique LGD villagecodes represented by rural school records."
        />
        <SummaryCard
          title="Unmatched Village Records"
          value={String(s.villages_without_matched_school)}
          change={`${s.unmatched_villages_pct}% unmatched`}
          benchmark="Highest: Akrani (79 / 47.31%)"
          trend="caution"
          sector="education"
          icon={AlertCircle}
          description="Data-matching result only; does not prove lack of nearby schooling."
        />
        <SummaryCard
          title="District School Connectivity"
          value={`${s.school_electrification_rate}% Elec.`}
          change={`${s.internet_availability_rate}% Internet`}
          benchmark={`${s.all_weather_road_rate}% All-Weather Road`}
          trend="neutral"
          sector="education"
          icon={Wifi}
          description="Share of 2,099 school records reporting code 1 functional availability."
        />
      </div>

      {/* Charts Row 1: Taluka Facility Gaps + Rural/Urban & Matching Splits */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ReusableBarChart
            data={talukas}
            xKey="taluka"
            bars={[
              { key: 'electricity_gap_pct', name: 'Electricity Gap (%)', color: '#f59e0b' },
              { key: 'internet_gap_pct', name: 'Internet Gap (%)', color: '#6366f1' },
              { key: 'road_gap_pct', name: 'Road Gap (%)', color: '#0ea5e9' },
              { key: 'unmatched_village_pct', name: 'Unmatched Village (%)', color: '#ef4444' },
            ]}
            height={360}
            title="Four Measured Indicators of the Relative Education Gap Index by Taluka"
            subtitle="Percentage of school records lacking functional amenity (or villages without matched record)"
            unit="%"
          />
        </div>

        <div>
          <ReusablePieChart
            data={eduData?.villageMatchingSplit || []}
            title="Master Village Matching Split (955)"
            subtitle="795 villages matched to 1,897 rural schools vs 160 unmatched villages"
            height={360}
          />
        </div>
      </div>

      {/* Charts Row 2: Rural vs Urban Availability + School Typology Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ReusableBarChart
            data={eduData?.ruralUrbanComparison || []}
            xKey="indicator"
            bars={[
              { key: 'ruralPct', name: 'Rural Schools Available (%)', color: '#10b981' },
              { key: 'urbanPct', name: 'Urban Schools Available (%)', color: '#3b82f6' },
            ]}
            height={330}
            title="Rural (1,897) vs Urban (202) School Infrastructure Availability (%)"
            subtitle="Describes school records; percentages do not measure student-level capacity or quality"
            unit="%"
          />
        </div>

        <div>
          <ReusablePieChart
            data={eduData?.schoolMatchingSplit || []}
            title="School Record Split (2,099 Total)"
            subtitle="1,897 rural records with villagecode vs 202 urban records without villagecode"
            height={330}
          />
        </div>
      </div>

      {/* Full 6-Taluka Facility Gap Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-6">
        <div className="mb-4">
          <h3 className="text-base font-bold text-slate-900">Complete Six-Taluka Education Infrastructure Gap Breakdown</h3>
          <p className="text-xs text-slate-500">
            Ranked #1 (Highest Relative Gap: Akrani 1.0000) to #6 (Lowest Relative Gap: Nandurbar 0.0022). Packaged-water gap remains provisional.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] bg-slate-50/70">
                <th className="py-2.5 px-2.5">Rank</th>
                <th className="py-2.5 px-2.5">Taluka</th>
                <th className="py-2.5 px-2.5 text-right">Schools (Rural/Total)</th>
                <th className="py-2.5 px-2.5 text-right">Villages (Unmatched)</th>
                <th className="py-2.5 px-2.5 text-right">Elec. Gap</th>
                <th className="py-2.5 px-2.5 text-right">Internet Gap</th>
                <th className="py-2.5 px-2.5 text-right">Road Gap</th>
                <th className="py-2.5 px-2.5 text-right">Ramps Gap</th>
                <th className="py-2.5 px-2.5 text-right">Library Gap</th>
                <th className="py-2.5 px-2.5 text-right">Playground Gap</th>
                <th className="py-2.5 px-2.5 text-right">Gap Index</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {talukas.map((t) => (
                <tr key={t.taluka} className="hover:bg-slate-50">
                  <td className="py-2.5 px-2.5 font-mono font-bold text-slate-500">#{t.relative_rank_1_highest_gap}</td>
                  <td className="py-2.5 px-2.5 font-bold text-slate-900">{t.taluka}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono">
                    {t.village_matched_schools} / {t.total_schools}
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono">
                    {t.total_villages} ({t.villages_without_matched_school})
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono">{t.electricity_gap_pct}%</td>
                  <td className="py-2.5 px-2.5 text-right font-mono">{t.internet_gap_pct}%</td>
                  <td className="py-2.5 px-2.5 text-right font-mono">{t.road_gap_pct}%</td>
                  <td className="py-2.5 px-2.5 text-right font-mono">{t.ramps_gap_pct}%</td>
                  <td className="py-2.5 px-2.5 text-right font-mono">{t.library_gap_pct}%</td>
                  <td className="py-2.5 px-2.5 text-right font-mono">{t.playground_gap_pct}%</td>
                  <td className="py-2.5 px-2.5 text-right font-mono font-bold text-indigo-700">
                    {Number(t.mean_measured_gap_index_0_to_1).toFixed(4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
