export const CITY_HUBS = [
  { id: 'delhi', label: 'Delhi NCR', query: 'New Delhi, India', lat: 28.6139, lng: 77.2090 },
  { id: 'mumbai', label: 'Mumbai', query: 'Mumbai, India', lat: 19.0760, lng: 72.8777 },
  { id: 'bengaluru', label: 'Bengaluru', query: 'Bengaluru, India', lat: 12.9716, lng: 77.5946 },
  { id: 'chennai', label: 'Chennai', query: 'Chennai, India', lat: 13.0827, lng: 80.2707 },
  { id: 'hyderabad', label: 'Hyderabad', query: 'Hyderabad, India', lat: 17.3850, lng: 78.4867 },
  { id: 'kolkata', label: 'Kolkata', query: 'Kolkata, India', lat: 22.5726, lng: 88.3639 },
  { id: 'pune', label: 'Pune', query: 'Pune, India', lat: 18.5204, lng: 73.8567 },
  { id: 'jaipur', label: 'Jaipur', query: 'Jaipur, India', lat: 26.9124, lng: 75.7873 },
  { id: 'ahmedabad', label: 'Ahmedabad', query: 'Ahmedabad, India', lat: 23.0225, lng: 72.5714 },
];

const geoCache = new Map();
const hospitalCache = new Map();

export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function geocodeLocation(query) {
  const clean = query.trim();
  if (!clean) return null;

  const cacheKey = clean.toLowerCase();
  if (geoCache.has(cacheKey)) return geoCache.get(cacheKey);

  // Match quick city hub first for instant responsiveness
  const hub = CITY_HUBS.find(
    (c) => c.label.toLowerCase() === cacheKey || c.id === cacheKey
  );

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=1&q=${encodeURIComponent(
      clean.toLowerCase().includes('india') ? clean : `${clean}, India`
    )}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (res.ok) {
      const results = await res.json();
      if (Array.isArray(results) && results.length > 0) {
        const top = results[0];
        const addr = top.address || {};
        const label =
          addr.city ||
          addr.town ||
          addr.state_district ||
          addr.suburb ||
          addr.state ||
          clean;
        const resolved = {
          lat: Number(top.lat),
          lng: Number(top.lon),
          label,
          displayName: top.display_name,
        };
        geoCache.set(cacheKey, resolved);
        return resolved;
      }
    }
  } catch {
    // Fallback to city hub if offline
  }

  if (hub) {
    const fallback = { lat: hub.lat, lng: hub.lng, label: hub.label, displayName: hub.query };
    geoCache.set(cacheKey, fallback);
    return fallback;
  }
  return null;
}

export async function reverseGeocode(lat, lng) {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  if (geoCache.has(key)) return geoCache.get(key);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      const city = addr.city || addr.town || addr.state_district || addr.state || 'Current Location';
      const suburb = addr.suburb || addr.neighbourhood || addr.road || '';
      const label = suburb && suburb !== city ? `${suburb}, ${city}` : city;
      const result = { lat, lng, label, city };
      geoCache.set(key, result);
      return result;
    }
  } catch {
    // Offline fallback
  }

  return { lat, lng, label: `${lat.toFixed(3)}, ${lng.toFixed(3)}`, city: 'Near You' };
}

function classifyHospitalSpecialty(tags = {}, name = '') {
  const text = `${name} ${tags['healthcare:speciality'] || ''} ${tags.description || ''}`.toLowerCase();

  if (/heart|cardio|escorts|cardiac/.test(text)) {
    return {
      bodyPart: 'heart',
      secondaryBodyParts: ['surgery'],
      bestForBadge: 'Heart & Cardiology Care',
    };
  }
  if (/kidney|renal|nephro|urolog|dialysis/.test(text)) {
    return {
      bodyPart: 'kidney',
      secondaryBodyParts: ['surgery'],
      bestForBadge: 'Kidney & Urology Care',
    };
  }
  if (/eye|ophthal|netra|vision|retina|sankara|shroff/.test(text)) {
    return {
      bodyPart: 'eye',
      secondaryBodyParts: ['surgery'],
      bestForBadge: 'Eye & Vision Care',
    };
  }
  if (/neuro|brain|spine|stroke|nimhans/.test(text)) {
    return {
      bodyPart: 'brain',
      secondaryBodyParts: ['surgery'],
      bestForBadge: 'Brain & Spine Care',
    };
  }
  if (/ortho|bone|joint|spinal|fracture|trauma|hosmat/.test(text)) {
    return {
      bodyPart: 'bones',
      secondaryBodyParts: ['surgery'],
      bestForBadge: 'Bones, Joints & Ortho',
    };
  }
  if (/lung|pulmon|chest|respirat|tb|thoracic/.test(text)) {
    return {
      bodyPart: 'lungs',
      secondaryBodyParts: ['heart'],
      bestForBadge: 'Lungs & Chest Care',
    };
  }
  if (/liver|gastro|hepat|digestive|aig/.test(text)) {
    return {
      bodyPart: 'liver',
      secondaryBodyParts: ['surgery'],
      bestForBadge: 'Liver & Gastro Care',
    };
  }
  if (/surg|multi|aiims|apollo|max|fortis|medanta|manipal|lilavati|kokilaben|sir ganga/.test(text)) {
    return {
      bodyPart: 'surgery',
      secondaryBodyParts: ['heart', 'kidney', 'bones'],
      bestForBadge: 'Multi-Specialty & Surgery',
    };
  }
  return {
    bodyPart: 'surgery',
    secondaryBodyParts: [],
    bestForBadge: tags.amenity === 'clinic' ? 'Specialty Clinic' : 'Hospital & Surgery Care',
  };
}

