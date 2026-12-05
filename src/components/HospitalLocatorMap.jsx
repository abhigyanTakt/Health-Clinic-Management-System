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
  Loader2,
  Radio,
} from 'lucide-react';
import { BODY_PART_CATEGORIES, SPECIALTY_HOSPITALS } from '../lib/hospitalsData';
import { getIndianStateCoords } from '../lib/indiaGeoData';
import { useClinicStore } from '../store/useClinicStore';
import {
  CITY_HUBS,
  fetchLiveNearbyHospitals,
  geocodeLocation,
  haversineKm,
  reverseGeocode,
} from '../lib/liveLocationApi';
import { formatINR } from '../lib/currency';
import JellyRadio from './JellyRadio';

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

const GEO_BOUNDS = {
  minLat: 7.5,
  maxLat: 31.5,
  minLng: 68.0,
  maxLng: 90.0,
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
  const { registeredHospitals } = useClinicStore();
  const [selectedBodyPart, setSelectedBodyPart] = useState(initialBodyPart);
  const [prevInitialBodyPart, setPrevInitialBodyPart] = useState(initialBodyPart);
  if (initialBodyPart !== prevInitialBodyPart) {
    setPrevInitialBodyPart(initialBodyPart);
    setSelectedBodyPart(initialBodyPart);
  }

  const [locationQuery, setLocationQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLocation, setActiveLocation] = useState(null); // { lat, lng, label, isGps }
  const [radiusKm, setRadiusKm] = useState(15);
  const [liveHospitals, setLiveHospitals] = useState([]);
  const [isLoadingLive, setIsLoadingLive] = useState(false);
  const [locationStatus, setLocationStatus] = useState('');

  const [selectedHospitalId, setSelectedHospitalId] = useState(SPECIALTY_HOSPITALS[0].id);
  const [mapMode, setMapMode] = useState('interactive'); // 'interactive' | 'street'
  const [zoomLevel, setZoomLevel] = useState(1); // 1 (All India) | 6 (Regional) | 28..110 (Metro/City)

  const zoomForRadius = (km) => (km <= 10 ? 110 : km <= 25 ? 50 : 28);

  const activateLocation = async (loc, { isGps = false, radius = radiusKm } = {}) => {
    setActiveLocation({ ...loc, isGps });
    setZoomLevel(zoomForRadius(radius));
    setIsLoadingLive(true);
    setLocationStatus(`Searching live hospitals & specialty clinics near ${loc.label}...`);

    const nearby = await fetchLiveNearbyHospitals(
      loc.lat,
      loc.lng,
      Math.min(radius, 35) * 1000,
      loc.city || loc.label
    );
    setLiveHospitals(nearby);
    if (nearby.length > 0) {
      setSelectedHospitalId(nearby[0].id);
    }
    setIsLoadingLive(false);

    if (nearby.length > 0) {
      setLocationStatus(
        `Live: Found ${nearby.length} real hospitals & clinics near ${loc.label} (OpenStreetMap + curated institutes)`
      );
    } else {
      setLocationStatus(
        `Centered on ${loc.label} (${loc.lat.toFixed(3)}°, ${loc.lng.toFixed(3)}°) — showing nearest specialty centers`
      );
    }
  };

  const handleCityHubSelect = async (hubId) => {
    if (hubId === 'all') {
      setActiveLocation(null);
      setLiveHospitals([]);
      setLocationQuery('');
      setLocationStatus('');
      setZoomLevel(1);
      return;
    }

    const hub = CITY_HUBS.find((c) => c.id === hubId);
    if (!hub) return;
    setLocationQuery(hub.label);
    await activateLocation({ lat: hub.lat, lng: hub.lng, label: hub.label, city: hub.label });
  };

  const handleLocationSearchSubmit = async (e) => {
    e.preventDefault();
    if (!locationQuery.trim()) return;
    setIsLoadingLive(true);
    setLocationStatus(`Locating "${locationQuery.trim()}"...`);

    const resolved = await geocodeLocation(locationQuery);
    if (!resolved) {
      setIsLoadingLive(false);
      setLocationStatus(`Could not locate "${locationQuery}". Try another city or area (e.g. Delhi, Mumbai, Pune).`);
      return;
    }
    await activateLocation({
      lat: resolved.lat,
      lng: resolved.lng,
      label: resolved.label,
      city: resolved.label,
    });
  };

  const handleUseLiveGps = () => {
    if (!navigator.geolocation) {
      setLocationStatus('Geolocation is not supported by your browser.');
      return;
    }
    setIsLoadingLive(true);
    setLocationStatus('Detecting your real-time GPS coordinates...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const rev = await reverseGeocode(lat, lng);
        setLocationQuery(rev.label);
        await activateLocation(
          { lat, lng, label: rev.label, city: rev.city },
          { isGps: true }
        );
      },
      () => {
        setIsLoadingLive(false);
        setLocationStatus('Location permission denied — select a city chip or search a city like "Delhi".');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const combinedHospitals = useMemo(() => {
    const registeredMapped = (registeredHospitals || []).map((reg) => {
      const coords =
        reg.lat && reg.lng ? { lat: reg.lat, lng: reg.lng } : getIndianStateCoords(reg.state);
      return {
        id: reg.id,
        name: reg.hospitalName,
        type: 'Registered & Verified Indian Hospital',
        bodyPart: 'surgery',
        secondaryBodyParts: ['heart', 'brain', 'bones', 'kidney', 'lungs', 'liver', 'eye'],
        bestForBadge: `Verified (${reg.trustedAuthType}: ${reg.trustedAuthId})`,
        city: reg.city,
        state: reg.state,
        address: `${reg.addressName}, ${reg.city}, ${reg.state} ${reg.pinCode}, India`,
        phone: reg.emergencyHelpline || '+91 108',
        lat: coords.lat,
        lng: coords.lng,
        rating: 4.9,
        reviewsCount: 120,
        consultationFee: 1000,
        emergency24x7: true,
        timings: '24/7 Emergency, Ambulance & OPD',
        facilities: [
          '24x7 Emergency & Trauma',
          'Ambulance Fleet',
          'Nursing & ICU',
          '24x7 Pharmacy',
          `${reg.trustedAuthType} Authorized`,
        ],
      };
    });

    const merged = [...registeredMapped, ...SPECIALTY_HOSPITALS];
    const seen = new Set(merged.map((h) => h.name.toLowerCase()));

    for (const live of liveHospitals) {
      const key = live.name.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(live);
      }
    }
    return merged;
  }, [liveHospitals, registeredHospitals]);

  const filteredHospitals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = combinedHospitals
      .filter((hosp) => {
        const matchesBodyPart =
          selectedBodyPart === 'all' ||
          hosp.bodyPart === selectedBodyPart ||
          hosp.secondaryBodyParts?.includes(selectedBodyPart);

        const matchesQuery =
          !q ||
          hosp.name.toLowerCase().includes(q) ||
          hosp.city.toLowerCase().includes(q) ||
          hosp.state.toLowerCase().includes(q) ||
          hosp.bestForBadge.toLowerCase().includes(q) ||
          hosp.bodyPart.toLowerCase().includes(q) ||
          hosp.facilities.some((f) => f.toLowerCase().includes(q));

        return matchesBodyPart && matchesQuery;
      })
      .map((hosp) => ({
        ...hosp,
        isPrimaryMatch: selectedBodyPart === 'all' || hosp.bodyPart === selectedBodyPart,
        distanceKm: activeLocation
          ? haversineKm(activeLocation.lat, activeLocation.lng, hosp.lat, hosp.lng)
          : null,
      }));

    if (activeLocation) {
      const withinRadius = list.filter((h) => h.distanceKm !== null && h.distanceKm <= radiusKm);
      const effective = withinRadius.length > 0 ? withinRadius : list;
      return effective
        .sort((a, b) => {
          if (a.isPrimaryMatch !== b.isPrimaryMatch) return a.isPrimaryMatch ? -1 : 1;
          return (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999);
        })
        .slice(0, 40);
    }

    return list.sort((a, b) => {
      if (a.isPrimaryMatch !== b.isPrimaryMatch) return a.isPrimaryMatch ? -1 : 1;
      return b.rating - a.rating;
    });
  }, [combinedHospitals, selectedBodyPart, searchQuery, activeLocation, radiusKm]);

  const selectedHospital = useMemo(() => {
    return (
      filteredHospitals.find((h) => h.id === selectedHospitalId) ||
      filteredHospitals[0] ||
      null
    );
  }, [filteredHospitals, selectedHospitalId]);

  const focusCenter = useMemo(() => {
    if (zoomLevel <= 1) return null;
    if (activeLocation) return { lat: activeLocation.lat, lng: activeLocation.lng };
    if (selectedHospital) return { lat: selectedHospital.lat, lng: selectedHospital.lng };
    return null;
  }, [zoomLevel, activeLocation, selectedHospital]);

  const pinPositions = useMemo(() => {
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
        const angle = overlapCount * ((Math.PI * 2) / 6);
        const radius = 3.2 + Math.floor(overlapCount / 6) * 2.2;
        current.x += Math.cos(angle) * radius;
        current.y += Math.sin(angle) * radius;
      }
      adjusted.push(current);
    }
    return adjusted;
  }, [filteredHospitals, focusCenter, zoomLevel]);

  const activeLocationPin = useMemo(() => {
    if (!activeLocation) return null;
    return projectToMapPercent(activeLocation.lat, activeLocation.lng, focusCenter, zoomLevel);
  }, [activeLocation, focusCenter, zoomLevel]);

  const osmEmbedUrl = useMemo(() => {
    if (!selectedHospital) return '';
    const { lat, lng } = selectedHospital;
    const delta = 0.02;
    const bbox = `${(lng - delta).toFixed(5)},${(lat - delta).toFixed(5)},${(lng + delta).toFixed(5)},${(lat + delta).toFixed(5)}`;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat.toFixed(5)},${lng.toFixed(5)}`;
  }, [selectedHospital]);

  const googleMapsDirectionsUrl = selectedHospital
    ? `https://www.google.com/maps/dir/?api=1${
        activeLocation?.isGps ? `&origin=${activeLocation.lat},${activeLocation.lng}` : ''
      }&destination=${selectedHospital.lat},${selectedHospital.lng}`
    : '#';

  const googleMapsViewUrl = selectedHospital
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${selectedHospital.name}, ${selectedHospital.city}`
      )}`
    : '#';

  const SelectedCategoryIcon = CATEGORY_ICONS[selectedHospital?.bodyPart || 'all'] || MapPin;

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-2xl bg-[#121214] border border-white/15 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#FFFFFF] text-[#0B0B0C] flex items-center justify-center shadow-lg shadow-white/10 shrink-0">
            <MapPin className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-[#FFFFFF] tracking-tight">
                Real-Time Near-Me &amp; Specialty Hospital Map
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-white/10 text-[#FFFFFF] border border-white/20">
                {filteredHospitals.length} Centers
              </span>
              {activeLocation && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFFFFF] text-[#0B0B0C] flex items-center gap-1">
                  <Radio className="w-3 h-3" />
                  {activeLocation.label}
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Use live GPS or enter any city/area (e.g. Delhi, Noida, Mumbai, Jaipur) to locate nearby Heart, Surgery, Kidney, Brain, Ortho, Lungs, Liver &amp; Eye hospitals.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleUseLiveGps}
            disabled={isLoadingLive}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold transition cursor-pointer disabled:opacity-60"
          >
            {isLoadingLive ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <LocateFixed className="w-3.5 h-3.5" />
            )}
            <span>Use Live GPS</span>
          </button>

          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#18181B] hover:bg-white/10 border border-white/15 text-[#FFFFFF] text-xs font-semibold transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{backLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* Real-Time City / Area Search + Quick City Chips */}
      <div className="p-4 rounded-2xl bg-[#121214] border border-white/10 space-y-3">
        <form onSubmit={handleLocationSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <LocateFixed className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={locationQuery}
              onChange={(e) => setLocationQuery(e.target.value)}
              placeholder="Enter real-time city or area (e.g., Delhi, Connaught Place, Gurugram, Pune, Jaipur)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF] placeholder:text-zinc-500 focus:outline-none focus:border-white/50"
            />
          </div>

          {activeLocation && (
            <select
              value={radiusKm}
              onChange={async (e) => {
                const nextRad = Number(e.target.value);
                setRadiusKm(nextRad);
                await activateLocation(activeLocation, {
                  isGps: activeLocation.isGps,
                  radius: nextRad,
                });
              }}
              className="px-3 py-2.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF] focus:outline-none"
            >
              <option value={10}>Within 10 km</option>
              <option value={15}>Within 15 km</option>
              <option value={25}>Within 25 km</option>
              <option value={50}>Within 50 km</option>
            </select>
          )}

          <button
            type="submit"
            disabled={isLoadingLive || !locationQuery.trim()}
            className="px-4 py-2.5 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 disabled:opacity-45 text-[#0B0B0C] text-xs font-bold transition cursor-pointer shrink-0"
          >
            Search Live Nearby
          </button>
        </form>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => handleCityHubSelect('all')}
            className={`px-3 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition cursor-pointer ${
              !activeLocation
                ? 'bg-[#FFFFFF] text-[#0B0B0C]'
                : 'bg-[#0B0B0C] text-zinc-400 hover:text-[#FFFFFF] border border-white/10'
            }`}
          >
            All India
          </button>
          {CITY_HUBS.map((hub) => {
            const isActive =
              activeLocation && !activeLocation.isGps && activeLocation.label === hub.label;
            return (
              <button
                key={hub.id}
                type="button"
                onClick={() => handleCityHubSelect(hub.id)}
                className={`px-3 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition cursor-pointer ${
                  isActive
                    ? 'bg-[#FFFFFF] text-[#0B0B0C]'
                    : 'bg-[#0B0B0C] text-zinc-400 hover:text-[#FFFFFF] border border-white/10'
                }`}
              >
                {hub.label}
              </button>
            );
          })}
        </div>

        {locationStatus && (
          <div className="px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/10 text-[11px] text-zinc-300 flex items-center justify-between gap-2">
            <span>{locationStatus}</span>
            {activeLocation && (
              <span className="font-mono text-zinc-400 shrink-0">
                {activeLocation.lat.toFixed(3)}° N, {activeLocation.lng.toFixed(3)}° E
              </span>
            )}
          </div>
        )}
      </div>

      {/* Body Part / Organ Filter Pills & Hospital Keyword Search */}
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

        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter hospitals by name, treatment (bypass, dialysis, robotic surgery), or facility..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#121214] border border-white/10 text-xs text-[#FFFFFF] placeholder:text-zinc-500 focus:outline-none focus:border-white/40"
          />
        </div>
      </div>

      {/* Main Split: Directory List + Interactive Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Hospital & Clinic List */}
        <div className="lg:col-span-5 space-y-3 max-h-[600px] overflow-y-auto pr-1">
          {filteredHospitals.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#121214] border border-white/10 text-center text-xs text-zinc-400">
              No specialty hospitals matched your filters. Try selecting &quot;All Organs &amp; Care&quot; or increasing radius.
            </div>
          ) : (
            filteredHospitals.map((hosp) => {
              const isSelected = selectedHospital?.id === hosp.id;
              const Icon = CATEGORY_ICONS[hosp.bodyPart] || MapPin;
              return (
                <div
                  key={hosp.id}
                  onClick={() => setSelectedHospitalId(hosp.id)}
                  className={`p-4 rounded-2xl border cursor-pointer transition space-y-2.5 ${
                    isSelected
                      ? 'bg-[#18181B] border-white/50 shadow-lg shadow-white/5'
                      : 'bg-[#121214] border-white/10 hover:border-white/25 hover:bg-[#161618]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-[#FFFFFF] text-[#0B0B0C]'
                            : 'bg-white/10 text-[#FFFFFF] border border-white/15'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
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
                    {hosp.isLiveOsm && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        Live OSM
                      </span>
                    )}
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
            <div className="px-4 py-2.5 bg-[#0B0B0C] border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
              <JellyRadio
                items={[
                  { value: 'interactive', label: 'Interactive Pin Map', icon: <MapPin className="w-3.5 h-3.5" /> },
                  { value: 'street', label: 'Live Street Map (OSM)', icon: <Globe className="w-3.5 h-3.5" /> },
                ]}
                value={mapMode}
                onChange={(val) => setMapMode(val)}
                chipColor="#18181B"
                activeColor="#FFFFFF"
                textColor="#A1A1AA"
                activeTextColor="#0B0B0C"
                size="sm"
                radius={10}
                ariaLabel="Map view mode"
              />

              {mapMode === 'interactive' ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => (z > 20 ? 6 : 1))}
                    disabled={zoomLevel === 1}
                    className="p-1.5 rounded-lg bg-[#141416] border border-white/10 text-zinc-300 hover:text-[#FFFFFF] disabled:opacity-40 transition cursor-pointer"
                    title="Zoom Out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11px] font-mono text-zinc-400 px-1.5">
                    {zoomLevel === 1 ? 'National View' : zoomLevel <= 10 ? 'Regional Zoom' : 'Local Focus'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => (z === 1 ? 6 : zoomForRadius(radiusKm)))}
                    disabled={zoomLevel >= 28}
                    className="p-1.5 rounded-lg bg-[#141416] border border-white/10 text-zinc-300 hover:text-[#FFFFFF] disabled:opacity-40 transition cursor-pointer"
                    title="Zoom In"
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

                {/* Active Location Center Marker (User GPS or City Center) */}
                {activeLocationPin &&
                  activeLocationPin.x >= 0 &&
                  activeLocationPin.x <= 100 &&
                  activeLocationPin.y >= 0 &&
                  activeLocationPin.y <= 100 && (
                    <div
                      style={{ left: `${activeLocationPin.x}%`, top: `${activeLocationPin.y}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none"
                    >
                      <span className="absolute -inset-4 rounded-full border border-emerald-400/50 animate-ping" />
                      <div className="w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-[#0B0B0C] shadow-lg" />
                    </div>
                  )}

                {/* Hospital Pins */}
                {pinPositions.map(({ hospital, x, y }) => {
                  if (x < -5 || x > 105 || y < -5 || y > 105) return null;
                  const isSelected = selectedHospital?.id === hospital.id;
                  const Icon = CATEGORY_ICONS[hospital.bodyPart] || MapPin;
                  const clampedX = Math.min(92, Math.max(8, x));
                  const clampedY = Math.min(88, Math.max(10, y));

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
                        <span className="text-[10px] font-bold whitespace-nowrap max-w-[110px] truncate">
                          {zoomLevel > 10 ? hospital.name : hospital.city}
                        </span>
                      </div>
                    </button>
                  );
                })}

                {/* Map Legend Overlay */}
                <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                  <div className="px-3 py-1.5 rounded-xl bg-[#0B0B0C]/90 border border-white/15 text-[11px] text-zinc-300 backdrop-blur-md">
                    {activeLocation
                      ? `Showing centers near ${activeLocation.label} • Green dot = search center`
                      : 'Click any pin or choose a city (e.g. Delhi NCR) above'}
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
                    ★ {selectedHospital.rating}
                    {selectedHospital.reviewsCount
                      ? ` (${selectedHospital.reviewsCount.toLocaleString('en-IN')} reviews)`
                      : ' • OpenStreetMap'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-[#0B0B0C] border border-white/10 flex items-center gap-2 text-zinc-300">
                  <Phone className="w-3.5 h-3.5 text-[#FFFFFF] shrink-0" />
                  <span className="font-mono truncate">{selectedHospital.phone}</span>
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
                  {selectedHospital.distanceKm !== null && ` • ${selectedHospital.distanceKm.toFixed(1)} km`}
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
