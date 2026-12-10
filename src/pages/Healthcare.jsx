import { useState, useEffect } from 'react';
import {
  Hospital,
  AlertTriangle,
  MapPin,
  ShieldCheck,
  RefreshCw,
  Navigation,
} from 'lucide-react';
import SectionHeader from '../components/common/SectionHeader';
import SummaryCard from '../components/common/SummaryCard';
import ReusableBarChart from '../components/charts/ReusableBarChart';
import ReusablePieChart from '../components/charts/ReusablePieChart';
import HealthcareMap from '../components/dashboard/HealthcareMap';
import { sevagapApi } from '../services/api';

export default function Healthcare() {
  const [healthData, setHealthData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadTrigger, setReloadTrigger] = useState(0);

  useEffect(() => {
    let ignore = false;
    async function loadData() {
      try {
        const res = await sevagapApi.getHealthcareData();
        if (!ignore) {
          setHealthData(res.data);
          setError(null);
        }
      } catch (e) {
        if (!ignore) {
          console.error(e);
          setError('Unable to fetch healthcare metrics from backend. Displaying audited local mirror.');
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
        <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-500 font-medium">Loading Nandurbar Healthcare Directory &amp; GIS Layer...</p>
      </div>
    );
  }

  if (error && !healthData) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-8 text-center max-w-lg mx-auto my-8">
        <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto mb-2" />
        <h3 className="text-sm font-bold text-rose-900 mb-1">Failed to Load Healthcare Data</h3>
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

  const s = healthData?.districtSummary;
  const mappedFacilities = healthData?.mappedFacilities || [];
  const allValidated = healthData?.allValidatedFacilities || [];

  const proximityChartData = mappedFacilities.map((f) => ({
    name: f.hospital_name,
    nearestRoadKm: Number(f.approx_nearest_road_km),
  }));

  const pincodeCounts = {};
  for (const fac of allValidated) {
    const pin = fac.pincode ? `PIN ${fac.pincode}` : 'Unknown PIN';
    if (!pincodeCounts[pin]) {
      pincodeCounts[pin] = { pincode: pin, total: 0, mapped: 0, missing: 0 };
    }
    pincodeCounts[pin].total += 1;
    if (fac.has_coordinates) {
      pincodeCounts[pin].mapped += 1;
    } else {
      pincodeCounts[pin].missing += 1;
    }
  }
  const pincodeDistributionData = Object.values(pincodeCounts).sort((a, b) => b.total - a.total);

  const provisionalBarData = (healthData?.provisionalLocationBreakdown || []).map((item) => ({
    group: item.name.replace(' (Provisional Address Text)', '').replace(' (Ambiguous Address)', ''),
    facilities: item.value,
  }));

  return (
    <div className="space-y-8">
      {/* Critical Distinction Notice */}
      <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2.5 text-xs text-amber-950">
        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <strong>Partial Coordinate Coverage (4 Mapped vs 16 Validated Records):</strong> Out of <strong>{s.total_records}</strong> healthcare directory records for Nandurbar (<code>hospital_directory.csv</code>), only <strong>{s.mapped_coordinates_count}</strong> ({s.coordinate_availability_pct}%) carry valid coordinates while <strong>{s.missing_coordinates_count}</strong> (75%) lack coordinates. <code>healthcare_taluka_assigned_records = {s.taluka_assigned_records}</code> means no records have official taluka assignments—provisional town tags come from address text only.
        </div>
      </div>

      <SectionHeader
        badge="Nandurbar District Directory • Partial GIS Layer"
        title="Healthcare Facilities &amp; Preliminary Road Proximity"
        subtitle="Clearly separating the 4 coordinate-bearing facilities from all 16 validated district directory records"
        action={
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-xs font-semibold text-amber-900">
            <MapPin className="w-3.5 h-3.5 text-amber-700" />
            <span>{s.mapped_coordinates_count} Mapped / {s.total_records} Total Records</span>
          </span>
        }
      />

      {/* 4 Explicit Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          title="Validated Directory Records"
          value={String(s.total_records)}
          change="District-level inventory"
          benchmark="hospital_directory.csv"
          trend="neutral"
          sector="healthcare"
          icon={Hospital}
          description="Complete set of Nandurbar directory records supplied (incomplete operational census)."
        />
        <SummaryCard
          title="Mapped (With Coordinates)"
          value={String(s.mapped_coordinates_count)}
          change={`${s.coordinate_availability_pct}% available`}
          benchmark="Used in Leaflet map"
          trend="up"
          sector="healthcare"
          icon={MapPin}
          description="Radha Clinic, Sushrut Nursing Home, Madhuram Eye Hospital, Nandurbar Hospital Pvt Ltd."
        />
        <SummaryCard
          title="Missing Coordinates"
          value={String(s.missing_coordinates_count)}
          change="75.0% unmapped"
          benchmark="Excluded from proximity"
          trend="caution"
          sector="healthcare"
          icon={AlertTriangle}
          description="12 records have valid address lines/PINs but empty lat/long fields."
        />
        <SummaryCard
          title="Official Taluka Assignments"
          value={String(s.taluka_assigned_records)}
          change="District-only source"
          benchmark="Provisional address text only"
          trend="neutral"
          sector="healthcare"
          icon={Navigation}
          description="Zero records carry official subdistrict/village codes in the source directory."
        />
      </div>

      {/* Interactive Leaflet Map (Strictly 4 Mapped Facilities) */}
      <section>
        <HealthcareMap
          facilities={mappedFacilities}
          totalValidatedCount={s.total_records}
          title="Mapped Healthcare Facilities Layer (Strictly 4 Coordinate-Bearing Records)"
          subtitle="Preliminary straight-line proximity rings (5 km visual aid). Does not represent all facilities across Nandurbar district."
        />
      </section>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ReusableBarChart
            data={proximityChartData}
            xKey="name"
            bars={[{ key: 'nearestRoadKm', name: 'Approx. Nearest Mapped OSM Road (km)', color: '#10b981' }]}
            height={320}
            title="Preliminary Road Proximity for the 4 Mapped Facilities"
            subtitle="Straight-line distance to nearest mapped OSM Village road segment (NOT driving or travel time)"
            unit=" km"
          />
        </div>

        <div>
          <ReusablePieChart
            data={healthData?.provisionalLocationBreakdown || []}
            title="Address-Based Provisional Grouping (16)"
            subtitle="Based on address text review only; not official taluka assignments"
            height={320}
          />
        </div>
      </div>

      {/* Hospital Distribution Bar Graphs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ReusableBarChart
          data={pincodeDistributionData}
          xKey="pincode"
          bars={[
            { key: 'mapped', name: 'Mapped (With Coordinates)', color: '#10b981' },
            { key: 'missing', name: 'Missing Coordinates', color: '#64748b' },
          ]}
          height={320}
          title="Hospital Distribution in Nandurbar by Pincode (16 Records)"
          subtitle="Pin-wise breakdown showing the 4 coordinate-bearing facilities vs 12 records missing coordinates"
        />

        <ReusableBarChart
          data={provisionalBarData}
          xKey="group"
          bars={[
            { key: 'facilities', name: 'Directory Records Count', color: '#0284c7' },
          ]}
          height={320}
          title="Hospital Distribution by Provisional Address Text (16 Records)"
          subtitle="Derived from address text only (9 Nandurbar, 5 Shahada, 2 Needs Verification); 0 official taluka assignments"
        />
      </div>

      {/* Complete 16 Validated Records Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Complete Validated Healthcare Directory ({allValidated.length} Records)</h3>
            <p className="text-xs text-slate-500">
              All 16 district records clearly distinguishing the 4 mapped coordinate facilities from the 12 facilities missing coordinates
            </p>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded bg-slate-100 text-slate-700">
            4 Mapped • 12 Missing Coordinates
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] bg-slate-50/70">
                <th className="py-2.5 px-3">Sr No</th>
                <th className="py-2.5 px-3">Facility Name</th>
                <th className="py-2.5 px-3">Source Address</th>
                <th className="py-2.5 px-3">PIN</th>
                <th className="py-2.5 px-3 text-center">GIS Status</th>
                <th className="py-2.5 px-3 text-right">Approx. Nearest Road</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allValidated.map((fac) => (
                <tr key={fac.sr_no || fac.hospital_name} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-mono text-slate-500">{fac.sr_no}</td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900">
                    <div>{fac.hospital_name}</div>
                    {fac.classification_review_status?.includes('NEEDS VERIFICATION') && (
                      <span className="inline-block mt-0.5 text-[10px] font-medium text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                        Needs Verification (Address contains both Shahada &amp; Nandurbar)
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">{fac.address_line || '—'}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-600">{fac.pincode}</td>
                  <td className="py-2.5 px-3 text-center">
                    {fac.has_coordinates ? (
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                        Mapped ({Number(fac.latitude).toFixed(4)}, {Number(fac.longitude).toFixed(4)})
                      </span>
                    ) : (
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600">
                        Missing Coordinates
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono">
                    {fac.has_coordinates && fac.approx_nearest_road_km !== null
                      ? `${fac.approx_nearest_road_km} km (${fac.nearest_road_class})`
                      : 'N/A'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Note Callout */}
      <div className="bg-gradient-to-r from-emerald-950 to-slate-900 text-white rounded-xl p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">
              Audited Healthcare &amp; Road-Proximity Interpretation Notes
            </h4>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            These records reflect the supplied <code>hospital_directory.csv</code> entries only and do not independently establish facility operational status, doctor staffing, bed capacity, emergency coverage, or complete district healthcare availability.
          </p>
        </div>
      </div>
    </div>
  );
}
