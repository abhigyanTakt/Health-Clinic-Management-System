export const INDIAN_STATES_AND_UTS = [
  // 28 States
  { name: 'Andhra Pradesh', code: 'AP', type: 'State', lat: 15.9129, lng: 79.7400 },
  { name: 'Arunachal Pradesh', code: 'AR', type: 'State', lat: 28.2180, lng: 94.7278 },
  { name: 'Assam', code: 'AS', type: 'State', lat: 26.2006, lng: 92.9376 },
  { name: 'Bihar', code: 'BR', type: 'State', lat: 25.0961, lng: 85.3131 },
  { name: 'Chhattisgarh', code: 'CG', type: 'State', lat: 21.2787, lng: 81.8661 },
  { name: 'Goa', code: 'GA', type: 'State', lat: 15.2993, lng: 74.1240 },
  { name: 'Gujarat', code: 'GJ', type: 'State', lat: 22.2587, lng: 71.1924 },
  { name: 'Haryana', code: 'HR', type: 'State', lat: 29.0588, lng: 76.0856 },
  { name: 'Himachal Pradesh', code: 'HP', type: 'State', lat: 31.1048, lng: 77.1734 },
  { name: 'Jharkhand', code: 'JH', type: 'State', lat: 23.6102, lng: 85.2799 },
  { name: 'Karnataka', code: 'KA', type: 'State', lat: 15.3173, lng: 75.7139 },
  { name: 'Kerala', code: 'KL', type: 'State', lat: 10.8505, lng: 76.2711 },
  { name: 'Madhya Pradesh', code: 'MP', type: 'State', lat: 22.9734, lng: 78.6569 },
  { name: 'Maharashtra', code: 'MH', type: 'State', lat: 19.7515, lng: 75.7139 },
  { name: 'Manipur', code: 'MN', type: 'State', lat: 24.6637, lng: 93.9063 },
  { name: 'Meghalaya', code: 'ML', type: 'State', lat: 25.4670, lng: 91.3662 },
  { name: 'Mizoram', code: 'MZ', type: 'State', lat: 23.1645, lng: 92.9376 },
  { name: 'Nagaland', code: 'NL', type: 'State', lat: 26.1584, lng: 94.5624 },
  { name: 'Odisha', code: 'OD', type: 'State', lat: 20.9517, lng: 85.0985 },
  { name: 'Punjab', code: 'PB', type: 'State', lat: 31.1471, lng: 75.3412 },
  { name: 'Rajasthan', code: 'RJ', type: 'State', lat: 27.0238, lng: 74.2179 },
  { name: 'Sikkim', code: 'SK', type: 'State', lat: 27.5330, lng: 88.5122 },
  { name: 'Tamil Nadu', code: 'TN', type: 'State', lat: 11.1271, lng: 78.6569 },
  { name: 'Telangana', code: 'TS', type: 'State', lat: 18.1124, lng: 79.0193 },
  { name: 'Tripura', code: 'TR', type: 'State', lat: 23.9408, lng: 91.9882 },
  { name: 'Uttar Pradesh', code: 'UP', type: 'State', lat: 26.8467, lng: 80.9462 },
  { name: 'Uttarakhand', code: 'UK', type: 'State', lat: 30.0668, lng: 79.0193 },
  { name: 'West Bengal', code: 'WB', type: 'State', lat: 22.9868, lng: 87.8550 },

  // 8 Union Territories
  { name: 'Andaman and Nicobar Islands', code: 'AN', type: 'Union Territory', lat: 11.7401, lng: 92.6586 },
  { name: 'Chandigarh', code: 'CH', type: 'Union Territory', lat: 30.7333, lng: 76.7794 },
  { name: 'Dadra and Nagar Haveli and Daman and Diu', code: 'DN', type: 'Union Territory', lat: 20.4283, lng: 72.8397 },
  { name: 'Delhi', code: 'DL', type: 'Union Territory', lat: 28.6139, lng: 77.2090 },
  { name: 'Jammu and Kashmir', code: 'JK', type: 'Union Territory', lat: 33.7782, lng: 76.5762 },
  { name: 'Ladakh', code: 'LA', type: 'Union Territory', lat: 34.1526, lng: 77.5771 },
  { name: 'Lakshadweep', code: 'LD', type: 'Union Territory', lat: 10.5667, lng: 72.6417 },
  { name: 'Puducherry', code: 'PY', type: 'Union Territory', lat: 11.9416, lng: 79.8083 },
];

export const INDIAN_STATE_NAMES = INDIAN_STATES_AND_UTS.map((s) => s.name);

export const TRUSTED_AUTHORIZATION_TYPES = [
  {
    id: 'CEA',
    label: 'Clinical Establishments Act (CEA) Registration',
    placeholder: 'e.g. CEA/DL/2024/004821',
  },
  {
    id: 'NABH',
    label: 'NABH Hospital Accreditation',
    placeholder: 'e.g. NABH-H-2023-1194',
  },
  {
    id: 'ABDM_HFR',
    label: 'ABDM Health Facility Registry (HFR) ID',
    placeholder: 'e.g. IN071000294812',
  },
  {
    id: 'STATE_DMHO',
    label: 'State Health Authority / DMHO License',
    placeholder: 'e.g. MH-DMHO-HOSP-89214',
  },
  {
    id: 'CGHS_PMJAY',
    label: 'CGHS / Ayushman Bharat PM-JAY Empanelment',
    placeholder: 'e.g. PMJAY-IN-KA-55019',
  },
];

export function isValidIndianState(stateName) {
  if (!stateName || typeof stateName !== 'string') return false;
  const normalized = stateName.trim().toLowerCase();
  return INDIAN_STATES_AND_UTS.some((s) => s.name.toLowerCase() === normalized);
}

export function getIndianStateCoords(stateName) {
  if (!stateName) return { lat: 20.5937, lng: 78.9629 };
  const match = INDIAN_STATES_AND_UTS.find(
    (s) => s.name.toLowerCase() === stateName.trim().toLowerCase()
  );
  return match ? { lat: match.lat, lng: match.lng } : { lat: 20.5937, lng: 78.9629 };
}

export function isValidIndianPin(pin) {
  return /^[1-9][0-9]{5}$/.test((pin || '').trim());
}

export function isValidIndianMobile(phone) {
  const digits = (phone || '').replace(/[^0-9]/g, '');
  const last10 = digits.length > 10 ? digits.slice(-10) : digits;
  return /^[6-9][0-9]{9}$/.test(last10);
}

export function isValidTrustedAuthId(authId) {
  const cleaned = (authId || '').trim();
  return /^[A-Za-z0-9/_-]{6,40}$/.test(cleaned);
}
