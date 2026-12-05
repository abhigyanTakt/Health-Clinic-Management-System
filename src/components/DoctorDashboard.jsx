import { useState } from 'react';
import {
  Stethoscope,
  Calendar,
  Users,
  FileText,
  LogOut,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  Building,
  Award,
  Pill,
  Cpu,
  ArrowLeft,
  MapPin,
  CreditCard,
} from 'lucide-react';
import { useClinicStore } from '../store/useClinicStore';
import { AIDiagnosticsHub } from './AIDiagnosticsHub';
import { HospitalLocatorMap } from './HospitalLocatorMap';
import { MedicalReportsVault } from './MedicalReportsVault';
import { BillingManager } from './BillingManager';
import { LanguageSwitcher } from './LanguageSwitcher';
import { useTranslation } from '../lib/useTranslation';

export function DoctorDashboard({ user, onLogout }) {
  const {
    appointments,
    patients,
    medicalRecords,
    updateAppointmentStatus,
    addMedicalRecord,
  } = useClinicStore();
  const { t } = useTranslation();

  const [activeDoctorTab, setActiveDoctorTab] = useState('appointments'); // 'appointments' | 'patients' | 'records' | 'ai-hub' | 'hospital-map'
  const [mapBodyPartFilter, setMapBodyPartFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  // New Clinical Note Form State
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [notes, setNotes] = useState('');
  const [bp, setBp] = useState('120/80 mmHg');
  const [heartRate, setHeartRate] = useState('74 bpm');
  const [spo2, setSpo2] = useState('99%');
  const [temperature, setTemperature] = useState('98.6 °F');
  const [prescribedMedicines, setPrescribedMedicines] = useState('');
  const [noteSavedFeedback, setNoteSavedFeedback] = useState(false);

  // Doctor metadata with fallback
  const doctorSpecialization =
    user?.doctorProfile?.specialization || 'Cardiology & Internal Medicine';
  const doctorClinic =
    user?.doctorProfile?.clinicName || 'PulseCare Central Health Campus';
  const doctorExp = user?.doctorProfile?.yearsExperience || 8;

  // Filter doctor-relevant appointments
  const filteredAppointments = appointments.filter((apt) => {
    const matchesStatus = filterStatus === 'all' || apt.status === filterStatus;
    const matchesSearch =
      apt.patientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      apt.reason?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const handleSaveClinicalNote = (e) => {
    e.preventDefault();
    if (!selectedPatientId || !diagnosis) return;

    addMedicalRecord({
      patientId: selectedPatientId,
      doctorId: user.id,
      doctorName: user.fullName || 'Attending Physician',
      diagnosis,
      notes,
      bp,
      heartRate,
      spo2,
      temperature,
      medicines: prescribedMedicines,
    });

    setNoteSavedFeedback(true);
    setTimeout(() => {
      setNoteSavedFeedback(false);
      setDiagnosis('');
      setNotes('');
      setPrescribedMedicines('');
    }, 2500);
  };

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-[#FFFFFF] flex flex-col font-backend">
      {/* Top Doctor Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#0B0B0C]/90 backdrop-blur-xl border-b border-white/10 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <div className="w-10 h-10 rounded-2xl bg-[#FFFFFF] text-[#0B0B0C] flex items-center justify-center">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif-display text-xl font-bold tracking-tight text-[#FFFFFF]">
                  {user?.fullName?.startsWith('Dr.') ? user.fullName : `Dr. ${user.fullName}`}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-[#FFFFFF] border border-white/20 uppercase tracking-wider">
                  {t.dashboards.doctorPortal}
                </span>
              </div>
              <p className="text-xs text-zinc-400 flex items-center gap-3 mt-0.5">
                <span className="flex items-center gap-1 text-zinc-200">
                  <Award className="w-3 h-3 text-[#FFFFFF]" />
                  {doctorSpecialization}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 text-zinc-400">
                  <Building className="w-3 h-3" />
                  {doctorClinic}
                </span>
                <span>•</span>
                <span>{doctorExp} {t.dashboards.yrsExp}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Quick AI Diagnostics Hub Trigger */}
            <button
              onClick={() => setActiveDoctorTab('ai-hub')}
              className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                activeDoctorTab === 'ai-hub'
                  ? 'bg-[#FFFFFF] text-[#0B0B0C] shadow-lg shadow-white/15'
                  : 'bg-[#141416] text-[#FFFFFF] border border-white/15 hover:bg-white/10'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>{t.dashboards.aiDiagnosticEngine}</span>
            </button>

            {/* Logout Button (Requested feature) */}
            <button
              onClick={onLogout}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full liquid-glass text-zinc-200 hover:text-[#FFFFFF] text-xs font-semibold transition cursor-pointer"
              title="Sign out and return to landing page"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.app.logOut}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* KPI Metrics Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl liquid-card border border-white/10 space-y-1">
            <span className="text-xs text-zinc-400 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#FFFFFF]" />
              Scheduled Visits
            </span>
            <div className="text-2xl font-bold text-[#FFFFFF] font-mono">
              {appointments.filter((a) => a.status === 'confirmed').length}
            </div>
            <p className="text-[11px] text-zinc-300 font-medium">Ready for consultation</p>
          </div>

          <div className="p-5 rounded-2xl liquid-card border border-white/10 space-y-1">
            <span className="text-xs text-zinc-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#FFFFFF]" />
              Under Care
            </span>
            <div className="text-2xl font-bold text-[#FFFFFF] font-mono">{patients.length}</div>
            <p className="text-[11px] text-zinc-400">Total registered patients</p>
          </div>

          <div className="p-5 rounded-2xl liquid-card border border-white/10 space-y-1">
            <span className="text-xs text-zinc-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#FFFFFF]" />
              Pending Review
            </span>
            <div className="text-2xl font-bold text-[#FFFFFF] font-mono">
              {appointments.filter((a) => a.status === 'pending').length}
            </div>
            <p className="text-[11px] text-zinc-300 font-medium">Awaiting doctor confirmation</p>
          </div>

          <div className="p-5 rounded-2xl liquid-card border border-white/10 space-y-1">
            <span className="text-xs text-zinc-400 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#FFFFFF]" />
              Clinical Notes
            </span>
            <div className="text-2xl font-bold text-[#FFFFFF] font-mono">{medicalRecords.length}</div>
            <p className="text-[11px] text-zinc-300 font-medium">Logged health encounters</p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 border-b border-white/10 pb-3 overflow-x-auto text-xs font-semibold">
          <button
            onClick={() => setActiveDoctorTab('appointments')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeDoctorTab === 'appointments'
                ? 'bg-[#FFFFFF] text-[#0B0B0C]'
                : 'text-zinc-400 hover:text-[#FFFFFF]'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Appointments ({appointments.length})</span>
          </button>

          <button
            onClick={() => setActiveDoctorTab('patients')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeDoctorTab === 'patients'
                ? 'bg-[#FFFFFF] text-[#0B0B0C]'
                : 'text-zinc-400 hover:text-[#FFFFFF]'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Patient Roster</span>
          </button>

          <button
            onClick={() => setActiveDoctorTab('records')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeDoctorTab === 'records'
                ? 'bg-[#FFFFFF] text-[#0B0B0C]'
                : 'text-zinc-400 hover:text-[#FFFFFF]'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Add Clinical Note / Prescription</span>
          </button>

          <button
            onClick={() => setActiveDoctorTab('ai-hub')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeDoctorTab === 'ai-hub'
                ? 'bg-[#FFFFFF] text-[#0B0B0C]'
                : 'text-zinc-400 hover:text-[#FFFFFF]'
            }`}
          >
            <Cpu className="w-4 h-4" />
            <span>AI Diagnostic Engine (FastAPI)</span>
          </button>

          <button
            onClick={() => setActiveDoctorTab('hospital-map')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeDoctorTab === 'hospital-map'
                ? 'bg-[#FFFFFF] text-[#0B0B0C]'
                : 'text-zinc-400 hover:text-[#FFFFFF]'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Hospital &amp; Referral Map</span>
          </button>

          <button
            onClick={() => setActiveDoctorTab('billing')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeDoctorTab === 'billing'
                ? 'bg-[#FFFFFF] text-[#0B0B0C]'
                : 'text-zinc-400 hover:text-[#FFFFFF]'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Billing &amp; Invoices</span>
          </button>
        </div>

        {/* TAB 1: APPOINTMENTS LIST */}
        {activeDoctorTab === 'appointments' && (
          <div className="space-y-4">
            {/* Search and Filters */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search patient name or symptom..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#141416] border border-white/10 text-xs text-[#FFFFFF] placeholder:text-zinc-500 focus:outline-none focus:border-white/40"
                />
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <span className="text-xs text-zinc-400">Status:</span>
                {['all', 'confirmed', 'pending', 'completed', 'cancelled'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setFilterStatus(st)}
                    className={`px-3 py-1 rounded-lg text-xs capitalize transition ${
                      filterStatus === st
                        ? 'bg-[#FFFFFF] text-[#0B0B0C] font-semibold'
                        : 'bg-[#141416] text-zinc-400 hover:text-[#FFFFFF] border border-white/10'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Appointment Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredAppointments.map((apt) => (
                <div
                  key={apt.id}
                  className="p-5 rounded-2xl liquid-card border border-white/10 flex flex-col justify-between space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-[#FFFFFF] text-sm">{apt.patientName}</h3>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                            apt.status === 'confirmed'
                              ? 'bg-white/15 text-[#FFFFFF] border-white/30'
                              : apt.status === 'completed'
                              ? 'bg-white/10 text-zinc-200 border-white/20'
                              : apt.status === 'cancelled'
                              ? 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                              : 'bg-white/5 text-zinc-300 border-white/15'
                          }`}
                        >
                          {apt.status}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-1">
                        Reason: <span className="text-zinc-200">{apt.reason}</span>
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-xs font-mono text-[#FFFFFF] block">{apt.appointmentDate}</span>
                      <span className="text-[11px] text-zinc-400 font-mono">{apt.appointmentTime}</span>
                    </div>
                  </div>

                  {/* Actions for Doctor */}
                  <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                    <button
                      onClick={() => {
                        setSelectedPatientId(apt.patientId);
                        setActiveDoctorTab('records');
                      }}
                      className="text-xs text-[#FFFFFF] hover:text-zinc-300 font-medium flex items-center gap-1"
                    >
                      <Pill className="w-3.5 h-3.5" />
                      <span>Prescribe / Write Note</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      {apt.status !== 'confirmed' && (
                        <button
                          onClick={() => updateAppointmentStatus(apt.id, 'confirmed')}
                          className="px-2.5 py-1 rounded-lg bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] font-semibold text-[11px] transition"
                        >
                          Confirm
                        </button>
                      )}
                      {apt.status !== 'completed' && (
                        <button
                          onClick={() => updateAppointmentStatus(apt.id, 'completed')}
                          className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-[#FFFFFF] text-[11px] transition"
                        >
                          Complete
                        </button>
                      )}
                      {apt.status !== 'cancelled' && (
                        <button
                          onClick={() => updateAppointmentStatus(apt.id, 'cancelled')}
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-rose-500/20 border border-white/15 text-zinc-300 hover:text-rose-300 text-[11px] transition"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: PATIENTS ROSTER */}
        {activeDoctorTab === 'patients' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {patients.map((pat) => (
                <div key={pat.id} className="p-5 rounded-2xl liquid-card border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-full bg-[#FFFFFF] text-[#0B0B0C] flex items-center justify-center font-bold">
                      {pat.fullName?.[0] || 'P'}
                    </div>
                    <span className="text-[10px] font-mono text-zinc-300 bg-[#0B0B0C] border border-white/10 px-2 py-0.5 rounded-full">
                      {pat.bloodGroup || 'Blood: O+'}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-semibold text-[#FFFFFF] text-sm">{pat.fullName}</h4>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      {pat.age} yrs • {pat.gender} • {pat.phone}
                    </p>
                  </div>

                  <div className="text-xs text-zinc-300 bg-[#0B0B0C]/60 p-2.5 rounded-xl border border-white/10">
                    <span className="font-medium text-zinc-400 block text-[10px] uppercase">Medical History:</span>
                    <p className="text-zinc-300 mt-0.5 line-clamp-2">{pat.medicalHistory || 'None on record.'}</p>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedPatientId(pat.id);
                      setActiveDoctorTab('records');
                    }}
                    className="w-full py-2 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-semibold transition flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create Clinical Encounter</span>
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <h3 className="text-base font-serif-display font-bold text-[#FFFFFF]">
                Patient Uploaded Reports &amp; Scans
              </h3>
              <MedicalReportsVault
                patientsList={patients}
                onOpenHospitalMap={(bodyPart) => {
                  setMapBodyPartFilter(bodyPart || 'all');
                  setActiveDoctorTab('hospital-map');
                }}
              />
            </div>
          </div>
        )}

        {/* TAB 3: ADD CLINICAL NOTE */}
        {activeDoctorTab === 'records' && (
          <div className="max-w-2xl mx-auto liquid-card rounded-3xl border border-white/10 p-6 sm:p-8 space-y-6">
            <div>
              <h3 className="text-lg font-serif-display font-bold text-[#FFFFFF]">
                Record Clinical Note & Prescription
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Save diagnostic observation, patient vitals, and prescribed pharmaceutical regimen.
              </p>
            </div>

            {noteSavedFeedback && (
              <div className="p-3 rounded-xl bg-white/10 border border-white/25 text-[#FFFFFF] text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#FFFFFF]" />
                <span>Clinical note and prescription successfully recorded to patient history!</span>
              </div>
            )}

            <form onSubmit={handleSaveClinicalNote} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">
                  Select Patient
                </label>
                <select
                  required
                  value={selectedPatientId}
                  onChange={(e) => setSelectedPatientId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-[#FFFFFF] text-xs focus:outline-none focus:border-white/50"
                >
                  <option value="">-- Choose patient --</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} ({p.gender}, {p.age} yrs)
                    </option>
                  ))}
                </select>
              </div>

              {/* Vitals Grid */}
              <div className="p-4 rounded-2xl bg-[#0B0B0C]/60 border border-white/10 space-y-3">
                <span className="text-[11px] font-bold text-[#FFFFFF] uppercase tracking-wider block">
                  Encounter Vitals
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[10px] text-zinc-400 mb-0.5">Blood Pressure</label>
                    <input
                      type="text"
                      value={bp}
                      onChange={(e) => setBp(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-xs text-[#FFFFFF]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-zinc-400 mb-0.5">Heart Rate</label>
                    <input
                      type="text"
                      value={heartRate}
                      onChange={(e) => setHeartRate(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-xs text-[#FFFFFF]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-zinc-400 mb-0.5">Oxygen (SpO2)</label>
                    <input
                      type="text"
                      value={spo2}
                      onChange={(e) => setSpo2(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-xs text-[#FFFFFF]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-zinc-400 mb-0.5">Body Temp</label>
                    <input
                      type="text"
                      value={temperature}
                      onChange={(e) => setTemperature(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-xs text-[#FFFFFF]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">
                  Primary Clinical Diagnosis
                </label>
                <input
                  type="text"
                  required
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  placeholder="e.g. Acute Bronchitis with Mild Dyspnea"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-[#FFFFFF] text-xs placeholder:text-zinc-500 focus:outline-none focus:border-white/50"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">
                  Clinical Examination & Observation Notes
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Detailed notes regarding physical examination, auscultation, or laboratory recommendations..."
                  className="w-full px-3.5 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-[#FFFFFF] text-xs placeholder:text-zinc-500 focus:outline-none focus:border-white/50"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">
                  Prescription / Medications
                </label>
                <input
                  type="text"
                  value={prescribedMedicines}
                  onChange={(e) => setPrescribedMedicines(e.target.value)}
                  placeholder="e.g. Amoxicillin 500mg (BID for 7 days), Albuterol Inhaler"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-[#FFFFFF] text-xs placeholder:text-zinc-500 focus:outline-none focus:border-white/50"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-full bg-[#FFFFFF] hover:bg-zinc-200 text-xs font-semibold text-[#0B0B0C] flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Save Clinical Encounter to Record</span>
              </button>
            </form>
          </div>
        )}

        {/* TAB 4: FASTAPI MACHINE LEARNING ENGINE */}
        {activeDoctorTab === 'ai-hub' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#121214] border border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Cpu className="w-5 h-5 text-[#FFFFFF]" />
                <div>
                  <h4 className="text-sm font-semibold text-[#FFFFFF]">FastAPI ML Clinical Assistant</h4>
                  <p className="text-xs text-zinc-400">
                    Running live on <span className="font-mono text-[#FFFFFF]">http://localhost:8000</span> (Triage NLP, No-Show Predictor, Imaging Diagnostics).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveDoctorTab('appointments')}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold transition self-start sm:self-auto cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Doctor Dashboard</span>
              </button>
            </div>

            <AIDiagnosticsHub
              onBack={() => setActiveDoctorTab('appointments')}
              backLabel="Back to Doctor Dashboard"
            />
          </div>
        )}

        {/* TAB 5: SPECIALTY HOSPITAL & REFERRAL MAP */}
        {activeDoctorTab === 'hospital-map' && (
          <HospitalLocatorMap
            initialBodyPart={mapBodyPartFilter}
            onBack={() => setActiveDoctorTab('appointments')}
            backLabel="Back to Doctor Dashboard"
          />
        )}

        {/* TAB 6: DOCTOR BILLING & INVOICES */}
        {activeDoctorTab === 'billing' && (
          <BillingManager
            mode="doctor"
            onBack={() => setActiveDoctorTab('appointments')}
            backLabel="Back to Doctor Dashboard"
          />
        )}
      </main>
    </div>
  );
}
