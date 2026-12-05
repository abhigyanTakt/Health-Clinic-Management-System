import { useMemo, useState } from 'react';
import {
  MapPin,
  Heart,
  Stethoscope,
  Droplets,
  Brain,
  Bone,
  Wind,
  Activity,
  Eye,
  Search,
  Navigation,
  ExternalLink,
  Phone,
  Clock,
  Star,
  ShieldAlert,
  LocateFixed,
  Layers,
  Globe,
  ArrowLeft,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { BODY_PART_CATEGORIES, SPECIALTY_HOSPITALS } from '../lib/hospitalsData';
import { formatINR } from '../lib/currency';

const CATEGORY_ICONS = {
  all: Layers,
  heart: Heart,
  surgery: Stethoscope,
  kidney: Droplets,
  brain: Brain,
  bones: Bone,
  lungs: Wind,
  liver: Activity,
  eye: Eye,
};

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Project India lat/lng bounds to a 0..100% coordinate space on the interactive vector map
const GEO_BOUNDS = {
  minLat: 7.5,
  maxLat: 31.5,
  minLng: 68.0,
  maxLng: 86.5,
};

function projectToMapPercent(lat, lng, focusCenter = null, zoomFactor = 1) {
  if (focusCenter && zoomFactor > 1) {
    const latSpan = (GEO_BOUNDS.maxLat - GEO_BOUNDS.minLat) / zoomFactor;
    const lngSpan = (GEO_BOUNDS.maxLng - GEO_BOUNDS.minLng) / zoomFactor;
    const x = ((lng - (focusCenter.lng - lngSpan / 2)) / lngSpan) * 100;
    const y = (1 - (lat - (focusCenter.lat - latSpan / 2)) / latSpan) * 100;
    return { x, y };
  }

  const x = ((lng - GEO_BOUNDS.minLng) / (GEO_BOUNDS.maxLng - GEO_BOUNDS.minLng)) * 100;
  const y = (1 - (lat - GEO_BOUNDS.minLat) / (GEO_BOUNDS.maxLat - GEO_BOUNDS.minLat)) * 100;
  return { x, y };
}

export function HospitalLocatorMap({
  onBack,
  backLabel = 'Back to Dashboard',
  initialBodyPart = 'all',
}) {
  const [selectedBodyPart, setSelectedBodyPart] = useState(initialBodyPart);
  const [prevInitialBodyPart, setPrevInitialBodyPart] = useState(initialBodyPart);
  if (initialBodyPart !== prevInitialBodyPart) {
    setPrevInitialBodyPart(initialBodyPart);
    setSelectedBodyPart(initialBodyPart);
  }
  const [selectedCity, setSelectedCity] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedHospitalId, setSelectedHospitalId] = useState(SPECIALTY_HOSPITALS[0].id);
  const [mapMode, setMapMode] = useState('interactive'); // 'interactive' | 'street'
  const [zoomLevel, setZoomLevel] = useState(1); // 1 (All India) | 4 (Regional) | 12 (City Cluster)
  const [userCoords, setUserCoords] = useState(null);
  const [geoStatus, setGeoStatus] = useState('');

  const cities = useMemo(() => {
    const unique = Array.from(new Set(SPECIALTY_HOSPITALS.map((h) => h.city))).sort();
    return ['all', ...unique];
  }, []);

  const filteredHospitals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = SPECIALTY_HOSPITALS.filter((hosp) => {
      const matchesBodyPart =
        selectedBodyPart === 'all' ||
        hosp.bodyPart === selectedBodyPart ||
        hosp.secondaryBodyParts?.includes(selectedBodyPart);

      const matchesCity = selectedCity === 'all' || hosp.city === selectedCity;

      const matchesQuery =
        !q ||
        hosp.name.toLowerCase().includes(q) ||
        hosp.city.toLowerCase().includes(q) ||
        hosp.state.toLowerCase().includes(q) ||
        hosp.bestForBadge.toLowerCase().includes(q) ||
        hosp.bodyPart.toLowerCase().includes(q) ||
        hosp.facilities.some((f) => f.toLowerCase().includes(q));

      return matchesBodyPart && matchesCity && matchesQuery;
    }).map((hosp) => ({
      ...hosp,
      isPrimaryMatch: selectedBodyPart === 'all' || hosp.bodyPart === selectedBodyPart,
      distanceKm: userCoords
        ? haversineKm(userCoords.lat, userCoords.lng, hosp.lat, hosp.lng)
        : null,
    }));

    return list.sort((a, b) => {
      if (a.isPrimaryMatch !== b.isPrimaryMatch) return a.isPrimaryMatch ? -1 : 1;
      if (userCoords && a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      return b.rating - a.rating;
    });
  }, [selectedBodyPart, selectedCity, searchQuery, userCoords]);

  const selectedHospital = useMemo(() => {
    return (
      filteredHospitals.find((h) => h.id === selectedHospitalId) ||
      filteredHospitals[0] ||
      null
    );
  }, [filteredHospitals, selectedHospitalId]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Geolocation is not supported by your browser.');
      return;
    }
    setGeoStatus('Locating...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setGeoStatus('Sorted by distance from your location');
      },
      () => {
        setGeoStatus('Location permission denied — showing top-rated hospitals.');
      },
      { timeout: 6000 }
    );
  };

  // Spread overlapping pins within the same city slightly so every marker is easy to click
  const pinPositions = useMemo(() => {
    const focusCenter =
      zoomLevel > 1 && selectedHospital
        ? { lat: selectedHospital.lat, lng: selectedHospital.lng }
        : null;

    const raw = filteredHospitals.map((h) => ({
      hospital: h,
      ...projectToMapPercent(h.lat, h.lng, focusCenter, zoomLevel),
    }));

    const adjusted = [];
    for (let i = 0; i < raw.length; i++) {
      const current = { ...raw[i] };
      let overlapCount = 0;
      for (let j = 0; j < i; j++) {
        const dx = current.x - adjusted[j].x;
        const dy = current.y - adjusted[j].y;
        if (Math.hypot(dx, dy) < 4.5) {
          overlapCount++;
        }
      }
      if (overlapCount > 0) {
        const angle = overlapCount * ((Math.PI * 2) / 5);
        const radius = 3.2 + Math.floor(overlapCount / 5) * 2.2;
        current.x += Math.cos(angle) * radius;
        current.y += Math.sin(angle) * radius;
      }
      adjusted.push(current);
    }
    return adjusted;
  }, [filteredHospitals, zoomLevel, selectedHospital]);

  const osmEmbedUrl = useMemo(() => {
    if (!selectedHospital) return '';
    const { lat, lng } = selectedHospital;
    const delta = 0.025;
    const bbox = `${(lng - delta).toFixed(5)},${(lat - delta).toFixed(5)},${(lng + delta).toFixed(5)},${(lat + delta).toFixed(5)}`;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat.toFixed(5)},${lng.toFixed(5)}`;
  }, [selectedHospital]);

  const googleMapsDirectionsUrl = selectedHospital
    ? `https://www.google.com/maps/dir/?api=1&destination=${selectedHospital.lat},${selectedHospital.lng}`
    : '#';
  const googleMapsViewUrl = selectedHospital
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${selectedHospital.name}, ${selectedHospital.city}`
      )}`
    : '#';

  const SelectedCategoryIcon =
    CATEGORY_ICONS[selectedHospital?.bodyPart || 'all'] || MapPin;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-2xl bg-[#121214] border border-white/15 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#FFFFFF] text-[#0B0B0C] flex items-center justify-center shadow-lg shadow-white/10 shrink-0">
            <MapPin className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-[#FFFFFF] tracking-tight">
                Organ & Specialty Hospital Map Locator
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-white/10 text-[#FFFFFF] border border-white/20">
                {filteredHospitals.length} Centers
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Find top-rated hospitals & clinics mapped by body part — Heart, Surgery, Kidney, Brain, Orthopedics, Lungs, Liver & Eye.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleUseMyLocation}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#18181B] hover:bg-white/10 border border-white/15 text-xs font-semibold text-[#FFFFFF] transition cursor-pointer"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            <span>{userCoords ? 'Refresh My Location' : 'Sort Near Me'}</span>
          </button>

          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{backLabel}</span>
            </button>
          )}
        </div>
      </div>

      {geoStatus && (
        <div className="px-4 py-2 rounded-xl bg-[#121214] border border-white/10 text-xs text-zinc-300 flex items-center justify-between">
          <span>{geoStatus}</span>
          {userCoords && (
            <span className="font-mono text-[11px] text-zinc-400">
              GPS: {userCoords.lat.toFixed(3)}, {userCoords.lng.toFixed(3)}
            </span>
          )}
        </div>
      )}

      {/* Body Part / Organ Filter Pills */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {BODY_PART_CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.id] || MapPin;
            const isActive = selectedBodyPart === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedBodyPart(cat.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  isActive
                    ? 'bg-[#FFFFFF] text-[#0B0B0C] shadow-md shadow-white/10'
                    : 'bg-[#121214] text-zinc-400 hover:text-[#FFFFFF] border border-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Search & City Filter Row */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search hospital, treatment (bypass, dialysis, robotic surgery), or city..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#121214] border border-white/10 text-xs text-[#FFFFFF] placeholder:text-zinc-500 focus:outline-none focus:border-white/40"
            />
          </div>

          <select
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#121214] border border-white/10 text-xs text-[#FFFFFF] focus:outline-none focus:border-white/40 sm:w-52"
          >
            {cities.map((c) => (
              <option key={c} value={c}>
                {c === 'all' ? 'All Cities (India)' : c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Split: Interactive Map + Directory List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Hospital & Clinic List */}
        <div className="lg:col-span-5 space-y-3 max-h-[600px] overflow-y-auto pr-1">
          {filteredHospitals.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#121214] border border-white/10 text-center text-xs text-zinc-400">
              No specialty hospitals matched your filters. Try selecting &quot;All Organs & Care&quot;.
            </div>
          ) : (
            filteredHospitals.map((hosp) => {
              const isSelected = selectedHospital?.id === hosp.id;
              const Icon = CATEGORY_ICONS[hosp.bodyPart] || MapPin;
              return (
                <div
                  key={hosp.id}
                  onClick={() => {
                    setSelectedHospitalId(hosp.id);
                  }}
                  className={`p-4 rounded-2xl border cursor-pointer transition space-y-2.5 ${
                    isSelected
                      ? 'bg-[#18181B] border-white/50 shadow-lg shadow-white/5'
                      : 'bg-[#121214] border-white/10 hover:border-white/25 hover:bg-[#161618]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-[#FFFFFF] text-[#0B0B0C]'
                            : 'bg-white/10 text-[#FFFFFF] border border-white/15'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-[#FFFFFF] leading-snug">
                          {hosp.name}
                        </h3>
                        <p className="text-[11px] text-zinc-400 mt-0.5">
                          {hosp.city}, {hosp.state} • {hosp.type}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-xs font-bold text-[#FFFFFF] flex items-center justify-end gap-1">
                        <Star className="w-3 h-3 fill-current" />
                        {hosp.rating}
                      </span>
                      <span className="text-[10px] text-zinc-400 font-mono block">
                        OPD {formatINR(hosp.consultationFee)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFFFFF] text-[#0B0B0C]">
                      {hosp.bestForBadge}
                    </span>
                    {hosp.emergency24x7 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/10 text-zinc-200 border border-white/15">
                        24/7 ER
                      </span>
                    )}
                    {hosp.distanceKm !== null && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/10 text-zinc-200 border border-white/15">
                        {hosp.distanceKm.toFixed(1)} km away
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] text-zinc-400 truncate">{hosp.address}</p>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Map Viewport + Selected Hospital Details */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl bg-[#121214] border border-white/15 overflow-hidden shadow-xl">
            {/* Map Mode & Zoom Controls */}
            <div className="px-4 py-3 bg-[#0B0B0C] border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 bg-[#141416] p-1 rounded-xl border border-white/10">
                <button
                  type="button"
                  onClick={() => setMapMode('interactive')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    mapMode === 'interactive'
                      ? 'bg-[#FFFFFF] text-[#0B0B0C]'
                      : 'text-zinc-400 hover:text-[#FFFFFF]'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Interactive Pin Map</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMapMode('street')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    mapMode === 'street'
                      ? 'bg-[#FFFFFF] text-[#0B0B0C]'
                      : 'text-zinc-400 hover:text-[#FFFFFF]'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Live Street Map (OSM)</span>
                </button>
              </div>

              {mapMode === 'interactive' ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => (z === 12 ? 4 : 1))}
                    disabled={zoomLevel === 1}
                    className="p-1.5 rounded-lg bg-[#141416] border border-white/10 text-zinc-300 hover:text-[#FFFFFF] disabled:opacity-40 transition cursor-pointer"
                    title="Zoom Out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11px] font-mono text-zinc-400 px-1.5">
                    {zoomLevel === 1 ? 'National View' : zoomLevel === 4 ? 'Regional Zoom' : 'City Focus'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => (z === 1 ? 4 : 12))}
                    disabled={zoomLevel === 12}
                    className="p-1.5 rounded-lg bg-[#141416] border border-white/10 text-zinc-300 hover:text-[#FFFFFF] disabled:opacity-40 transition cursor-pointer"
                    title="Focus Selected Hospital Region"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                selectedHospital && (
                  <span className="text-[11px] font-mono text-zinc-400">
                    {selectedHospital.lat.toFixed(4)}° N, {selectedHospital.lng.toFixed(4)}° E
                  </span>
                )
              )}
            </div>

            {/* Map Body */}
            {mapMode === 'interactive' ? (
              <div className="relative h-[360px] bg-[#0B0B0C] overflow-hidden select-none">
                {/* Coordinate Grid & Stylized India Silhouette */}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                >
                  <defs>
                    <pattern id="clinic-map-grid" width="10" height="10" patternUnits="userSpaceOnUse">
                      <path
                        d="M 10 0 L 0 0 0 10"
                        fill="none"
                        stroke="rgba(255,255,255,0.05)"
                        strokeWidth="0.25"
                      />
                    </pattern>
                    <radialGradient id="map-glow" cx="50%" cy="50%" r="55%">
                      <stop offset="0%" stopColor="rgba(255,255,255,0.06)" />
                      <stop offset="100%" stopColor="rgba(11,11,12,0)" />
                    </radialGradient>
                  </defs>
                  <rect width="100" height="100" fill="url(#clinic-map-grid)" />
                  <rect width="100" height="100" fill="url(#map-glow)" />
                  {zoomLevel === 1 && (
                    <path
                      d="M42,8 L52,12 L58,19 L72,24 L84,26 L88,36 L78,44 L73,53 L64,66 L54,84 L48,94 L42,86 L34,68 L28,53 L18,45 L14,35 L25,28 L33,18 Z"
                      fill="rgba(255,255,255,0.025)"
                      stroke="rgba(255,255,255,0.14)"
                      strokeWidth="0.45"
                    />
                  )}
                </svg>

                {/* Hospital Pins */}
                {pinPositions.map(({ hospital, x, y }) => {
                  if (x < -5 || x > 105 || y < -5 || y > 105) return null;
                  const isSelected = selectedHospital?.id === hospital.id;
                  const Icon = CATEGORY_ICONS[hospital.bodyPart] || MapPin;
                  const clampedX = Math.min(93, Math.max(7, x));
                  const clampedY = Math.min(90, Math.max(10, y));

                  return (
                    <button
                      key={hospital.id}
                      type="button"
                      onClick={() => setSelectedHospitalId(hospital.id)}
                      style={{ left: `${clampedX}%`, top: `${clampedY}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 group cursor-pointer transition-all duration-200 ${
                        isSelected ? 'z-30 scale-110' : 'z-10 hover:z-20 hover:scale-110'
                      }`}
                      title={`${hospital.name} (${hospital.city})`}
                    >
                      {isSelected && (
                        <span className="absolute inset-0 -m-2 rounded-full bg-white/25 animate-ping" />
                      )}
                      <div
                        className={`relative flex items-center gap-1 px-2 py-1 rounded-full border shadow-xl transition ${
                          isSelected
                            ? 'bg-[#FFFFFF] text-[#0B0B0C] border-[#FFFFFF]'
                            : 'bg-[#141416]/95 text-[#FFFFFF] border-white/30 group-hover:border-white/70'
                        }`}
                      >
                        <Icon className="w-3 h-3 shrink-0" />
                        <span className="text-[10px] font-bold whitespace-nowrap">
                          {hospital.city}
                        </span>
                      </div>
                    </button>
                  );
                })}

                {/* Map Legend Overlay */}
                <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                  <div className="px-3 py-1.5 rounded-xl bg-[#0B0B0C]/90 border border-white/15 text-[11px] text-zinc-300 backdrop-blur-md">
                    Click any pin to inspect specialty center &amp; open live street directions
                  </div>
                  {selectedHospital && (
                    <button
                      type="button"
                      onClick={() => setMapMode('street')}
                      className="pointer-events-auto px-3 py-1.5 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-[11px] font-bold shadow-lg transition cursor-pointer flex items-center gap-1.5"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>Open Street Map</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="relative h-[360px] bg-[#0B0B0C]">
                {selectedHospital ? (
                  <iframe
                    title={`Street map of ${selectedHospital.name}`}
                    src={osmEmbedUrl}
                    className="w-full h-full border-0"
                    loading="lazy"
                  />
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-zinc-500">
                    Select a hospital to view its street map.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Selected Hospital Rich Detail Panel */}
          {selectedHospital && (
            <div className="p-5 rounded-2xl bg-[#121214] border border-white/15 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#FFFFFF] text-[#0B0B0C] flex items-center justify-center shrink-0">
                    <SelectedCategoryIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-[#FFFFFF]">
                        {selectedHospital.name}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFFFFF] text-[#0B0B0C]">
                        {selectedHospital.bestForBadge}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-1">
                      {selectedHospital.address}
                    </p>
                  </div>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <div className="text-sm font-extrabold text-[#FFFFFF]">
                    OPD {formatINR(selectedHospital.consultationFee)}
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    ★ {selectedHospital.rating} ({selectedHospital.reviewsCount.toLocaleString('en-IN')} reviews)
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-[#0B0B0C] border border-white/10 flex items-center gap-2 text-zinc-300">
                  <Phone className="w-3.5 h-3.5 text-[#FFFFFF] shrink-0" />
                  <span className="font-mono">{selectedHospital.phone}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0B0B0C] border border-white/10 flex items-center gap-2 text-zinc-300 sm:col-span-2">
                  <Clock className="w-3.5 h-3.5 text-[#FFFFFF] shrink-0" />
                  <span>{selectedHospital.timings}</span>
                </div>
              </div>

              {/* Facilities */}
              <div className="flex flex-wrap items-center gap-1.5">
                {selectedHospital.emergency24x7 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[11px] font-semibold">
                    <ShieldAlert className="w-3 h-3" />
                    24/7 Emergency Ready
                  </span>
                )}
                {selectedHospital.facilities.map((fac, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-lg bg-[#0B0B0C] border border-white/10 text-zinc-300 text-[11px]"
                  >
                    {fac}
                  </span>
                ))}
              </div>

              {/* Map & Directions Links */}
              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                <span className="text-[11px] font-mono text-zinc-400">
                  Coordinates: {selectedHospital.lat.toFixed(4)}, {selectedHospital.lng.toFixed(4)}
                </span>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={googleMapsViewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#18181B] hover:bg-white/10 border border-white/15 text-xs font-semibold text-[#FFFFFF] transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>View on Google Maps</span>
                  </a>
                  <a
                    href={googleMapsDirectionsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold transition"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Get Directions</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
