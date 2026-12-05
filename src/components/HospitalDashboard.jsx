import { useEffect, useState } from 'react';
import {
  Activity,
  Ambulance,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ClipboardList,
  FileText,
  HeartPulse,
  LogOut,
  MapPin,
  Phone,
  Pill,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Stethoscope,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useClinicStore } from '../store/useClinicStore';
import { MedicalReportsVault } from './MedicalReportsVault';
import { LanguageSwitcher } from './LanguageSwitcher';
import { useTranslation } from '../lib/useTranslation';

const STATUS_BADGE_MAP = {
  'On Duty': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  'On Call': 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  'Off Duty': 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30',
  Break: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  Available: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Dispatched: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  'En Route': 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  Maintenance: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30',
  Critical: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  Urgent: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  Moderate: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  'Active ER': 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  'In OT': 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  Stabilized: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Admitted: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  'Under Observation': 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  Discharged: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30',
  Verified: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  'Pending Review': 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  'In Stock': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  'Low Stock': 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  'Out of Stock': 'bg-rose-500/20 text-rose-300 border-rose-500/40',
};

function StatusPill({ status }) {
  const cls = STATUS_BADGE_MAP[status] || 'bg-white/10 text-zinc-200 border-white/20';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${cls}`}>
      {status}
    </span>
  );
}

export function HospitalDashboard({ user, onLogout }) {
  const {
    hospitalOperations,
    loadHospitalOperationsFromBackend,
    addHospitalStaff,
    updateHospitalStaffStatus,
    addEmergencyCase,
    updateEmergencyCaseStatus,
    addHospitalReport,
    verifyHospitalReport,
    addHospitalPatient,
    updateHospitalPatientStatus,
    addAmbulance,
    dispatchAmbulance,
    updateAmbulanceStatus,
    addNurseStaff,
    updateNurseStatus,
    addMedicineStaff,
    updateMedicineStaffStatus,
    addMedicineStock,
    adjustMedicineStock,
  } = useClinicStore();
  const { t } = useTranslation();

  const [activeModule, setActiveModule] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [nurseShiftFilter, setNurseShiftFilter] = useState('all');
  const [reportStatusFilter, setReportStatusFilter] = useState('all');

  // Form states for quick creation inside each module
  const [staffForm, setStaffForm] = useState({
    name: '',
    role: '',
    department: 'General Medicine',
    licenseId: '',
    shift: 'Morning (07:00 - 15:00)',
    phone: '',
  });
  const [erForm, setErForm] = useState({
    patientName: '',
    age: '40',
    gender: 'Male',
    severity: 'Urgent',
    complaint: '',
    bay: 'Trauma Bay 02',
    vitals: 'BP 130/85 • HR 92 bpm • SpO2 97%',
    ambulanceId: 'Walk-in',
    attendingDoctor: 'Dr. Vikramaditya Rao',
  });
  const [reportForm, setReportForm] = useState({
    title: '',
    category: 'Diagnostics Lab',
    patientName: '',
    department: 'Emergency & Trauma',
    authoredBy: user?.fullName || 'Hospital Medical Officer',
    summary: '',
  });
  const [patientForm, setPatientForm] = useState({
    fullName: '',
    age: '35',
    gender: 'Female',
    admissionType: 'IPD',
    wardBed: 'Ward-A-08',
    attendingDoctor: 'Dr. Ananya Deshmukh',
    assignedNurse: 'Sr. Priya Menon',
    diagnosis: '',
    phone: '',
  });
  const [ambulanceForm, setAmbulanceForm] = useState({
    vehicleNumber: '',
    type: 'ALS Cardiac ICU',
    driverName: '',
    paramedicName: '',
    phone: '',
    zone: '',
  });
  const [dispatchForm, setDispatchForm] = useState({
    ambulanceId: hospitalOperations.ambulances[0]?.id || '',
    assignedCase: '',
    zone: '',
  });
  const [nurseForm, setNurseForm] = useState({
    fullName: '',
    incRegistration: '',
    ward: 'Cardiac Care Unit (CCU)',
    shift: 'Morning (07:00 - 15:00)',
    phone: '',
  });
  const [medicineStaffForm, setMedicineStaffForm] = useState({
    fullName: '',
    role: 'Clinical Pharmacist',
    pciLicense: '',
    department: 'Central Inpatient Pharmacy',
    shift: 'Morning (08:00 - 16:00)',
    phone: '',
  });
  const [stockForm, setStockForm] = useState({
    name: '',
    category: 'Emergency Care',
    batch: '',
    quantity: '50',
    unit: 'Vials',
  });

  useEffect(() => {
    loadHospitalOperationsFromBackend();
  }, [loadHospitalOperationsFromBackend]);

  const profile = user?.hospitalProfile || {
    hospitalName: 'Indraprastha PulseCare Multi-Specialty Hospital',
    addressName: 'Sarita Vihar, Delhi-Mathura Road, Block A',
    city: 'New Delhi',
    state: 'Delhi',
    pinCode: '110076',
    country: 'India',
    trustedAuthType: 'NABH',
    trustedAuthId: 'NABH-H-2024-1194',
    authorizedSignatory: user?.fullName || 'Medical Superintendent',
    signatoryDesignation: 'Medical Superintendent',
    emergencyHelpline: '+91 11 2692 5858',
    detailsVerified: true,
    verificationStatus: 'verified',
  };

  const q = searchQuery.trim().toLowerCase();
  const matchesQuery = (...fields) =>
    !q || fields.some((f) => String(f || '').toLowerCase().includes(q));

  const navTabs = [
    { id: 'overview', label: t.dashboards.hospitalTabs.overview, icon: Building2 },
    { id: 'staff', label: t.dashboards.hospitalTabs.staff, icon: UserCheck, count: hospitalOperations.staff.length },
    {
      id: 'emergency',
      label: t.dashboards.hospitalTabs.emergency,
      icon: Siren,
      count: hospitalOperations.emergencyCases.filter((c) => c.status === 'Active ER' || c.status === 'In OT').length,
    },
    { id: 'reports', label: t.dashboards.hospitalTabs.reports, icon: FileText, count: hospitalOperations.reports.length },
    { id: 'patients', label: t.dashboards.hospitalTabs.patients, icon: Users, count: hospitalOperations.hospitalPatients.length },
    {
      id: 'ambulance',
      label: t.dashboards.hospitalTabs.ambulance,
      icon: Ambulance,
      count: hospitalOperations.ambulances.filter((a) => a.status === 'Available').length,
    },
    { id: 'nurse_staff', label: t.dashboards.hospitalTabs.nurse_staff, icon: HeartPulse, count: hospitalOperations.nurseStaff.length },
    { id: 'medicine_staff', label: t.dashboards.hospitalTabs.medicine_staff, icon: Pill, count: hospitalOperations.medicineStaff.length },
  ];

  const handleAddStaff = (e) => {
    e.preventDefault();
    if (!staffForm.name.trim() || !staffForm.role.trim()) return;
    addHospitalStaff(staffForm);
    setStaffForm({
      name: '',
      role: '',
      department: 'General Medicine',
      licenseId: '',
      shift: 'Morning (07:00 - 15:00)',
      phone: '',
    });
  };

  const handleAddEmergency = (e) => {
    e.preventDefault();
    if (!erForm.patientName.trim() || !erForm.complaint.trim()) return;
    addEmergencyCase({ ...erForm, age: Number(erForm.age) || 35 });
    setErForm({
      ...erForm,
      patientName: '',
      complaint: '',
    });
  };

  const handleAddReport = (e) => {
    e.preventDefault();
    if (!reportForm.title.trim() || !reportForm.patientName.trim()) return;
    addHospitalReport(reportForm);
    setReportForm({
      ...reportForm,
      title: '',
      patientName: '',
      summary: '',
    });
  };

  const handleAddPatient = (e) => {
    e.preventDefault();
    if (!patientForm.fullName.trim() || !patientForm.diagnosis.trim()) return;
    addHospitalPatient({ ...patientForm, age: Number(patientForm.age) || 30 });
    setPatientForm({
      ...patientForm,
      fullName: '',
      diagnosis: '',
      phone: '',
    });
  };

  const handleAddAmbulance = (e) => {
    e.preventDefault();
    if (!ambulanceForm.vehicleNumber.trim() || !ambulanceForm.driverName.trim()) return;
    addAmbulance(ambulanceForm);
    setAmbulanceForm({
      vehicleNumber: '',
      type: 'ALS Cardiac ICU',
      driverName: '',
      paramedicName: '',
      phone: '',
      zone: '',
    });
  };

  const handleDispatchAmbulance = (e) => {
    e.preventDefault();
    const targetId = dispatchForm.ambulanceId || hospitalOperations.ambulances[0]?.id;
    if (!targetId || !dispatchForm.assignedCase.trim()) return;
    dispatchAmbulance(targetId, dispatchForm.assignedCase.trim(), dispatchForm.zone.trim());
    setDispatchForm({ ...dispatchForm, assignedCase: '', zone: '' });
  };

  const handleAddNurse = (e) => {
    e.preventDefault();
    if (!nurseForm.fullName.trim() || !nurseForm.incRegistration.trim()) return;
    addNurseStaff(nurseForm);
    setNurseForm({
      fullName: '',
      incRegistration: '',
      ward: 'Cardiac Care Unit (CCU)',
      shift: 'Morning (07:00 - 15:00)',
      phone: '',
    });
  };

  const handleAddMedicineStaff = (e) => {
    e.preventDefault();
    if (!medicineStaffForm.fullName.trim() || !medicineStaffForm.pciLicense.trim()) return;
    addMedicineStaff(medicineStaffForm);
    setMedicineStaffForm({
      fullName: '',
      role: 'Clinical Pharmacist',
      pciLicense: '',
      department: 'Central Inpatient Pharmacy',
      shift: 'Morning (08:00 - 16:00)',
      phone: '',
    });
  };

  const handleAddStock = (e) => {
    e.preventDefault();
    if (!stockForm.name.trim()) return;
    addMedicineStock(stockForm);
    setStockForm({
      name: '',
      category: 'Emergency Care',
      batch: '',
      quantity: '50',
      unit: 'Vials',
    });
  };

  const filteredStaff = hospitalOperations.staff.filter((s) =>
    matchesQuery(s.name, s.role, s.department, s.licenseId)
  );
  const filteredEmergency = hospitalOperations.emergencyCases.filter((c) =>
    matchesQuery(c.id, c.patientName, c.complaint, c.bay, c.attendingDoctor)
  );
  const filteredReports = hospitalOperations.reports.filter(
    (r) =>
      (reportStatusFilter === 'all' || r.status === reportStatusFilter) &&
      matchesQuery(r.id, r.title, r.patientName, r.category, r.department, r.authoredBy)
  );
  const filteredPatients = hospitalOperations.hospitalPatients.filter((p) =>
    matchesQuery(p.id, p.fullName, p.wardBed, p.diagnosis, p.attendingDoctor, p.assignedNurse)
  );
  const filteredAmbulances = hospitalOperations.ambulances.filter((a) =>
    matchesQuery(a.id, a.vehicleNumber, a.type, a.driverName, a.zone, a.assignedCase)
  );
  const filteredNurses = hospitalOperations.nurseStaff.filter(
    (n) =>
      (nurseShiftFilter === 'all' || n.shift.toLowerCase().includes(nurseShiftFilter)) &&
      matchesQuery(n.id, n.fullName, n.incRegistration, n.ward)
  );
  const filteredMedStaff = hospitalOperations.medicineStaff.filter((m) =>
    matchesQuery(m.id, m.fullName, m.role, m.pciLicense, m.department)
  );
  const filteredStock = hospitalOperations.medicineStock.filter((s) =>
    matchesQuery(s.name, s.category, s.batch)
  );

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-[#FFFFFF] flex flex-col font-backend">
      {/* Top Hospital Command Header */}
      <header className="sticky top-0 z-40 bg-[#0B0B0C]/90 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3">
              {onLogout && <LanguageSwitcher />}
              <div className="w-11 h-11 rounded-2xl bg-[#FFFFFF] text-[#0B0B0C] flex items-center justify-center shrink-0">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-serif-display text-lg sm:text-xl font-bold text-[#FFFFFF] tracking-tight">
                    {profile.hospitalName}
                  </h1>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 uppercase tracking-wider">
                    <BadgeCheck className="w-3 h-3" /> {t.dashboards.verifiedIndiaFacility}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/10 text-zinc-200 border border-white/20">
                    {profile.trustedAuthType}: {profile.trustedAuthId}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-zinc-300" />
                    {profile.addressName}, {profile.city}, {profile.state} - {profile.pinCode}, India
                  </span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 text-zinc-300">
                    <Phone className="w-3 h-3" />
                    ER: {profile.emergencyHelpline}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative flex-1 sm:w-56">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-zinc-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.dashboards.hospitalSearchPlaceholder}
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#141416] border border-white/15 text-xs text-[#FFFFFF] placeholder:text-zinc-500 focus:outline-none focus:border-white/40"
                />
              </div>

              {onLogout && (
                <button
                  onClick={onLogout}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 text-zinc-200 hover:text-[#FFFFFF] text-xs font-semibold border border-white/15 transition cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t.app.logOut}</span>
                </button>
              )}
            </div>
          </div>

          {/* 7-Module Hospital Navigation */}
          <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-white/10 scrollbar-none">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeModule === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveModule(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                    isActive
                      ? 'bg-[#FFFFFF] text-[#0B0B0C] shadow-md'
                      : 'text-zinc-400 hover:text-[#FFFFFF] hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                        isActive ? 'bg-[#0B0B0C] text-[#FFFFFF]' : 'bg-white/10 text-zinc-300'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
        {/* ================================================================ */}
        {/* OVERVIEW MODULE                                                  */}
        {/* ================================================================ */}
        {activeModule === 'overview' && (
          <div className="space-y-6 animate-fade-rise">
            {/* Trusted Authorization & Region Dossier */}
            <div className="rounded-3xl bg-[#121214] border border-white/15 p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-8 space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Authenticated & Authorized Indian Hospital Portal</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#FFFFFF]">
                  {profile.hospitalName}
                </h2>
                <p className="text-xs text-zinc-300">
                  Authorized Signatory: <strong className="text-[#FFFFFF]">{profile.authorizedSignatory}</strong> ({profile.signatoryDesignation}) • Address: {profile.addressName}, {profile.city}, {profile.state} ({profile.pinCode}), India.
                </p>
              </div>
              <div className="lg:col-span-4 grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-2xl bg-[#0B0B0C] border border-white/10">
                  <span className="text-[10px] text-zinc-400 block">Trusted Authority</span>
                  <span className="font-mono font-bold text-[#FFFFFF]">{profile.trustedAuthType}</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#0B0B0C] border border-white/10">
                  <span className="text-[10px] text-zinc-400 block">License / Reg ID</span>
                  <span className="font-mono font-bold text-[#FFFFFF] break-all">{profile.trustedAuthId}</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#0B0B0C] border border-white/10">
                  <span className="text-[10px] text-zinc-400 block">Region Scope</span>
                  <span className="font-semibold text-[#FFFFFF]">🇮🇳 {profile.state}, India</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#0B0B0C] border border-white/10">
                  <span className="text-[10px] text-zinc-400 block">Verification</span>
                  <span className="font-semibold text-emerald-300 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                  </span>
                </div>
              </div>
            </div>

            {/* 7 Module Quick Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  id: 'staff',
                  title: 'Hospital Staff',
                  metric: `${hospitalOperations.staff.filter((s) => s.status === 'On Duty').length} On Duty`,
                  sub: `${hospitalOperations.staff.length} total doctors & officers`,
                  icon: UserCheck,
                },
                {
                  id: 'emergency',
                  title: 'Emergency & Trauma',
                  metric: `${hospitalOperations.emergencyCases.filter((c) => c.status !== 'Stabilized').length} Active ER`,
                  sub: `${hospitalOperations.emergencyCases.length} emergency cases tracked`,
                  icon: Siren,
                },
                {
                  id: 'reports',
                  title: 'Clinical Reports',
                  metric: `${hospitalOperations.reports.length} Reports`,
                  sub: `${hospitalOperations.reports.filter((r) => r.status === 'Pending Review').length} pending sign-off`,
                  icon: FileText,
                },
                {
                  id: 'patients',
                  title: 'Hospital Patients',
                  metric: `${hospitalOperations.hospitalPatients.filter((p) => p.status !== 'Discharged').length} In Care`,
                  sub: `${hospitalOperations.hospitalPatients.length} IPD/OPD records`,
                  icon: Users,
                },
                {
                  id: 'ambulance',
                  title: 'Ambulance Fleet',
                  metric: `${hospitalOperations.ambulances.filter((a) => a.status === 'Available').length} Available`,
                  sub: `${hospitalOperations.ambulances.length} ALS/BLS vehicles`,
                  icon: Ambulance,
                },
                {
                  id: 'nurse_staff',
                  title: 'Nurse Staff',
                  metric: `${hospitalOperations.nurseStaff.filter((n) => n.status === 'On Duty').length} Active RNs`,
                  sub: `${hospitalOperations.nurseStaff.length} INC-registered nurses`,
                  icon: HeartPulse,
                },
                {
                  id: 'medicine_staff',
                  title: 'Medicine Staff & Stock',
                  metric: `${hospitalOperations.medicineStaff.length} Pharmacists`,
                  sub: `${hospitalOperations.medicineStock.filter((m) => m.status !== 'In Stock').length} low-stock alerts`,
                  icon: Pill,
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.id}
                    onClick={() => setActiveModule(card.id)}
                    className="p-5 rounded-2xl bg-[#121214] hover:bg-[#18181B] border border-white/10 hover:border-white/30 text-left transition cursor-pointer space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-xl bg-white/10 text-[#FFFFFF] flex items-center justify-center border border-white/15">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-[10px] font-semibold text-zinc-400">Open →</span>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-400 font-medium">{card.title}</p>
                      <p className="text-lg font-bold text-[#FFFFFF] mt-0.5">{card.metric}</p>
                      <p className="text-[11px] text-zinc-500 mt-1">{card.sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* 1. STAFF MODULE                                                  */}
        {/* ================================================================ */}
        {activeModule === 'staff' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-rise">
            <form
              onSubmit={handleAddStaff}
              className="lg:col-span-4 p-5 rounded-2xl bg-[#121214] border border-white/15 space-y-3 h-fit"
            >
              <h3 className="text-sm font-bold text-[#FFFFFF] flex items-center gap-2">
                <UserPlus className="w-4 h-4" /> Add Hospital Staff
              </h3>
              <input
                type="text"
                required
                value={staffForm.name}
                onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                placeholder="Full Name (e.g. Dr. Rohan Kapoor)"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
              />
              <input
                type="text"
                required
                value={staffForm.role}
                onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
                placeholder="Role / Designation (e.g. Neurosurgeon)"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={staffForm.department}
                  onChange={(e) => setStaffForm({ ...staffForm, department: e.target.value })}
                  placeholder="Department"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                />
                <input
                  type="text"
                  value={staffForm.licenseId}
                  onChange={(e) => setStaffForm({ ...staffForm, licenseId: e.target.value })}
                  placeholder="NMC / Staff ID"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF] font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={staffForm.shift}
                  onChange={(e) => setStaffForm({ ...staffForm, shift: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                >
                  <option>Morning (07:00 - 15:00)</option>
                  <option>Evening (15:00 - 23:00)</option>
                  <option>Night (23:00 - 07:00)</option>
                  <option>General (09:00 - 18:00)</option>
                </select>
                <input
                  type="text"
                  value={staffForm.phone}
                  onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                  placeholder="+91 98..."
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF] font-mono"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Plus className="w-4 h-4" /> Register Staff Member
              </button>
            </form>

            <div className="lg:col-span-8 space-y-3">
              {filteredStaff.map((member) => (
                <div
                  key={member.id}
                  className="p-4 rounded-2xl bg-[#121214] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-[#FFFFFF]">{member.name}</span>
                      <StatusPill status={member.status} />
                    </div>
                    <p className="text-xs text-zinc-300">
                      {member.role} • <span className="text-zinc-400">{member.department}</span>
                    </p>
                    <p className="text-[11px] text-zinc-400 font-mono">
                      ID: {member.licenseId || 'STAFF'} • {member.shift} • {member.phone}
                    </p>
                  </div>
                  <select
                    value={member.status}
                    onChange={(e) => updateHospitalStaffStatus(member.id, e.target.value)}
                    className="px-3 py-1.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF] cursor-pointer"
                  >
                    <option value="On Duty">On Duty</option>
                    <option value="On Call">On Call</option>
                    <option value="Off Duty">Off Duty</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* 2. EMERGENCY MODULE                                              */}
        {/* ================================================================ */}
        {activeModule === 'emergency' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-rise">
            <form
              onSubmit={handleAddEmergency}
              className="lg:col-span-4 p-5 rounded-2xl bg-[#121214] border border-rose-500/30 space-y-3 h-fit"
            >
              <h3 className="text-sm font-bold text-[#FFFFFF] flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-400" /> Log Emergency Case (24x7 ER)
              </h3>
              <input
                type="text"
                required
                value={erForm.patientName}
                onChange={(e) => setErForm({ ...erForm, patientName: e.target.value })}
                placeholder="Patient Name"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  value={erForm.age}
                  onChange={(e) => setErForm({ ...erForm, age: e.target.value })}
                  placeholder="Age"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                />
                <select
                  value={erForm.gender}
                  onChange={(e) => setErForm({ ...erForm, gender: e.target.value })}
                  className="w-full px-2 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                >
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
                <select
                  value={erForm.severity}
                  onChange={(e) => setErForm({ ...erForm, severity: e.target.value })}
                  className="w-full px-2 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                >
                  <option value="Critical">Critical</option>
                  <option value="Urgent">Urgent</option>
                  <option value="Moderate">Moderate</option>
                </select>
              </div>
              <textarea
                required
                rows={2}
                value={erForm.complaint}
                onChange={(e) => setErForm({ ...erForm, complaint: e.target.value })}
                placeholder="Emergency chief complaint & trauma notes..."
                className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={erForm.bay}
                  onChange={(e) => setErForm({ ...erForm, bay: e.target.value })}
                  placeholder="Trauma Bay / Bed"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                />
                <input
                  type="text"
                  value={erForm.attendingDoctor}
                  onChange={(e) => setErForm({ ...erForm, attendingDoctor: e.target.value })}
                  placeholder="Attending Doctor"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                />
              </div>
              <input
                type="text"
                value={erForm.vitals}
                onChange={(e) => setErForm({ ...erForm, vitals: e.target.value })}
                placeholder="Vitals (BP / HR / SpO2)"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF] font-mono"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-[#FFFFFF] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Siren className="w-4 h-4" /> Admit to Emergency Bay
              </button>
            </form>

            <div className="lg:col-span-8 space-y-3">
              {filteredEmergency.map((er) => (
                <div
                  key={er.id}
                  className="p-4 rounded-2xl bg-[#121214] border border-white/15 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-zinc-400">{er.id}</span>
                      <span className="font-bold text-sm text-[#FFFFFF]">
                        {er.patientName} ({er.age}y, {er.gender})
                      </span>
                      <StatusPill status={er.severity} />
                      <StatusPill status={er.status} />
                    </div>
                    <select
                      value={er.status}
                      onChange={(e) => updateEmergencyCaseStatus(er.id, e.target.value)}
                      className="px-3 py-1 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF] cursor-pointer"
                    >
                      <option value="Active ER">Active ER</option>
                      <option value="In OT">In OT</option>
                      <option value="Stabilized">Stabilized</option>
                      <option value="Admitted">Admitted</option>
                    </select>
                  </div>
                  <p className="text-xs text-zinc-200">{er.complaint}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400 pt-1 border-t border-white/10">
                    <span>
                      Bay: <strong className="text-zinc-200">{er.bay}</strong> • Attending: {er.attendingDoctor}
                    </span>
                    <span className="font-mono text-zinc-300">{er.vitals}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* 3. REPORTS MODULE                                                */}
        {/* ================================================================ */}
        {activeModule === 'reports' && (
          <div className="space-y-6 animate-fade-rise">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleAddReport}
                className="lg:col-span-4 p-5 rounded-2xl bg-[#121214] border border-white/15 space-y-3 h-fit"
              >
                <h3 className="text-sm font-bold text-[#FFFFFF] flex items-center gap-2">
                  <ClipboardList className="w-4 h-4" /> Issue Hospital Report
                </h3>
                <input
                  type="text"
                  required
                  value={reportForm.title}
                  onChange={(e) => setReportForm({ ...reportForm, title: e.target.value })}
                  placeholder="Report Title (e.g. CT Head Trauma Scan)"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={reportForm.category}
                    onChange={(e) => setReportForm({ ...reportForm, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                  >
                    <option>Diagnostics Lab</option>
                    <option>Radiology</option>
                    <option>Cardiology Lab</option>
                    <option>Pathology / ICU</option>
                    <option>Discharge Summary</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={reportForm.patientName}
                    onChange={(e) => setReportForm({ ...reportForm, patientName: e.target.value })}
                    placeholder="Patient Name"
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                  />
                </div>
                <textarea
                  rows={3}
                  value={reportForm.summary}
                  onChange={(e) => setReportForm({ ...reportForm, summary: e.target.value })}
                  placeholder="Clinical findings and diagnostic impression..."
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <Plus className="w-4 h-4" /> Publish Hospital Report
                </button>
              </form>

              <div className="lg:col-span-8 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-300">
                    Hospital Clinical & Diagnostic Reports
                  </span>
                  <div className="flex gap-1.5">
                    {['all', 'Verified', 'Pending Review'].map((st) => (
                      <button
                        key={st}
                        onClick={() => setReportStatusFilter(st)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          reportStatusFilter === st
                            ? 'bg-[#FFFFFF] text-[#0B0B0C]'
                            : 'bg-[#121214] text-zinc-400 border border-white/10'
                        }`}
                      >
                        {st === 'all' ? 'All' : st}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="p-4 rounded-2xl bg-[#121214] border border-white/10 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs text-zinc-400">{rep.id}</span>
                        <span className="font-bold text-sm text-[#FFFFFF]">{rep.title}</span>
                        <StatusPill status={rep.status} />
                      </div>
                      {rep.status !== 'Verified' && (
                        <button
                          onClick={() => verifyHospitalReport(rep.id)}
                          className="px-3 py-1 rounded-lg bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-[11px] font-bold cursor-pointer transition"
                        >
                          Verify & Sign Off
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-zinc-300">{rep.summary}</p>
                    <p className="text-[11px] text-zinc-400">
                      Patient: <strong className="text-zinc-200">{rep.patientName}</strong> • {rep.category} • By {rep.authoredBy} • {rep.date}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-white/10">
              <MedicalReportsVault allowUpload allowDelete />
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* 4. PATIENTS MODULE                                               */}
        {/* ================================================================ */}
        {activeModule === 'patients' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-rise">
            <form
              onSubmit={handleAddPatient}
              className="lg:col-span-4 p-5 rounded-2xl bg-[#121214] border border-white/15 space-y-3 h-fit"
            >
              <h3 className="text-sm font-bold text-[#FFFFFF] flex items-center gap-2">
                <UserPlus className="w-4 h-4" /> Admit / Register Hospital Patient
              </h3>
              <input
                type="text"
                required
                value={patientForm.fullName}
                onChange={(e) => setPatientForm({ ...patientForm, fullName: e.target.value })}
                placeholder="Patient Full Name"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  value={patientForm.age}
                  onChange={(e) => setPatientForm({ ...patientForm, age: e.target.value })}
                  placeholder="Age"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                />
                <select
                  value={patientForm.gender}
                  onChange={(e) => setPatientForm({ ...patientForm, gender: e.target.value })}
                  className="w-full px-2 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                >
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
                <select
                  value={patientForm.admissionType}
                  onChange={(e) => setPatientForm({ ...patientForm, admissionType: e.target.value })}
                  className="w-full px-2 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                >
                  <option value="IPD">IPD</option>
                  <option value="OPD">OPD</option>
                  <option value="Emergency">Emergency</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={patientForm.wardBed}
                  onChange={(e) => setPatientForm({ ...patientForm, wardBed: e.target.value })}
                  placeholder="Ward / Bed (e.g. ICU-04)"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                />
                <input
                  type="text"
                  value={patientForm.phone}
                  onChange={(e) => setPatientForm({ ...patientForm, phone: e.target.value })}
                  placeholder="+91 98..."
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF] font-mono"
                />
              </div>
              <input
                type="text"
                required
                value={patientForm.diagnosis}
                onChange={(e) => setPatientForm({ ...patientForm, diagnosis: e.target.value })}
                placeholder="Primary Diagnosis / Reason"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={patientForm.attendingDoctor}
                  onChange={(e) => setPatientForm({ ...patientForm, attendingDoctor: e.target.value })}
                  placeholder="Attending Doctor"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                />
                <input
                  type="text"
                  value={patientForm.assignedNurse}
                  onChange={(e) => setPatientForm({ ...patientForm, assignedNurse: e.target.value })}
                  placeholder="Assigned Nurse"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Plus className="w-4 h-4" /> Admit Patient
              </button>
            </form>

            <div className="lg:col-span-8 space-y-3">
              {filteredPatients.map((pat) => (
                <div
                  key={pat.id}
                  className="p-4 rounded-2xl bg-[#121214] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs text-zinc-400">{pat.id}</span>
                      <span className="font-bold text-sm text-[#FFFFFF]">
                        {pat.fullName} ({pat.age}y, {pat.gender})
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-semibold">
                        {pat.admissionType}
                      </span>
                      <StatusPill status={pat.status} />
                    </div>
                    <p className="text-xs text-zinc-300">
                      Diagnosis: <strong className="text-[#FFFFFF]">{pat.diagnosis}</strong> • Ward: <span className="font-mono">{pat.wardBed}</span>
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      Doctor: {pat.attendingDoctor} • Nurse: {pat.assignedNurse} • {pat.phone}
                    </p>
                  </div>
                  <select
                    value={pat.status}
                    onChange={(e) => updateHospitalPatientStatus(pat.id, e.target.value)}
                    className="px-3 py-1.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF] cursor-pointer"
                  >
                    <option value="Admitted">Admitted</option>
                    <option value="Under Observation">Under Observation</option>
                    <option value="Discharged">Discharged</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* 5. AMBULANCE MODULE                                              */}
        {/* ================================================================ */}
        {activeModule === 'ambulance' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-rise">
            <div className="lg:col-span-4 space-y-4">
              <form
                onSubmit={handleDispatchAmbulance}
                className="p-5 rounded-2xl bg-[#121214] border border-white/20 space-y-3"
              >
                <h3 className="text-sm font-bold text-[#FFFFFF] flex items-center gap-2">
                  <Ambulance className="w-4 h-4" /> Instant Ambulance Dispatch
                </h3>
                <select
                  value={dispatchForm.ambulanceId}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, ambulanceId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                >
                  {hospitalOperations.ambulances.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.vehicleNumber} — {a.type} ({a.status})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={dispatchForm.assignedCase}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, assignedCase: e.target.value })}
                  placeholder="Emergency Case / Patient Ref"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                />
                <input
                  type="text"
                  value={dispatchForm.zone}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, zone: e.target.value })}
                  placeholder="Pickup Address / Locality in India"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold cursor-pointer transition"
                >
                  Dispatch Ambulance Now
                </button>
              </form>

              <form
                onSubmit={handleAddAmbulance}
                className="p-5 rounded-2xl bg-[#121214] border border-white/15 space-y-3"
              >
                <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
                  Add Vehicle to Fleet
                </h3>
                <input
                  type="text"
                  required
                  value={ambulanceForm.vehicleNumber}
                  onChange={(e) => setAmbulanceForm({ ...ambulanceForm, vehicleNumber: e.target.value })}
                  placeholder="Reg No (e.g. MH-01-AMB-1089)"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF] font-mono"
                />
                <select
                  value={ambulanceForm.type}
                  onChange={(e) => setAmbulanceForm({ ...ambulanceForm, type: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                >
                  <option>ALS Cardiac ICU</option>
                  <option>ALS Trauma Support</option>
                  <option>BLS Rapid Response</option>
                  <option>Neonatal & Pediatric ICU</option>
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={ambulanceForm.driverName}
                    onChange={(e) => setAmbulanceForm({ ...ambulanceForm, driverName: e.target.value })}
                    placeholder="Driver Name"
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                  />
                  <input
                    type="text"
                    value={ambulanceForm.paramedicName}
                    onChange={(e) => setAmbulanceForm({ ...ambulanceForm, paramedicName: e.target.value })}
                    placeholder="Paramedic / EMT"
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#FFFFFF] text-xs font-semibold border border-white/15 cursor-pointer transition"
                >
                  + Add Ambulance
                </button>
              </form>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-3 h-fit">
              {filteredAmbulances.map((amb) => (
                <div
                  key={amb.id}
                  className="p-4 rounded-2xl bg-[#121214] border border-white/10 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-sm text-[#FFFFFF]">{amb.vehicleNumber}</span>
                    <StatusPill status={amb.status} />
                  </div>
                  <p className="text-xs font-semibold text-zinc-200">{amb.type}</p>
                  <div className="text-[11px] text-zinc-400 space-y-0.5">
                    <p>Driver: {amb.driverName} • {amb.paramedicName}</p>
                    <p>Zone: {amb.zone || 'Hospital Standby'} • {amb.phone}</p>
                    <p className="text-zinc-300">Assignment: {amb.assignedCase}</p>
                  </div>
                  <select
                    value={amb.status}
                    onChange={(e) => updateAmbulanceStatus(amb.id, e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF] cursor-pointer"
                  >
                    <option value="Available">Available</option>
                    <option value="Dispatched">Dispatched</option>
                    <option value="En Route">En Route</option>
                    <option value="Maintenance">Maintenance</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* 6. NURSE STAFF MODULE                                            */}
        {/* ================================================================ */}
        {activeModule === 'nurse_staff' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-rise">
            <form
              onSubmit={handleAddNurse}
              className="lg:col-span-4 p-5 rounded-2xl bg-[#121214] border border-white/15 space-y-3 h-fit"
            >
              <h3 className="text-sm font-bold text-[#FFFFFF] flex items-center gap-2">
                <HeartPulse className="w-4 h-4" /> Register Nursing Staff
              </h3>
              <input
                type="text"
                required
                value={nurseForm.fullName}
                onChange={(e) => setNurseForm({ ...nurseForm, fullName: e.target.value })}
                placeholder="Nurse Name (e.g. Sr. Kavya Iyer)"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
              />
              <input
                type="text"
                required
                value={nurseForm.incRegistration}
                onChange={(e) => setNurseForm({ ...nurseForm, incRegistration: e.target.value })}
                placeholder="INC Registration No (e.g. INC-KA-77120)"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF] font-mono"
              />
              <input
                type="text"
                value={nurseForm.ward}
                onChange={(e) => setNurseForm({ ...nurseForm, ward: e.target.value })}
                placeholder="Assigned Ward / ICU"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={nurseForm.shift}
                  onChange={(e) => setNurseForm({ ...nurseForm, shift: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                >
                  <option>Morning (07:00 - 15:00)</option>
                  <option>Evening (15:00 - 23:00)</option>
                  <option>Night (23:00 - 07:00)</option>
                </select>
                <input
                  type="text"
                  value={nurseForm.phone}
                  onChange={(e) => setNurseForm({ ...nurseForm, phone: e.target.value })}
                  placeholder="+91 98..."
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF] font-mono"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Plus className="w-4 h-4" /> Add Nurse to Roster
              </button>
            </form>

            <div className="lg:col-span-8 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-300">
                  INC-Registered Nursing Roster
                </span>
                <div className="flex gap-1.5">
                  {['all', 'morning', 'evening', 'night'].map((sh) => (
                    <button
                      key={sh}
                      onClick={() => setNurseShiftFilter(sh)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize cursor-pointer ${
                        nurseShiftFilter === sh
                          ? 'bg-[#FFFFFF] text-[#0B0B0C]'
                          : 'bg-[#121214] text-zinc-400 border border-white/10'
                      }`}
                    >
                      {sh}
                    </button>
                  ))}
                </div>
              </div>

              {filteredNurses.map((nurse) => (
                <div
                  key={nurse.id}
                  className="p-4 rounded-2xl bg-[#121214] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-[#FFFFFF]">{nurse.fullName}</span>
                      <StatusPill status={nurse.status} />
                    </div>
                    <p className="text-xs text-zinc-300">
                      Ward: <strong className="text-[#FFFFFF]">{nurse.ward}</strong>
                    </p>
                    <p className="text-[11px] text-zinc-400 font-mono">
                      {nurse.incRegistration} • {nurse.shift} • {nurse.phone}
                    </p>
                  </div>
                  <select
                    value={nurse.status}
                    onChange={(e) => updateNurseStatus(nurse.id, e.target.value)}
                    className="px-3 py-1.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF] cursor-pointer"
                  >
                    <option value="On Duty">On Duty</option>
                    <option value="Break">Break</option>
                    <option value="Off Duty">Off Duty</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* 7. MEDICINE STAFF & PHARMACY STOCK MODULE                        */}
        {/* ================================================================ */}
        {activeModule === 'medicine_staff' && (
          <div className="space-y-6 animate-fade-rise">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleAddMedicineStaff}
                className="lg:col-span-4 p-5 rounded-2xl bg-[#121214] border border-white/15 space-y-3 h-fit"
              >
                <h3 className="text-sm font-bold text-[#FFFFFF] flex items-center gap-2">
                  <Stethoscope className="w-4 h-4" /> Add Medicine / Pharmacy Staff
                </h3>
                <input
                  type="text"
                  required
                  value={medicineStaffForm.fullName}
                  onChange={(e) => setMedicineStaffForm({ ...medicineStaffForm, fullName: e.target.value })}
                  placeholder="Pharmacist / Officer Name"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={medicineStaffForm.role}
                    onChange={(e) => setMedicineStaffForm({ ...medicineStaffForm, role: e.target.value })}
                    placeholder="Role"
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                  />
                  <input
                    type="text"
                    required
                    value={medicineStaffForm.pciLicense}
                    onChange={(e) => setMedicineStaffForm({ ...medicineStaffForm, pciLicense: e.target.value })}
                    placeholder="PCI License ID"
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF] font-mono"
                  />
                </div>
                <input
                  type="text"
                  value={medicineStaffForm.department}
                  onChange={(e) => setMedicineStaffForm({ ...medicineStaffForm, department: e.target.value })}
                  placeholder="Pharmacy Unit"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={medicineStaffForm.shift}
                    onChange={(e) => setMedicineStaffForm({ ...medicineStaffForm, shift: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                  >
                    <option>Morning (08:00 - 16:00)</option>
                    <option>Evening (16:00 - 00:00)</option>
                    <option>Night (00:00 - 08:00)</option>
                  </select>
                  <input
                    type="text"
                    value={medicineStaffForm.phone}
                    onChange={(e) => setMedicineStaffForm({ ...medicineStaffForm, phone: e.target.value })}
                    placeholder="+91 98..."
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF] font-mono"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <Plus className="w-4 h-4" /> Register Medicine Staff
                </button>
              </form>

              <div className="lg:col-span-8 space-y-3">
                <h3 className="text-xs font-semibold text-zinc-300">
                  PCI-Licensed Pharmacy & Medicine Staff
                </h3>
                {filteredMedStaff.map((med) => (
                  <div
                    key={med.id}
                    className="p-4 rounded-2xl bg-[#121214] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-[#FFFFFF]">{med.fullName}</span>
                        <StatusPill status={med.status} />
                      </div>
                      <p className="text-xs text-zinc-300">
                        {med.role} • <span className="text-zinc-400">{med.department}</span>
                      </p>
                      <p className="text-[11px] text-zinc-400 font-mono">
                        {med.pciLicense} • {med.shift} • {med.phone}
                      </p>
                    </div>
                    <select
                      value={med.status}
                      onChange={(e) => updateMedicineStaffStatus(med.id, e.target.value)}
                      className="px-3 py-1.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF] cursor-pointer"
                    >
                      <option value="On Duty">On Duty</option>
                      <option value="On Call">On Call</option>
                      <option value="Off Duty">Off Duty</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Hospital Dispensary & Critical Medicine Stock */}
            <div className="p-5 rounded-2xl bg-[#121214] border border-white/15 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-[#FFFFFF] flex items-center gap-2">
                  <Activity className="w-4 h-4" /> Critical Care & Dispensary Medicine Inventory
                </h3>
                <form onSubmit={handleAddStock} className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    required
                    value={stockForm.name}
                    onChange={(e) => setStockForm({ ...stockForm, name: e.target.value })}
                    placeholder="Medicine Name"
                    className="px-3 py-1.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                  />
                  <input
                    type="text"
                    value={stockForm.batch}
                    onChange={(e) => setStockForm({ ...stockForm, batch: e.target.value })}
                    placeholder="Batch #"
                    className="w-24 px-3 py-1.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF] font-mono"
                  />
                  <input
                    type="number"
                    min="1"
                    value={stockForm.quantity}
                    onChange={(e) => setStockForm({ ...stockForm, quantity: e.target.value })}
                    className="w-20 px-3 py-1.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF]"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold cursor-pointer transition"
                  >
                    + Add Stock
                  </button>
                </form>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredStock.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-[#0B0B0C] border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-xs text-[#FFFFFF]">{item.name}</span>
                        <StatusPill status={item.status} />
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        {item.category} • Batch <span className="font-mono">{item.batch || 'IN-GEN'}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => adjustMedicineStock(item.id, -1)}
                        className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
                        title="Dispense 1 unit"
                      >
                        -1
                      </button>
                      <span className="font-mono text-xs font-bold text-[#FFFFFF] min-w-[54px] text-center">
                        {item.quantity} {item.unit}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustMedicineStock(item.id, 10)}
                        className="px-2 py-1 rounded-lg bg-[#FFFFFF] text-[#0B0B0C] hover:bg-zinc-200 text-xs font-bold cursor-pointer"
                        title="Restock 10 units"
                      >
                        +10
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default HospitalDashboard;
