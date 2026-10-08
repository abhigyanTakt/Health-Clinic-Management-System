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
} from 'lucide-react';
import { useClinicStore } from '../store/useClinicStore';
import { AIDiagnosticsHub } from './AIDiagnosticsHub';

export function PatientDashboard({ user, onLogout }) {
  const {
    doctors,
    appointments,
    medicalRecords,
    bookAppointment,
    cancelAppointment,
  } = useClinicStore();

  const [activeTab, setActiveTab] = useState('book'); // 'book' | 'appointments' | 'health-history' | 'ai-checker'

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
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Patient Navigation Bar */}
      <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-xl border-b border-white/10 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif-display text-xl font-bold tracking-tight text-white">
                  {user?.fullName || 'Valued Patient'}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-wider">
                  Patient Portal
                </span>
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-3 mt-0.5">
                <span>{patientAge} yrs</span>
                <span>•</span>
                <span>{patientGender}</span>
                <span>•</span>
                <span className="text-slate-300 truncate max-w-xs">{patientHistory}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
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

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* KPI Metrics Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl liquid-card border border-white/5 space-y-1">
            <span className="text-xs text-slate-400 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-sky-400" />
              Upcoming Visits
            </span>
            <div className="text-2xl font-bold text-white font-mono">
              {myAppointments.filter((a) => a.status === 'confirmed').length}
            </div>
            <p className="text-[11px] text-emerald-400 font-medium">Scheduled with doctor</p>
          </div>

          <div className="p-5 rounded-2xl liquid-card border border-white/5 space-y-1">
            <span className="text-xs text-slate-400 flex items-center gap-1.5">
              <Pill className="w-3.5 h-3.5 text-teal-400" />
              Prescriptions
            </span>
            <div className="text-2xl font-bold text-white font-mono">
              {myRecords.reduce((acc, r) => acc + (r.prescriptions?.length || 0), 0) || 2}
            </div>
            <p className="text-[11px] text-slate-400">Active medical regimens</p>
          </div>

          <div className="p-5 rounded-2xl liquid-card border border-white/5 space-y-1">
            <span className="text-xs text-slate-400 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-rose-400" />
              Recent Vitals
            </span>
            <div className="text-xl font-bold text-white font-mono">118/78 mmHg</div>
            <p className="text-[11px] text-emerald-400 font-medium">Normal Blood Pressure</p>
          </div>

          <div className="p-5 rounded-2xl liquid-card border border-white/5 space-y-1">
            <span className="text-xs text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
              Medical Records
            </span>
            <div className="text-2xl font-bold text-white font-mono">
              {myRecords.length || 1}
            </div>
            <p className="text-[11px] text-sky-400 font-medium">Encounters synchronized</p>
          </div>
        </div>

        {/* Tab Selector */}
        <div className="flex items-center gap-2 border-b border-white/10 pb-3 overflow-x-auto text-xs font-semibold">
          <button
            onClick={() => setActiveTab('book')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeTab === 'book'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>Book Appointment</span>
          </button>

          <button
            onClick={() => setActiveTab('appointments')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeTab === 'appointments'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>My Appointments ({myAppointments.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('health-history')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeTab === 'health-history'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Health History & Vitals</span>
          </button>

          <button
            onClick={() => setActiveTab('ai-checker')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeTab === 'ai-checker'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Cpu className="w-4 h-4 text-emerald-400" />
            <span>AI Symptom Triage (FastAPI)</span>
          </button>
        </div>

        {/* TAB 1: BOOK APPOINTMENT FORM */}
        {activeTab === 'book' && (
          <div className="max-w-2xl mx-auto liquid-card rounded-3xl border border-white/10 p-6 sm:p-8 space-y-6">
            <div>
              <h3 className="text-xl font-serif-display font-bold text-white">
                Book a Clinic Consultation
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Select your preferred specialist, select an available time window, and outline your health inquiry.
              </p>
            </div>

            {bookingSuccessFeedback && (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Appointment confirmed! Redirecting to your appointments list...</span>
              </div>
            )}

            <form onSubmit={handleBookingSubmit} className="space-y-4">
              {/* Doctor Selection */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Select Specialist / Doctor
                </label>
                <div className="space-y-2">
                  {doctors.map((doc) => (
                    <label
                      key={doc.id}
                      className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition ${
                        selectedDoctorId === doc.id
                          ? 'bg-sky-500/10 border-sky-500/50 text-white'
                          : 'bg-slate-900/40 border-white/5 text-slate-300 hover:bg-slate-900/70'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="doctor"
                          value={doc.id}
                          checked={selectedDoctorId === doc.id}
                          onChange={(e) => setSelectedDoctorId(e.target.value)}
                          className="text-sky-500 focus:ring-sky-400"
                        />
                        <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center font-bold text-sky-400 shrink-0">
                          {doc.fullName[0]}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-white">{doc.fullName}</p>
                          <p className="text-[11px] text-slate-400">
                            {doc.specialization} • Fee: ${doc.consultationFee}
                          </p>
                        </div>
                      </div>

                      <div className="text-right text-[11px] text-slate-400">
                        <span className="font-mono text-sky-300">★ {doc.rating}</span>
                        <span className="block text-[10px]">{doc.availableHours}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Date and Time Picker */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Appointment Date
                  </label>
                  <input
                    type="date"
                    required
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-white/10 text-white text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Time Slot
                  </label>
                  <select
                    value={appointmentTime}
                    onChange={(e) => setAppointmentTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-white/10 text-white text-xs focus:outline-none focus:border-emerald-500"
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
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Reason for Consultation / Symptoms
                </label>
                <textarea
                  rows={3}
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Describe your current symptoms, how long you have felt this way, or if this is a routine wellness checkup..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-white/10 text-white text-xs focus:outline-none focus:border-emerald-500 placeholder:text-slate-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-full liquid-glass text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Confirm & Schedule Visit</span>
              </button>
            </form>
          </div>
        )}

        {/* TAB 2: MY APPOINTMENTS */}
        {activeTab === 'appointments' && (
          <div className="space-y-4">
            {myAppointments.length === 0 ? (
              <div className="text-center py-16 liquid-card rounded-3xl border border-white/5 space-y-3">
                <Calendar className="w-8 h-8 text-slate-500 mx-auto" />
                <h4 className="text-sm font-semibold text-white">No Appointments Scheduled</h4>
                <p className="text-xs text-slate-400">
                  You do not have any active or past appointments booked yet.
                </p>
                <button
                  onClick={() => setActiveTab('book')}
                  className="px-4 py-2 rounded-full liquid-glass text-xs font-semibold text-emerald-300 inline-flex items-center gap-1.5"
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
                          <Stethoscope className="w-4 h-4 text-sky-400" />
                          <h4 className="font-semibold text-white text-sm">
                            {apt.doctorName || 'Doctor Consultation'}
                          </h4>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          Reason: <span className="text-slate-200">{apt.reason}</span>
                        </p>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          apt.status === 'confirmed'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            : apt.status === 'completed'
                            ? 'bg-sky-500/10 text-sky-400 border border-sky-500/30'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                        }`}
                      >
                        {apt.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-white/5 text-xs">
                      <div className="font-mono text-slate-300">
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
              <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-400" />
                <span>Recorded Baseline Vitals</span>
              </h4>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-2 border-b border-white/5">
                  <span className="text-slate-400">Blood Pressure:</span>
                  <span className="font-mono text-white font-semibold">120/80 mmHg</span>
                </div>
                <div className="flex justify-between py-2 border-b border-white/5">
                  <span className="text-slate-400">Resting Heart Rate:</span>
                  <span className="font-mono text-white font-semibold">72 bpm</span>
                </div>
                <div className="flex justify-between py-2 border-b border-white/5">
                  <span className="text-slate-400">Blood Oxygen (SpO2):</span>
                  <span className="font-mono text-white font-semibold">99%</span>
                </div>
                <div className="flex justify-between py-2 border-b border-white/5">
                  <span className="text-slate-400">Body Temperature:</span>
                  <span className="font-mono text-white font-semibold">98.6 °F</span>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-white/5 text-xs text-slate-300 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Known Allergies:</span>
                <p className="text-amber-300">Penicillin, Sulfa medications</p>
              </div>
            </div>

            {/* Prescriptions and Encounters */}
            <div className="lg:col-span-2 space-y-4">
              <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                <Pill className="w-4 h-4 text-teal-400" />
                <span>Prescription History & Clinical Notes</span>
              </h4>

              {myRecords.map((rec) => (
                <div key={rec.id} className="p-5 rounded-2xl liquid-card border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white text-sm">{rec.diagnosis}</span>
                    <span className="text-xs font-mono text-slate-400">{rec.date}</span>
                  </div>

                  <p className="text-xs text-slate-300">{rec.notes}</p>

                  {rec.prescriptions && rec.prescriptions.length > 0 && (
                    <div className="p-3 rounded-xl bg-slate-900/60 border border-white/5 space-y-1.5">
                      <span className="text-[10px] uppercase font-bold text-teal-400">Medications:</span>
                      {rec.prescriptions.map((med, idx) => (
                        <div key={idx} className="text-xs text-slate-200 flex items-center justify-between">
                          <span>• {med.name}</span>
                          <span className="text-slate-400 font-mono text-[11px]">{med.dosage} ({med.frequency})</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="text-[11px] text-slate-400">
                    Examined by: <span className="text-slate-300">{rec.doctorName || 'Attending Physician'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: FASTAPI AI CHECKER */}
        {activeTab === 'ai-checker' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-500/20 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Cpu className="w-5 h-5 text-emerald-400" />
                <div>
                  <h4 className="text-sm font-semibold text-white">Intelligent Clinical Assistant</h4>
                  <p className="text-xs text-slate-400">
                    Use our scikit-learn machine learning engine for real-time symptom triage and clinic routing.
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
