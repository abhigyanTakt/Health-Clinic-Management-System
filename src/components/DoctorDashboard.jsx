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
} from 'lucide-react';
import { useClinicStore } from '../store/useClinicStore';
import { AIDiagnosticsHub } from './AIDiagnosticsHub';

export function DoctorDashboard({ user, onLogout }) {
  const {
    appointments,
    patients,
    medicalRecords,
    updateAppointmentStatus,
    addMedicalRecord,
  } = useClinicStore();

  const [activeDoctorTab, setActiveDoctorTab] = useState('appointments'); // 'appointments' | 'patients' | 'records' | 'ai-hub' | 'profile'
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
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Doctor Navigation Bar */}
      <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-xl border-b border-white/10 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif-display text-xl font-bold tracking-tight text-white">
                  {user?.fullName?.startsWith('Dr.') ? user.fullName : `Dr. ${user.fullName}`}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/10 text-sky-400 border border-sky-500/20 uppercase tracking-wider">
                  Doctor Portal
                </span>
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-3 mt-0.5">
                <span className="flex items-center gap-1 text-slate-300">
                  <Award className="w-3 h-3 text-sky-400" />
                  {doctorSpecialization}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 text-slate-400">
                  <Building className="w-3 h-3" />
                  {doctorClinic}
                </span>
                <span>•</span>
                <span>{doctorExp} Yrs Exp</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Quick AI Diagnostics Hub Trigger */}
            <button
              onClick={() => setActiveDoctorTab('ai-hub')}
              className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                activeDoctorTab === 'ai-hub'
                  ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/25'
                  : 'bg-sky-950/40 text-sky-300 border border-sky-500/30 hover:bg-sky-900/40'
              }`}
            >
              <Cpu className="w-3.5 h-3.5 text-sky-400" />
              <span>AI Diagnostic Engine</span>
            </button>

            {/* Logout Button (Requested feature) */}
            <button
              onClick={onLogout}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full liquid-glass text-rose-300 hover:text-rose-200 text-xs font-semibold transition cursor-pointer"
              title="Sign out and return to landing page"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* KPI Metrics Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl liquid-card border border-white/5 space-y-1">
            <span className="text-xs text-slate-400 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-sky-400" />
              Scheduled Visits
            </span>
            <div className="text-2xl font-bold text-white font-mono">
              {appointments.filter((a) => a.status === 'confirmed').length}
            </div>
            <p className="text-[11px] text-emerald-400 font-medium">Ready for consultation</p>
          </div>

          <div className="p-5 rounded-2xl liquid-card border border-white/5 space-y-1">
            <span className="text-xs text-slate-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-teal-400" />
              Under Care
            </span>
            <div className="text-2xl font-bold text-white font-mono">{patients.length}</div>
            <p className="text-[11px] text-slate-400">Total registered patients</p>
          </div>

          <div className="p-5 rounded-2xl liquid-card border border-white/5 space-y-1">
            <span className="text-xs text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              Pending Review
            </span>
            <div className="text-2xl font-bold text-white font-mono">
              {appointments.filter((a) => a.status === 'pending').length}
            </div>
            <p className="text-[11px] text-amber-400 font-medium">Awaiting doctor confirmation</p>
          </div>

          <div className="p-5 rounded-2xl liquid-card border border-white/5 space-y-1">
            <span className="text-xs text-slate-400 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-indigo-400" />
              Clinical Notes
            </span>
            <div className="text-2xl font-bold text-white font-mono">{medicalRecords.length}</div>
            <p className="text-[11px] text-sky-400 font-medium">Logged health encounters</p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 border-b border-white/10 pb-3 overflow-x-auto text-xs font-semibold">
          <button
            onClick={() => setActiveDoctorTab('appointments')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeDoctorTab === 'appointments'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Appointments ({appointments.length})</span>
          </button>

          <button
            onClick={() => setActiveDoctorTab('patients')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeDoctorTab === 'patients'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Patient Roster</span>
          </button>

          <button
            onClick={() => setActiveDoctorTab('records')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeDoctorTab === 'records'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Add Clinical Note / Prescription</span>
          </button>

          <button
            onClick={() => setActiveDoctorTab('ai-hub')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeDoctorTab === 'ai-hub'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Cpu className="w-4 h-4 text-sky-400" />
            <span>AI Diagnostic Engine (FastAPI)</span>
          </button>
        </div>

        {/* TAB 1: APPOINTMENTS LIST */}
        {activeDoctorTab === 'appointments' && (
          <div className="space-y-4">
            {/* Search and Filters */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search patient name or symptom..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-900/60 border border-white/10 text-xs text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <span className="text-xs text-slate-400">Status:</span>
                {['all', 'confirmed', 'pending', 'completed', 'cancelled'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setFilterStatus(st)}
                    className={`px-3 py-1 rounded-lg text-xs capitalize transition ${
                      filterStatus === st
                        ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40 font-medium'
                        : 'bg-slate-900/40 text-slate-400 hover:text-slate-200'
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
                        <h3 className="font-semibold text-white text-sm">{apt.patientName}</h3>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            apt.status === 'confirmed'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                              : apt.status === 'completed'
                              ? 'bg-sky-500/10 text-sky-400 border border-sky-500/30'
                              : apt.status === 'cancelled'
                              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                          }`}
                        >
                          {apt.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Reason: <span className="text-slate-200">{apt.reason}</span>
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-xs font-mono text-sky-300 block">{apt.appointmentDate}</span>
                      <span className="text-[11px] text-slate-400 font-mono">{apt.appointmentTime}</span>
                    </div>
                  </div>

                  {/* Actions for Doctor */}
                  <div className="pt-3 border-t border-white/5 flex items-center justify-between">
                    <button
                      onClick={() => {
                        setSelectedPatientId(apt.patientId);
                        setActiveDoctorTab('records');
                      }}
                      className="text-xs text-sky-400 hover:text-sky-300 font-medium flex items-center gap-1"
                    >
                      <Pill className="w-3.5 h-3.5" />
                      <span>Prescribe / Write Note</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      {apt.status !== 'confirmed' && (
                        <button
                          onClick={() => updateAppointmentStatus(apt.id, 'confirmed')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/80 border border-emerald-500/30 text-emerald-300 text-[11px] transition"
                        >
                          Confirm
                        </button>
                      )}
                      {apt.status !== 'completed' && (
                        <button
                          onClick={() => updateAppointmentStatus(apt.id, 'completed')}
                          className="px-2.5 py-1 rounded-lg bg-sky-950/60 hover:bg-sky-900/80 border border-sky-500/30 text-sky-300 text-[11px] transition"
                        >
                          Complete
                        </button>
                      )}
                      {apt.status !== 'cancelled' && (
                        <button
                          onClick={() => updateAppointmentStatus(apt.id, 'cancelled')}
                          className="px-2.5 py-1 rounded-lg bg-rose-950/60 hover:bg-rose-900/80 border border-rose-500/30 text-rose-300 text-[11px] transition"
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {patients.map((pat) => (
              <div key={pat.id} className="p-5 rounded-2xl liquid-card border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center font-bold text-sky-400">
                    {pat.fullName?.[0] || 'P'}
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 bg-slate-900/80 px-2 py-0.5 rounded-full">
                    {pat.bloodGroup || 'Blood: O+'}
                  </span>
                </div>

                <div>
                  <h4 className="font-semibold text-white text-sm">{pat.fullName}</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {pat.age} yrs • {pat.gender} • {pat.phone}
                  </p>
                </div>

                <div className="text-xs text-slate-300 bg-slate-900/40 p-2.5 rounded-xl border border-white/5">
                  <span className="font-medium text-slate-400 block text-[10px] uppercase">Medical History:</span>
                  <p className="text-slate-300 mt-0.5 line-clamp-2">{pat.medicalHistory || 'None on record.'}</p>
                </div>

                <button
                  onClick={() => {
                    setSelectedPatientId(pat.id);
                    setActiveDoctorTab('records');
                  }}
                  className="w-full py-2 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 text-sky-300 text-xs font-semibold transition flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Clinical Encounter</span>
                </button>
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: ADD CLINICAL NOTE */}
        {activeDoctorTab === 'records' && (
          <div className="max-w-2xl mx-auto liquid-card rounded-3xl border border-white/10 p-6 sm:p-8 space-y-6">
            <div>
              <h3 className="text-lg font-serif-display font-bold text-white">
                Record Clinical Note & Prescription
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Save diagnostic observation, patient vitals, and prescribed pharmaceutical regimen.
              </p>
            </div>

            {noteSavedFeedback && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Clinical note and prescription successfully recorded to patient history!</span>
              </div>
            )}

            <form onSubmit={handleSaveClinicalNote} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Select Patient
                </label>
                <select
                  required
                  value={selectedPatientId}
                  onChange={(e) => setSelectedPatientId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-white/10 text-white text-xs focus:outline-none focus:border-sky-500"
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
              <div className="p-4 rounded-2xl bg-slate-900/40 border border-white/5 space-y-3">
                <span className="text-[11px] font-bold text-sky-400 uppercase tracking-wider block">
                  Encounter Vitals
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">Blood Pressure</label>
                    <input
                      type="text"
                      value={bp}
                      onChange={(e) => setBp(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">Heart Rate</label>
                    <input
                      type="text"
                      value={heartRate}
                      onChange={(e) => setHeartRate(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">Oxygen (SpO2)</label>
                    <input
                      type="text"
                      value={spo2}
                      onChange={(e) => setSpo2(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">Body Temp</label>
                    <input
                      type="text"
                      value={temperature}
                      onChange={(e) => setTemperature(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-xs text-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Primary Clinical Diagnosis
                </label>
                <input
                  type="text"
                  required
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  placeholder="e.g. Acute Bronchitis with Mild Dyspnea"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-white/10 text-white text-xs focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Clinical Examination & Observation Notes
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Detailed notes regarding physical examination, auscultation, or laboratory recommendations..."
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-white text-xs focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Prescription / Medications
                </label>
                <input
                  type="text"
                  value={prescribedMedicines}
                  onChange={(e) => setPrescribedMedicines(e.target.value)}
                  placeholder="e.g. Amoxicillin 500mg (BID for 7 days), Albuterol Inhaler"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-white/10 text-white text-xs focus:outline-none focus:border-sky-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-full liquid-glass text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-sky-400" />
                <span>Save Clinical Encounter to Record</span>
              </button>
            </form>
          </div>
        )}

        {/* TAB 4: FASTAPI MACHINE LEARNING ENGINE */}
        {activeDoctorTab === 'ai-hub' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-sky-950/30 border border-sky-500/20 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Cpu className="w-5 h-5 text-sky-400" />
                <div>
                  <h4 className="text-sm font-semibold text-white">FastAPI ML Clinical Assistant</h4>
                  <p className="text-xs text-slate-400">
                    Running live on <span className="font-mono text-sky-300">http://localhost:8000</span> (Triage NLP, No-Show Predictor, Imaging Diagnostics).
                  </p>
                </div>
              </div>
            </div>

            <AIDiagnosticsHub />
          </div>
        )}
      </main>
    </div>
  );
}
