import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Route as RouteIcon,
  Layers,
  AlertCircle,
  RefreshCw,
  ShieldAlert,
  MapPin,
  ArrowRight,
  GitBranch,
} from 'lucide-react';
import SectionHeader from '../components/common/SectionHeader';
import SummaryCard from '../components/common/SummaryCard';
import ReusableBarChart from '../components/charts/ReusableBarChart';
import ReusablePieChart from '../components/charts/ReusablePieChart';
import { sevagapApi } from '../services/api';

const SURFACE_COLORS = {
  'Not Reported': '#94a3b8',
  Sealed: '#10b981',
  'Unclear / Requires Verification': '#f59e0b',
};

export default function Transportation() {
  const [transportData, setTransportData] = useState(null);
  const [mappedHospitals, setMappedHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadTrigger, setReloadTrigger] = useState(0);

  useEffect(() => {
    let ignore = false;
    async function loadData() {
      try {
        const [trpRes, hltRes] = await Promise.all([
          sevagapApi.getTransportationData(),
          sevagapApi.getHealthcareData(),
        ]);
        if (!ignore) {
          setTransportData(trpRes.data);
          setMappedHospitals(hltRes.data?.mappedFacilities || []);
          setError(null);
        }
      } catch (e) {
        if (!ignore) {
          console.error(e);
          setError('Unable to fetch transportation data from server. Displaying audited local mirror.');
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
        <div className="w-8 h-8 border-3 border-amber-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-500 font-medium">Loading Nandurbar OSM Road Network Analytics...</p>
      </div>
    );
  }

  if (error && !transportData) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-8 text-center max-w-lg mx-auto my-8">
        <AlertCircle className="w-8 h-8 text-rose-600 mx-auto mb-2" />
        <h3 className="text-sm font-bold text-rose-900 mb-1">Failed to Load Transportation Data</h3>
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

  const meta = transportData?.meta || {};
  const categories = transportData?.roadCategories || [];
  const surfaces = transportData?.surfaceSummary || [];

  const barData = categories.map((c) => ({
    name: c.road_class,
    totalLengthKm: Number(c.total_length_km),
    segments: Number(c.road_segment_count),
  }));

  const surfacePieData = surfaces.map((s) => ({
    name: s.surface_category,
    value: Number(s.road_segment_count),
    color: SURFACE_COLORS[s.surface_category] || '#64748b',
  }));

  const villageRoad = categories.find((c) => c.road_class === 'Village road');
  const sealedSurface = surfaces.find((s) => s.surface_category === 'Sealed');

  return (
    <div className="space-y-8">
      {/* Granularity & Discrepancy Notice */}
      <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2.5 text-xs text-amber-950">
        <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p>
            <strong>District-Level OSM Network Only (Not Split by Taluka):</strong> OpenStreetMap-derived road records ({Number(meta.total_osm_segments || 7434).toLocaleString()} features: 7,420 LineStrings + 14 MultiLineStrings expanded to 7,450 geometries) are not an official field-verified road inventory and cannot be allocated per taluka because official polygon boundary files are unavailable.
          </p>
          <p>
            <strong>Preserved Road-Length Discrepancy:</strong> Category totals sum to{' '}
            <strong>{meta.category_summary_sum_km || 2501.49} km</strong>, whereas the audited master feature &amp; proximity reports record{' '}
            <strong>{meta.master_feature_reported_km || 2501.46} km</strong> (Δ {meta.discrepancy_km || 0.03} km rounding variance).
          </p>
        </div>
      </div>

      <SectionHeader
        badge="OpenStreetMap Network • District Level Only"
        title="Nandurbar Transportation &amp; Road Network Overview"
        subtitle="Analyzing road-class distribution, surface reporting metadata, and preliminary healthcare proximity across 7,434 OSM records"
        action={
          <Link
            to="/healthcare"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-amber-700 hover:text-amber-900 shadow-xs transition-colors"
          >
            <span>Healthcare Proximity Map</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        }
      />

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          title="Mapped Road Length (Master)"
          value={`${Number(meta.master_feature_reported_km || 2501.46).toLocaleString()} km`}
          change={`${Number(meta.total_osm_segments || 7434).toLocaleString()} OSM records`}
          benchmark={`CSV sum: ${meta.category_summary_sum_km || 2501.49} km (Δ ${meta.discrepancy_km || 0.03} km)`}
          trend="neutral"
          sector="transport"
          icon={RouteIcon}
          description="Total mapped district OSM length; not an official PWD inventory."
        />
        <SummaryCard
          title="Expanded Line Geometries"
          value="7,450"
          change="7,420 LineStrings"
          benchmark="14 MultiLineStrings expanded"
          trend="neutral"
          sector="transport"
          icon={GitBranch}
          description="0 invalid geometries reported in OSM parsing audit."
        />
        <SummaryCard
          title="Sealed Road Surface"
          value={`${sealedSurface ? sealedSurface.percentage : 8.65}%`}
          change={`${sealedSurface ? sealedSurface.road_segment_count : 643} segments sealed`}
          benchmark="91.34% Not Reported (6,790)"
          trend="caution"
          sector="transport"
          icon={Layers}
          description="Surface metadata is mostly unrecorded in raw OSM source tags."
        />
        <SummaryCard
          title="Village Road Class"
          value={`${villageRoad ? villageRoad.total_length_km.toLocaleString() : '1,322.96'} km`}
          change={`${villageRoad ? villageRoad.road_segment_count.toLocaleString() : '5,998'} segments`}
          benchmark={`Avg ${villageRoad ? villageRoad.average_length_km : 0.221} km / segment`}
          trend="neutral"
          sector="transport"
          icon={MapPin}
          description="OSM-derived highway category; not an official road classification."
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ReusableBarChart
            data={barData}
            xKey="name"
            bars={[{ key: 'totalLengthKm', name: 'Total Length (km)', color: '#d97706' }]}
            layout="vertical"
            height={360}
            title="Road Length Distribution Across 8 OSM Road Classes (km)"
            subtitle="Village roads and cart tracks account for over 75% of mapped district length"
            unit=" km"
          />
        </div>

        <div>
          <ReusablePieChart
            data={surfacePieData}
            title="OSM Surface Attribute Completeness"
            subtitle="Share of 7,434 road segments by reported surface tag"
            height={360}
          />
        </div>
      </div>

      {/* Complete 8-Category Road Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-6">
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">District Road Length Summary by Category</h3>
            <p className="text-xs text-slate-500">
              Exact figures from Nandurbar_Road_Length_Summary_By_Category.csv (rounding sum 2,501.49 km vs master 2,501.46 km)
            </p>
          </div>
          <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
            Granularity: District Level Only
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] bg-slate-50/70">
                <th className="py-2.5 px-3">Road Class (OSM Derived)</th>
                <th className="py-2.5 px-3 text-right">Segment Count</th>
                <th className="py-2.5 px-3 text-right">Total Length (km)</th>
                <th className="py-2.5 px-3 text-right">Average Length (km)</th>
                <th className="py-2.5 px-3 text-right">Share of Total Length</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categories.map((cat) => (
                <tr key={cat.road_class} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-bold text-slate-900">{cat.road_class}</td>
                  <td className="py-2.5 px-3 text-right font-mono">{cat.road_segment_count.toLocaleString()}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-900">
                    {Number(cat.total_length_km).toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                    {Number(cat.average_length_km).toFixed(3)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-amber-700 font-semibold">
                    {((Number(cat.total_length_km) / Number(meta.category_summary_sum_km || 2501.49)) * 100).toFixed(2)}%
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-bold border-t-2 border-slate-200">
                <td className="py-2.5 px-3 text-slate-900">
                  Category CSV Total (Master Audit Total: {meta.master_feature_reported_km || 2501.46} km)
                </td>
                <td className="py-2.5 px-3 text-right font-mono">
                  {Number(meta.total_osm_segments || 7434).toLocaleString()}
                </td>
                <td className="py-2.5 px-3 text-right font-mono">
                  {Number(meta.category_summary_sum_km || 2501.49).toFixed(2)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono">—</td>
                <td className="py-2.5 px-3 text-right font-mono">100.00%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Preliminary Road Proximity for the 4 Mapped Hospitals */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Preliminary Hospital Road-Proximity Context (4 Coordinate-Bearing Facilities Only)
            </h3>
            <p className="text-xs text-slate-500">
              Approximate straight-line distance from facility coordinates to nearest mapped OSM geometry—NOT driving distance or travel time
            </p>
          </div>
          <Link to="/healthcare" className="text-xs font-semibold text-blue-600 hover:underline">
            View Full 16-Record Healthcare Directory →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {mappedHospitals.map((fac) => (
            <div key={fac.hospital_name} className="p-4 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1.5">
              <div className="text-xs font-bold text-slate-900">{fac.hospital_name}</div>
              <div className="text-[11px] text-slate-500">
                Provisional Loc: {fac.provisional_location} (PIN {fac.pincode})
              </div>
              <div className="text-sm font-black font-mono text-amber-700 pt-1">
                {fac.approx_nearest_road_km} km
              </div>
              <div className="text-[11px] text-slate-600">
                Nearest Class: <strong>{fac.nearest_road_class}</strong>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
