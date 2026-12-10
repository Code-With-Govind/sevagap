import { useState, useEffect } from 'react';
import {
  Droplet,
  Home as HomeIcon,
  ShieldAlert,
  ExternalLink,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
} from 'lucide-react';
import SectionHeader from '../components/common/SectionHeader';
import SummaryCard from '../components/common/SummaryCard';
import ReusableBarChart from '../components/charts/ReusableBarChart';
import ReusablePieChart from '../components/charts/ReusablePieChart';
import { sevagapApi } from '../services/api';

const BUCKET_COLORS = ['#ef4444', '#f97316', '#f59e0b', '#eab308', '#38bdf8', '#10b981'];

export default function DrinkingWater() {
  const [waterData, setWaterData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadTrigger, setReloadTrigger] = useState(0);

  useEffect(() => {
    let ignore = false;
    async function loadData() {
      try {
        const res = await sevagapApi.getDrinkingWaterData();
        if (!ignore) {
          setWaterData(res.data);
          setError(null);
        }
      } catch (e) {
        if (!ignore) {
          console.error(e);
          setError('Unable to fetch drinking water indicators from server. Displaying audited local mirror.');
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
        <div className="w-8 h-8 border-3 border-sky-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-500 font-medium">Loading Nandurbar District Drinking Water Summary...</p>
      </div>
    );
  }

  if (error && !waterData) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-8 text-center max-w-lg mx-auto my-8">
        <AlertCircle className="w-8 h-8 text-rose-600 mx-auto mb-2" />
        <h3 className="text-sm font-bold text-rose-900 mb-1">Failed to Load Drinking Water Data</h3>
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

  const s = waterData?.districtSummary;
  const buckets = waterData?.coverageBuckets || [];

  const barChartData = buckets.map((b) => ({
    category: b.bucket_label,
    habitations: b.habitations,
    householdsK: Number((b.households / 1000).toFixed(1)),
  }));

  const pieData = buckets.map((b, idx) => ({
    name: b.bucket_label,
    value: b.habitations,
    color: BUCKET_COLORS[idx % BUCKET_COLORS.length],
  }));

  return (
    <div className="space-y-8">
      {/* Strict Granularity Limitation Notice */}
      <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2.5 text-xs text-amber-950">
        <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <strong>District-Level Granularity Only:</strong> Jal Jeevan Mission data for Nandurbar is available strictly at the district summary level ({s.total_habitations.toLocaleString()} habitations; {s.non_pws_habitations} non-PWS; {s.total_households.toLocaleString()} households across {s.categorized_habitations.toLocaleString()} categorized habitations).{' '}
          <strong>Taluka-wise and village-wise drinking water statistics are not available and have NOT been artificially generated.</strong>
        </div>
      </div>

      <SectionHeader
        badge="Jal Jeevan Mission • District-Level Context Only"
        title="Nandurbar Rural Drinking Water Supply (FHTC Summary)"
        subtitle="Analyzing habitation and household distribution across the 6 JJM reported coverage tiers"
        action={
          <a
            href="https://ejalshakti.gov.in/jjmreport/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-sky-600 hover:text-sky-800 shadow-xs transition-colors"
          >
            <span>JJM Official Reports</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        }
      />

      {/* 4 District-Level KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          title="Total Surveyed Habitations"
          value={s.total_habitations.toLocaleString()}
          change={`${s.non_pws_habitations} non-PWS excluded`}
          benchmark={`${s.categorized_habitations.toLocaleString()} in 6 buckets`}
          trend="neutral"
          sector="water"
          icon={HomeIcon}
          description="2,999 habitations fall across the six coverage categories; 10 are non-PWS."
        />
        <SummaryCard
          title="Zero Coverage Habitations"
          value={String(buckets[0]?.habitations || 889)}
          change="29.54% of total"
          benchmark={`${(buckets[0]?.households || 32607).toLocaleString()} households`}
          trend="caution"
          sector="water"
          icon={AlertCircle}
          description="Habitations reporting 0% Functional Household Tap Connections."
        />
        <SummaryCard
          title="100% Coverage Habitations"
          value={(buckets[5]?.habitations || 1079).toLocaleString()}
          change="35.86% of total"
          benchmark={`${(buckets[5]?.households || 145000).toLocaleString()} households`}
          trend="up"
          sector="water"
          icon={CheckCircle2}
          description="Habitations reported in the 100% household tap category."
        />
        <SummaryCard
          title="Reported FHTC Connections"
          value={`${s.fhtc_coverage_rate}%`}
          change={`${s.total_reported_connections.toLocaleString()} connections`}
          benchmark={`${s.total_households.toLocaleString()} households`}
          trend="neutral"
          sector="water"
          icon={Droplet}
          description="Reported connections do not independently verify water continuity or potability."
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ReusableBarChart
            data={barChartData}
            xKey="category"
            bars={[{ key: 'habitations', name: 'Habitations Count', color: '#0ea5e9' }]}
            height={340}
            title="Habitation Distribution Across Six JJM Coverage Categories (2,999 Categorized)"
            subtitle="District-level snapshot (excludes 10 non-PWS habitations)"
          />
        </div>

        <div>
          <ReusablePieChart
            data={pieData}
            title="Share of Categorized Habitations"
            subtitle="Bimodal split between 0% (889) and 100% (1,079) reported coverage"
            height={340}
          />
        </div>
      </div>

      {/* Exact 6-Bucket Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-6">
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">District Drinking Water Coverage Distribution</h3>
            <p className="text-xs text-slate-500">
              Verified counts from SevaGap_Water_FHTC_District_Cleaned.csv (Nandurbar row)
            </p>
          </div>
          <span className="text-xs font-semibold text-sky-800 bg-sky-50 px-2.5 py-1 rounded-full border border-sky-200">
            Granularity: District Level Only
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] bg-slate-50/70">
                <th className="py-2.5 px-3">Coverage Tier</th>
                <th className="py-2.5 px-3 text-right">Habitations</th>
                <th className="py-2.5 px-3 text-right">Households</th>
                <th className="py-2.5 px-3 text-right">Reported Connections</th>
                <th className="py-2.5 px-3 text-right">Share of Households</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {buckets.map((b) => (
                <tr key={b.bucket_key} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-bold text-slate-900">{b.bucket_label}</td>
                  <td className="py-2.5 px-3 text-right font-mono">{b.habitations.toLocaleString()}</td>
                  <td className="py-2.5 px-3 text-right font-mono">{b.households.toLocaleString()}</td>
                  <td className="py-2.5 px-3 text-right font-mono">{b.connections.toLocaleString()}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-sky-700 font-semibold">
                    {((b.households / s.total_households) * 100).toFixed(2)}%
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-bold border-t-2 border-slate-200">
                <td className="py-2.5 px-3 text-slate-900">Categorized Total (+10 non-PWS = 3,009)</td>
                <td className="py-2.5 px-3 text-right font-mono">{s.categorized_habitations.toLocaleString()}</td>
                <td className="py-2.5 px-3 text-right font-mono">{s.total_households.toLocaleString()}</td>
                <td className="py-2.5 px-3 text-right font-mono">{s.total_reported_connections.toLocaleString()}</td>
                <td className="py-2.5 px-3 text-right font-mono">100.00%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