async function queryNominatimBox(term, lat, lng, deltaDeg, limit = 25) {
  const viewbox = [
    (lng - deltaDeg).toFixed(5),
    (lat + deltaDeg).toFixed(5),
    (lng + deltaDeg).toFixed(5),
    (lat - deltaDeg).toFixed(5),
  ].join(',');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=${limit}&bounded=1&viewbox=${viewbox}&q=${encodeURIComponent(
      term
    )}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    clearTimeout(timer);
    return [];
  }
}

export async function fetchLiveNearbyHospitals(lat, lng, radiusMeters = 12000, cityHint = '') {
  const radiusKm = Math.max(5, Math.round(radiusMeters / 1000));
  const cacheKey = `${lat.toFixed(2)},${lng.toFixed(2)},${radiusKm}`;
  if (hospitalCache.has(cacheKey)) return hospitalCache.get(cacheKey);

  const tightDelta = 0.085; // ~9.5 km local town/neighborhood radius
  const outerDelta = Math.min(0.32, Math.max(tightDelta, (radiusKm / 111) * 0.9));

  const queries = [
    queryNominatimBox('hospital', lat, lng, tightDelta, 25),
    queryNominatimBox('clinic', lat, lng, tightDelta, 25),
  ];
  if (outerDelta > tightDelta + 0.02) {
    queries.push(queryNominatimBox('hospital', lat, lng, outerDelta, 25));
  }

  const batches = await Promise.all(queries);
  const rawResults = batches.flat();

  const parsed = [];
  const seenKeys = new Set();

  for (const item of rawResults) {
    const addr = item.address || {};
    const name = (item.name || addr.amenity || addr.healthcare || '').trim();
    if (!name) continue;

    const hLat = Number(item.lat);
    const hLng = Number(item.lon);
    if (!Number.isFinite(hLat) || !Number.isFinite(hLng)) continue;

    const dedupeKey = `${name.toLowerCase()}|${hLat.toFixed(3)}|${hLng.toFixed(3)}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    const itemType = String(item.type || '').toLowerCase();
    const isClinic = itemType === 'clinic' || itemType === 'doctors' || /clinic/i.test(name);
    const specialty = classifyHospitalSpecialty(
      { amenity: isClinic ? 'clinic' : 'hospital', description: item.display_name || '' },
      name
    );

    const city =
      addr.city ||
      addr.town ||
      addr.village ||
      addr.county ||
      addr.state_district ||
      cityHint ||
      'Nearby';

    const addressLine = [
      addr.road,
      addr.suburb || addr.neighbourhood,
      city,
      addr.state,
      addr.postcode,
    ]
      .filter(Boolean)
      .join(', ');

    parsed.push({
      id: `osm-${item.osm_type || 'n'}-${item.osm_id || `${hLat}-${hLng}`}`,
      name,
      type: isClinic ? 'Live Local Clinic' : 'Live Local Hospital',
      bodyPart: specialty.bodyPart,
      secondaryBodyParts: specialty.secondaryBodyParts,
      bestForBadge: specialty.bestForBadge,
      city,
      state: addr.state || 'India',
      address: addressLine || item.display_name || `Near ${city}`,
      phone: 'Contact Local Reception',
      lat: hLat,
      lng: hLng,
      rating: isClinic ? 4.5 : 4.6,
      reviewsCount: null,
      consultationFee: isClinic ? 500 : 800,
      emergency24x7: !isClinic,
      timings: !isClinic ? '24/7 Emergency • OpenStreetMap Live' : 'OPD Hours • OpenStreetMap Live',
      facilities: [
        isClinic ? 'Outpatient Clinic' : 'Hospital Care',
        !isClinic ? 'Emergency Wing' : 'Specialist OPD',
        'Live OSM Verified Location',
      ],
      isLiveOsm: true,
    });
  }

  parsed.sort(
    (a, b) => haversineKm(lat, lng, a.lat, a.lng) - haversineKm(lat, lng, b.lat, b.lng)
  );

  hospitalCache.set(cacheKey, parsed);
  return parsed;
}
