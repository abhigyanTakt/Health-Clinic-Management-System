import { useState } from 'react';
import {
  HeartPulse,
  Calendar,
  Plus,
  LogOut,
  Stethoscope,
  Activity,
  Pill,
  ShieldCheck,
  CheckCircle2,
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
import { formatINR } from '../lib/currency';
import { LanguageSwitcher } from './LanguageSwitcher';
import { useTranslation } from '../lib/useTranslation';

export function PatientDashboard({ user, onLogout }) {
  const {
    doctors,
    appointments,
    medicalRecords,
    invoices,
    bookAppointment,
    cancelAppointment,
  } = useClinicStore();
  const { t } = useTranslation();

  const [activeTab, setActiveTab] = useState('book'); // 'book' | 'appointments' | 'health-history' | 'ai-checker' | 'hospital-map' | 'billing'
  const [mapBodyPartFilter, setMapBodyPartFilter] = useState('all');

  const pendingInvoicesCount = invoices.filter(
    (inv) => inv.patientId === user.id && inv.status !== 'paid'
  ).length;

  // Booking Form State
  const [selectedDoctorId, setSelectedDoctorId] = useState(doctors[0]?.id || '');
  const [appointmentDate, setAppointmentDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  });
  const [appointmentTime, setAppointmentTime] = useState('10:00 AM');
  const [reason, setReason] = useState('');
  const [bookingSuccessFeedback, setBookingSuccessFeedback] = useState(false);

  // Patient Profile Information
  const patientAge = user?.patientProfile?.age || 32;
  const patientGender = user?.patientProfile?.gender || 'Male';
  const patientHistory =
    user?.patientProfile?.medicalHistory || 'Mild seasonal allergies; no chronic conditions.';

  // Filter patient-specific appointments
  const myAppointments = appointments.filter(
    (apt) =>
      apt.patientId === user.id ||
      apt.patientName?.toLowerCase() === user.fullName?.toLowerCase()
  );

  // Filter medical records for this patient
  const myRecords = medicalRecords.filter(
    (rec) =>
      rec.patientId === user.id ||
      rec.patientId === 'pat-1' // Fallback to demo record if fresh user
  );

  const handleBookingSubmit = (e) => {
    e.preventDefault();
    if (!selectedDoctorId || !reason) return;

    const doctor = doctors.find((d) => d.id === selectedDoctorId);

    bookAppointment({
      patientId: user.id,
      patientName: user.fullName || 'Patient',
      doctorId: selectedDoctorId,
      doctorName: doctor?.fullName || 'Physician',
      doctorSpecialization: doctor?.specialization || 'General',
      appointmentDate,
      appointmentTime,
      reason,
      status: 'confirmed',
    });

    setBookingSuccessFeedback(true);
    setReason('');
    setTimeout(() => {
      setBookingSuccessFeedback(false);
      setActiveTab('appointments');
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-[#FFFFFF] flex flex-col font-backend">
      {/* Top Patient Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#0B0B0C]/90 backdrop-blur-xl border-b border-white/10 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <div className="w-10 h-10 rounded-2xl bg-[#FFFFFF] text-[#0B0B0C] flex items-center justify-center">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif-display text-xl font-bold tracking-tight text-[#FFFFFF]">
                  {user?.fullName || 'Valued Patient'}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-[#FFFFFF] border border-white/20 uppercase tracking-wider">
                  {t.dashboards.patientPortal}
                </span>
              </div>
              <p className="text-xs text-zinc-400 flex items-center gap-3 mt-0.5">
                <span>{patientAge} {t.dashboards.yrs}</span>
                <span>•</span>
                <span>{patientGender}</span>
                <span>•</span>
                <span className="text-zinc-300 truncate max-w-xs">{patientHistory}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Quick AI Symptom Triage Trigger */}
            <button
              onClick={() => setActiveTab('ai-checker')}
              className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                activeTab === 'ai-checker'
                  ? 'bg-[#FFFFFF] text-[#0B0B0C] shadow-lg shadow-white/15'
                  : 'bg-[#141416] text-[#FFFFFF] border border-white/15 hover:bg-white/10'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>{t.dashboards.aiTools}</span>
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

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* KPI Metrics Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl liquid-card border border-white/10 space-y-1">
            <span className="text-xs text-zinc-400 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#FFFFFF]" />
              Upcoming Visits
            </span>
            <div className="text-2xl font-bold text-[#FFFFFF] font-mono">
              {myAppointments.filter((a) => a.status === 'confirmed').length}
            </div>
            <p className="text-[11px] text-zinc-300 font-medium">Scheduled with doctor</p>
          </div>

          <div className="p-5 rounded-2xl liquid-card border border-white/10 space-y-1">
            <span className="text-xs text-zinc-400 flex items-center gap-1.5">
              <Pill className="w-3.5 h-3.5 text-[#FFFFFF]" />
              Prescriptions
            </span>
            <div className="text-2xl font-bold text-[#FFFFFF] font-mono">
              {myRecords.reduce((acc, r) => acc + (r.prescriptions?.length || 0), 0) || 2}
            </div>
            <p className="text-[11px] text-zinc-400">Active medical regimens</p>
          </div>

          <div className="p-5 rounded-2xl liquid-card border border-white/10 space-y-1">
            <span className="text-xs text-zinc-400 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-[#FFFFFF]" />
              Recent Vitals
            </span>
            <div className="text-xl font-bold text-[#FFFFFF] font-mono">118/78 mmHg</div>
            <p className="text-[11px] text-zinc-300 font-medium">Normal Blood Pressure</p>
          </div>

          <div className="p-5 rounded-2xl liquid-card border border-white/10 space-y-1">
            <span className="text-xs text-zinc-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#FFFFFF]" />
              Medical Records
            </span>
            <div className="text-2xl font-bold text-[#FFFFFF] font-mono">
              {myRecords.length || 1}
            </div>
            <p className="text-[11px] text-zinc-300 font-medium">Encounters synchronized</p>
          </div>
        </div>

        {/* Tab Selector */}
        <div className="flex items-center gap-2 border-b border-white/10 pb-3 overflow-x-auto text-xs font-semibold">
          <button
            onClick={() => setActiveTab('book')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeTab === 'book'
                ? 'bg-[#FFFFFF] text-[#0B0B0C]'
                : 'text-zinc-400 hover:text-[#FFFFFF]'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>Book Appointment</span>
          </button>

          <button
            onClick={() => setActiveTab('appointments')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeTab === 'appointments'
                ? 'bg-[#FFFFFF] text-[#0B0B0C]'
                : 'text-zinc-400 hover:text-[#FFFFFF]'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>My Appointments ({myAppointments.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('health-history')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeTab === 'health-history'
                ? 'bg-[#FFFFFF] text-[#0B0B0C]'
                : 'text-zinc-400 hover:text-[#FFFFFF]'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Health History & Vitals</span>
          </button>

          <button
            onClick={() => setActiveTab('ai-checker')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeTab === 'ai-checker'
                ? 'bg-[#FFFFFF] text-[#0B0B0C]'
                : 'text-zinc-400 hover:text-[#FFFFFF]'
            }`}
          >
            <Cpu className="w-4 h-4" />
            <span>AI Symptom Triage (FastAPI)</span>
          </button>

          <button
            onClick={() => setActiveTab('hospital-map')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeTab === 'hospital-map'
                ? 'bg-[#FFFFFF] text-[#0B0B0C]'
                : 'text-zinc-400 hover:text-[#FFFFFF]'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Hospital & Clinic Map</span>
          </button>

          <button
            onClick={() => setActiveTab('billing')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeTab === 'billing'
                ? 'bg-[#FFFFFF] text-[#0B0B0C]'
                : 'text-zinc-400 hover:text-[#FFFFFF]'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>
              Billing &amp; Payments
              {pendingInvoicesCount > 0 ? ` (${pendingInvoicesCount} due)` : ''}
            </span>
          </button>
        </div>

        {/* TAB 1: BOOK APPOINTMENT FORM */}
        {activeTab === 'book' && (
          <div className="max-w-2xl mx-auto liquid-card rounded-3xl border border-white/10 p-6 sm:p-8 space-y-6">
            <div>
              <h3 className="text-xl font-serif-display font-bold text-[#FFFFFF]">
                Book a Clinic Consultation
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Select your preferred specialist, select an available time window, and outline your health inquiry.
              </p>
            </div>

            {bookingSuccessFeedback && (
              <div className="p-3.5 rounded-xl bg-white/10 border border-white/25 text-[#FFFFFF] text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Appointment confirmed! Redirecting to your appointments list...</span>
              </div>
            )}

            <form onSubmit={handleBookingSubmit} className="space-y-4">
              {/* Doctor Selection */}
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Select Specialist / Doctor
                </label>
                <div className="space-y-2">
                  {doctors.map((doc) => (
                    <label
                      key={doc.id}
                      className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition ${
                        selectedDoctorId === doc.id
                          ? 'bg-white/10 border-white/40 text-[#FFFFFF]'
                          : 'bg-[#0B0B0C]/60 border-white/10 text-zinc-300 hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="doctor"
                          value={doc.id}
                          checked={selectedDoctorId === doc.id}
                          onChange={(e) => setSelectedDoctorId(e.target.value)}
                          className="accent-white"
                        />
                        <div className="w-9 h-9 rounded-full bg-[#FFFFFF] text-[#0B0B0C] flex items-center justify-center font-bold shrink-0">
                          {doc.fullName[0]}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[#FFFFFF]">{doc.fullName}</p>
                          <p className="text-[11px] text-zinc-400">
                            {doc.specialization} • Fee: {formatINR(doc.consultationFee)}
                          </p>
                        </div>
                      </div>

                      <div className="text-right text-[11px] text-zinc-400">
                        <span className="font-mono text-[#FFFFFF]">★ {doc.rating}</span>
                        <span className="block text-[10px]">{doc.availableHours}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Date and Time Picker */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Appointment Date
                  </label>
                  <input
                    type="date"
                    required
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-[#FFFFFF] text-xs focus:outline-none focus:border-white/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Time Slot
                  </label>
                  <select
                    value={appointmentTime}
                    onChange={(e) => setAppointmentTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-[#FFFFFF] text-xs focus:outline-none focus:border-white/50"
                  >
                    <option value="09:00 AM">09:00 AM</option>
                    <option value="10:00 AM">10:00 AM</option>
                    <option value="11:30 AM">11:30 AM</option>
                    <option value="02:00 PM">02:00 PM</option>
                    <option value="03:30 PM">03:30 PM</option>
                    <option value="04:45 PM">04:45 PM</option>
                  </select>
                </div>
              </div>

              {/* Reason for Visit */}
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">
                  Reason for Consultation / Symptoms
                </label>
                <textarea
                  rows={3}
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Describe your current symptoms, how long you have felt this way, or if this is a routine wellness checkup..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-[#FFFFFF] text-xs focus:outline-none focus:border-white/50 placeholder:text-zinc-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-full bg-[#FFFFFF] hover:bg-zinc-200 text-xs font-semibold text-[#0B0B0C] flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirm & Schedule Visit</span>
              </button>
            </form>
          </div>
        )}

        {/* TAB 2: MY APPOINTMENTS */}
        {activeTab === 'appointments' && (
          <div className="space-y-4">
            {myAppointments.length === 0 ? (
              <div className="text-center py-16 liquid-card rounded-3xl border border-white/10 space-y-3">
                <Calendar className="w-8 h-8 text-zinc-500 mx-auto" />
                <h4 className="text-sm font-semibold text-[#FFFFFF]">No Appointments Scheduled</h4>
                <p className="text-xs text-zinc-400">
                  You do not have any active or past appointments booked yet.
                </p>
                <button
                  onClick={() => setActiveTab('book')}
                  className="px-4 py-2 rounded-full bg-[#FFFFFF] hover:bg-zinc-200 text-xs font-semibold text-[#0B0B0C] inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Book Your First Visit</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myAppointments.map((apt) => (
                  <div
                    key={apt.id}
                    className="p-5 rounded-2xl liquid-card border border-white/10 flex flex-col justify-between space-y-4"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <Stethoscope className="w-4 h-4 text-[#FFFFFF]" />
                          <h4 className="font-semibold text-[#FFFFFF] text-sm">
                            {apt.doctorName || 'Doctor Consultation'}
                          </h4>
                        </div>
                        <p className="text-xs text-zinc-400 mt-1">
                          Reason: <span className="text-zinc-200">{apt.reason}</span>
                        </p>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                          apt.status === 'confirmed'
                            ? 'bg-white/15 text-[#FFFFFF] border-white/30'
                            : apt.status === 'completed'
                            ? 'bg-white/10 text-zinc-200 border-white/20'
                            : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                        }`}
                      >
                        {apt.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-white/10 text-xs">
                      <div className="font-mono text-zinc-300">
                        {apt.appointmentDate} at {apt.appointmentTime}
                      </div>

                      {apt.status === 'confirmed' && (
                        <button
                          onClick={() => cancelAppointment(apt.id)}
                          className="text-rose-400 hover:text-rose-300 text-xs font-medium"
                        >
                          Cancel Visit
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: HEALTH HISTORY & VITALS */}
        {activeTab === 'health-history' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Vitals Summary Card */}
            <div className="p-6 rounded-3xl liquid-card border border-white/10 space-y-4">
              <h4 className="text-sm font-semibold text-[#FFFFFF] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#FFFFFF]" />
                <span>Recorded Baseline Vitals</span>
              </h4>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-2 border-b border-white/10">
                  <span className="text-zinc-400">Blood Pressure:</span>
                  <span className="font-mono text-[#FFFFFF] font-semibold">120/80 mmHg</span>
                </div>
                <div className="flex justify-between py-2 border-b border-white/10">
                  <span className="text-zinc-400">Resting Heart Rate:</span>
                  <span className="font-mono text-[#FFFFFF] font-semibold">72 bpm</span>
                </div>
                <div className="flex justify-between py-2 border-b border-white/10">
                  <span className="text-zinc-400">Blood Oxygen (SpO2):</span>
                  <span className="font-mono text-[#FFFFFF] font-semibold">99%</span>
                </div>
                <div className="flex justify-between py-2 border-b border-white/10">
                  <span className="text-zinc-400">Body Temperature:</span>
                  <span className="font-mono text-[#FFFFFF] font-semibold">98.6 °F</span>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#0B0B0C]/60 border border-white/10 text-xs text-zinc-300 space-y-1">
                <span className="text-[10px] font-bold text-zinc-400 uppercase">Known Allergies:</span>
                <p className="text-zinc-200">Penicillin, Sulfa medications</p>
              </div>
            </div>

            {/* Prescriptions and Encounters */}
            <div className="lg:col-span-2 space-y-4">
              <h4 className="text-sm font-semibold text-[#FFFFFF] flex items-center gap-2">
                <Pill className="w-4 h-4 text-[#FFFFFF]" />
                <span>Prescription History & Clinical Notes</span>
              </h4>

              {myRecords.map((rec) => (
                <div key={rec.id} className="p-5 rounded-2xl liquid-card border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#FFFFFF] text-sm">{rec.diagnosis}</span>
                    <span className="text-xs font-mono text-zinc-400">{rec.date}</span>
                  </div>

                  <p className="text-xs text-zinc-300">{rec.notes}</p>

                  {rec.prescriptions && rec.prescriptions.length > 0 && (
                    <div className="p-3 rounded-xl bg-[#0B0B0C]/70 border border-white/10 space-y-1.5">
                      <span className="text-[10px] uppercase font-bold text-[#FFFFFF]">Medications:</span>
                      {rec.prescriptions.map((med, idx) => (
                        <div key={idx} className="text-xs text-zinc-200 flex items-center justify-between">
                          <span>• {med.name}</span>
                          <span className="text-zinc-400 font-mono text-[11px]">{med.dosage} ({med.frequency})</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="text-[11px] text-zinc-400">
                    Examined by: <span className="text-zinc-200">{rec.doctorName || 'Attending Physician'}</span>
                  </div>
                </div>
              ))}

              <div className="pt-2 space-y-3">
                <h4 className="text-sm font-semibold text-[#FFFFFF] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#FFFFFF]" />
                  <span>Uploaded Lab Reports, Scans &amp; Documents</span>
                </h4>
                <MedicalReportsVault
                  patientId={user.id}
                  patientName={user.fullName || 'Patient'}
                  onOpenHospitalMap={(bodyPart) => {
                    setMapBodyPartFilter(bodyPart || 'all');
                    setActiveTab('hospital-map');
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: FASTAPI AI CHECKER */}
        {activeTab === 'ai-checker' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#121214] border border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Cpu className="w-5 h-5 text-[#FFFFFF]" />
                <div>
                  <h4 className="text-sm font-semibold text-[#FFFFFF]">Intelligent Clinical Assistant</h4>
                  <p className="text-xs text-zinc-400">
                    Use our scikit-learn machine learning engine for real-time symptom triage and clinic routing.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('book')}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold transition self-start sm:self-auto cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Patient Dashboard</span>
              </button>
            </div>

            <AIDiagnosticsHub
              onScheduleConsultation={() => setActiveTab('book')}
              onBack={() => setActiveTab('book')}
              backLabel="Back to Patient Dashboard"
            />
          </div>
        )}

        {/* TAB 5: HOSPITAL & CLINIC MAP LOCATOR */}
        {activeTab === 'hospital-map' && (
          <HospitalLocatorMap
            initialBodyPart={mapBodyPartFilter}
            onBack={() => setActiveTab('book')}
            backLabel="Back to Patient Dashboard"
          />
        )}

        {/* TAB 6: PATIENT BILLING & PAYMENTS */}
        {activeTab === 'billing' && (
          <BillingManager
            mode="patient"
            patientId={user.id}
            patientName={user.fullName || 'Patient'}
            onBack={() => setActiveTab('book')}
            backLabel="Back to Patient Dashboard"
          />
        )}
      </main>
    </div>
  );
}
