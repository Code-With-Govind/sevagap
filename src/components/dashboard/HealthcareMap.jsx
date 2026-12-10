import { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AlertCircle,
  Layers,
  MapPin,
  Info,
} from 'lucide-react';

const createFacilityIcon = (loc, isSelected) => {
  const isNdb = String(loc || '').toLowerCase().includes('nandurbar');
  const bgColor = isNdb ? '#0284c7' : '#0d9488';
  const size = isSelected ? 36 : 28;

  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div style="
        width: ${size}px;
        height: ${size}px;
        background: ${bgColor};
        border: 2px solid #ffffff;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2);
        color: white;
        font-size: 14px;
        cursor: pointer;
        transition: transform 0.2s ease;
        ${isSelected ? 'box-shadow: 0 0 0 4px rgba(2, 132, 199, 0.4); transform: scale(1.1);' : ''}
      ">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 6v12M6 12h12"/>
        </svg>
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
};

export default function HealthcareMap({
  facilities = [],
  totalValidatedCount = 16,
  title = 'Interactive GIS Mapped Facilities Layer (Nandurbar)',
  subtitle = 'Displaying only the 4 facilities with valid coordinates out of 16 directory records.',
}) {
  const [activeFilter, setActiveFilter] = useState('All');
  const [selectedFacility, setSelectedFacility] = useState(facilities[0] || null);
  const [showBuffers, setShowBuffers] = useState(true);

  // Nandurbar / Shahada Corridor Center
  const defaultCenter = [21.455, 74.365];
  const defaultZoom = 10;

  const filteredFacilities =
    activeFilter === 'All'
      ? facilities
      : facilities.filter((f) =>
          String(f.provisional_location || '').toLowerCase().includes(activeFilter.toLowerCase())
        );

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
      {/* Header Bar */}
      <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
              <AlertCircle className="w-3 h-3" />
              {facilities.length} of {totalValidatedCount} Mapped (Partial Coordinates)
            </span>
          </div>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-xs">
            {['All', 'Nandurbar', 'Shahada'].map((filter) => (
              <button
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  activeFilter === filter
                    ? 'bg-white text-blue-600 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowBuffers(!showBuffers)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              showBuffers
                ? 'bg-blue-50 border-blue-200 text-blue-700'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            5km Proximity Ring
          </button>
        </div>
      </div>

      {/* Main Map & Inspector Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3">
        {/* Leaflet Map Viewer */}
        <div className="lg:col-span-2 relative h-[420px] sm:h-[480px] z-10">
          <MapContainer
            center={defaultCenter}
            zoom={defaultZoom}
            scrollWheelZoom={false}
            className="w-full h-full"
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {filteredFacilities.map((fac) => {
              const idKey = fac.sr_no || fac.hospital_name;
              const isSelected = (selectedFacility?.sr_no || selectedFacility?.hospital_name) === idKey;
              return (
                <div key={idKey}>
                  {showBuffers && (
                    <Circle
                      center={[fac.latitude, fac.longitude]}
                      radius={5000}
                      pathOptions={{
                        color: isSelected ? '#ef4444' : '#0284c7',
                        fillColor: isSelected ? '#f87171' : '#38bdf8',
                        fillOpacity: 0.14,
                        weight: 1.5,
                      }}
                    />
                  )}

                  <Marker
                    position={[fac.latitude, fac.longitude]}
                    icon={createFacilityIcon(fac.provisional_location, isSelected)}
                    eventHandlers={{
                      click: () => setSelectedFacility(fac),
                    }}
                  >
                    <Popup className="text-xs">
                      <div className="p-1">
                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 mb-1">
                          {fac.coordinate_review_flag}
                        </span>
                        <h4 className="font-bold text-slate-900 text-sm leading-tight">{fac.hospital_name}</h4>
                        <p className="text-slate-600 text-xs mt-0.5">
                          Provisional Loc: {fac.provisional_location} (PIN {fac.pincode})
                        </p>
                        <p className="text-emerald-700 font-semibold mt-1">
                          Approx. Nearest OSM Road: {fac.approx_nearest_road_km} km ({fac.nearest_road_class})
                        </p>
                        <p className="text-slate-400 font-mono text-[10px] mt-0.5">
                          {Number(fac.latitude).toFixed(5)}°N, {Number(fac.longitude).toFixed(5)}°E
                        </p>
                      </div>
                    </Popup>
                  </Marker>
                </div>
              );
            })}
          </MapContainer>

          {/* Overlay Scope Pill */}
          <div className="absolute bottom-3 left-3 z-[1000] bg-slate-900/90 backdrop-blur-xs text-white px-3 py-2 rounded-lg text-xs max-w-xs shadow-md border border-slate-700 pointer-events-none">
            <div className="flex items-center gap-1.5 text-amber-400 font-semibold mb-0.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Partial Coordinate Coverage</span>
            </div>
            <p className="text-[11px] text-slate-300">
              Showing {filteredFacilities.length} of {facilities.length} mapped facilities ({totalValidatedCount} total district records; 12 missing coordinates).
            </p>
          </div>
        </div>

        {/* Selected Facility Inspector */}
        <div className="p-5 bg-slate-50/60 border-t lg:border-t-0 lg:border-l border-slate-100 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Mapped Facility Inspector
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-100 text-sky-800 border border-sky-200">
                4 Mapped Layer
              </span>
            </div>

            {selectedFacility ? (
              <div className="space-y-3.5">
                <div>
                  <h4 className="text-base font-bold text-slate-900 leading-snug">
                    {selectedFacility.hospital_name}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-400" />
                    Provisional: {selectedFacility.provisional_location} • PIN {selectedFacility.pincode}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Approx. Nearest Road</span>
                    <span className="font-semibold text-slate-900 mt-0.5 block">
                      {selectedFacility.approx_nearest_road_km} km
                    </span>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Nearest Road Class</span>
                    <span className="font-semibold text-blue-600 mt-0.5 block">
                      {selectedFacility.nearest_road_class || 'N/A'}
                    </span>
                  </div>
                </div>

                <div className="bg-white p-3 rounded-lg border border-slate-200 text-xs space-y-1.5">
                  <div className="flex justify-between text-slate-600">
                    <span>Latitude:</span>
                    <span className="font-mono text-slate-900">{selectedFacility.latitude}° N</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Longitude:</span>
                    <span className="font-mono text-slate-900">{selectedFacility.longitude}° E</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Audited Review:</span>
                    <span className="font-semibold text-slate-800 text-right">
                      {selectedFacility.audited_provisional_location || selectedFacility.provisional_location}
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
                  <Info className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                  <span>
                    Preliminary straight-line distance to mapped OSM road segment only (not driving/walking time or proof of facility capacity). Does not represent all Nandurbar facilities.
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-slate-400 text-xs">
                Select a marker on the map to inspect facility attributes.
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 mt-4 text-[11px] text-slate-500 flex items-center justify-between">
            <span>Projection: EPSG:3857 (OSM)</span>
            <span className="font-semibold text-blue-600">Leaflet GIS</span>
          </div>
        </div>
      </div>
    </div>
  );
}
