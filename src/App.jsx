import { useState } from 'react';
import {
  Activity,
  Calendar,
  UserCheck,
  Zap,
  Database,
  ArrowRight,
  Sparkles,
  RefreshCw,
  LogOut,
  Sliders,
} from 'lucide-react';
import { useClinicStore } from './store/useClinicStore';
import { Navbar } from './components/Navbar';
import { ThreeHeroCanvas } from './components/ThreeHeroCanvas';
import { StatsOverview } from './components/StatsOverview';
import { AppointmentsManager } from './components/AppointmentsManager';
import { PatientsDirectory } from './components/PatientsDirectory';
import { DoctorsDirectory } from './components/DoctorsDirectory';
import { MedicalRecordsView } from './components/MedicalRecordsView';
import { BillingManager } from './components/BillingManager';
import { AuthModal } from './components/AuthModal';
import { AIDiagnosticsHub } from './components/AIDiagnosticsHub';
import { CinematicLandingPage } from './components/CinematicLandingPage';
import { MultiProviderAuthModal } from './components/MultiProviderAuthModal';
import { DoctorDashboard } from './components/DoctorDashboard';
import { PatientDashboard } from './components/PatientDashboard';

const AUTH_STORAGE_KEY = 'pulsecare_auth_session_v1';

export function App() {
  const {
    activeTab,
    setActiveTab,
    activeRole,
    setActiveRole,
    currentUser,
    setCurrentUser,
    appointments,
    doctors,
    resetDemoData,
  } = useClinicStore();

  // Authentication State
  const [authSession, setAuthSession] = useState(() => {
    try {
      const saved = localStorage.getItem(AUTH_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [isMultiAuthOpen, setIsMultiAuthOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login'); // 'login' | 'signup'
  const [showFullAdminSuite, setShowFullAdminSuite] = useState(false);

  // Sub-modal states for full suite
  const [isOpenBooking, setIsOpenBooking] = useState(false);
  const [isOpenAddPatient, setIsOpenAddPatient] = useState(false);
  const [isOpenAddRecord, setIsOpenAddRecord] = useState(false);

  const handleOpenAuth = (mode = 'login') => {
    setAuthModalMode(mode);
    setIsMultiAuthOpen(true);
  };

  const handleAuthSuccess = (userData) => {
    setAuthSession(userData);
    setCurrentUser(userData);
    setActiveRole(userData.role || 'patient');
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(userData));
    } catch (err) {
      console.error('Failed to cache auth session', err);
    }
    setIsMultiAuthOpen(false);
  };

  const handleLogout = () => {
    setAuthSession(null);
    setShowFullAdminSuite(false);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch (err) {
      console.error('Failed to clear auth session', err);
    }
  };

  const handleQuickDemoLogin = (role) => {
    const demoUsers = {
      doctor: {
        id: 'doc-1',
        fullName: 'Dr. Sarah Lin, MD',
        email: 'sarah.lin@pulsecare.health',
        role: 'doctor',
        doctorProfile: {
          specialization: 'Cardiology & Preventive Medicine',
          clinicName: 'PulseCare Metro Health Center',
          yearsExperience: 8,
        },
      },
      patient: {
        id: 'pat-1',
        fullName: 'Alexander Wright',
        email: 'alex.wright@example.com',
        role: 'patient',
        patientProfile: {
          age: 38,
          gender: 'Male',
          medicalHistory: 'Mild essential hypertension; penicillin allergy.',
        },
      },
    };

    handleAuthSuccess(demoUsers[role] || demoUsers.patient);
  };

  const handleBookWithDoctor = () => {
    setIsOpenBooking(true);
    setActiveTab('appointments');
  };

  // 1. UN-AUTHENTICATED STATE: Render Cinematic Landing Page as first screen
  if (!authSession) {
    return (
      <>
        <CinematicLandingPage
          onOpenAuth={handleOpenAuth}
          onQuickDemoLogin={handleQuickDemoLogin}
        />
        <MultiProviderAuthModal
          isOpen={isMultiAuthOpen}
          initialMode={authModalMode}
          onClose={() => setIsMultiAuthOpen(false)}
          onAuthSuccess={handleAuthSuccess}
        />
      </>
    );
  }

  // 2. AUTHENTICATED STATE: DOCTOR ROLE DASHBOARD
  if (authSession.role === 'doctor' && !showFullAdminSuite) {
    return (
      <>
        <DoctorDashboard
          user={authSession}
          onLogout={handleLogout}
        />
        {/* Switcher bar to explore the entire clinic management suite */}
        <div className="fixed bottom-4 right-4 z-40">
          <button
            onClick={() => setShowFullAdminSuite(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-full liquid-glass bg-slate-900/90 text-xs font-semibold text-sky-300 hover:text-white shadow-xl cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5 text-sky-400" />
            <span>Open All Clinic Tools</span>
          </button>
        </div>
      </>
    );
  }

  // 3. AUTHENTICATED STATE: PATIENT ROLE DASHBOARD
  if (authSession.role === 'patient' && !showFullAdminSuite) {
    return (
      <>
        <PatientDashboard
          user={authSession}
          onLogout={handleLogout}
        />
        {/* Switcher bar to explore the entire clinic management suite */}
        <div className="fixed bottom-4 right-4 z-40">
          <button
            onClick={() => setShowFullAdminSuite(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-full liquid-glass bg-slate-900/90 text-xs font-semibold text-emerald-300 hover:text-white shadow-xl cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5 text-emerald-400" />
            <span>Open All Clinic Tools</span>
          </button>
        </div>
      </>
    );
  }

  // 4. FULL CLINIC OPERATIONS SUITE (For admin or deep exploration)
  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 font-sans">
      {/* Top Glass Navigation Bar */}
      <Navbar />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Active Role & Welcome Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-gradient-to-r from-sky-950/40 via-slate-900/60 to-emerald-950/40 border border-sky-500/20 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center font-bold">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white">
                  Welcome, {authSession.fullName || currentUser.fullName}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-sky-500/10 text-sky-400 border border-sky-500/30">
                  {authSession.role || activeRole} view
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Clinic ID: <span className="font-mono text-slate-300">PULSECARE-METRO-01</span> • Telemetry Active
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFullAdminSuite(false)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-950/80 hover:bg-sky-900 text-sky-300 text-xs font-semibold border border-sky-500/30 transition"
            >
              <span>Back to {authSession.role === 'doctor' ? 'Doctor Portal' : 'Patient Portal'}</span>
            </button>
            <button
              onClick={resetDemoData}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs font-semibold border border-slate-800 transition"
              title="Reset all appointments, patients, and records to initial demo dataset"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset State</span>
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 text-xs font-semibold border border-rose-500/30 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>

        {/* 3D Hero Visualizer */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* 3D Interactive Canvas */}
            <div className="lg:col-span-7">
              <ThreeHeroCanvas />
            </div>

            {/* Hero Value Proposition */}
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-500/10 text-sky-400 border border-sky-500/30">
                <Sparkles className="w-3.5 h-3.5" />
                PulseCare Clinical Architecture
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
                Modern Healthcare Operations with <span className="bg-gradient-to-r from-sky-400 via-teal-300 to-emerald-400 bg-clip-text text-transparent">Zero Infrastructure Overhead</span>
              </h1>

              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Engineered for maximum reliability on a 100% free-forever stack: Next.js/React, Tailwind CSS, Zustand, and Supabase PostgreSQL with Row Level Security (RLS).
              </p>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 backdrop-blur-sm">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-sky-400">
                    <Database className="w-4 h-4" />
                    <span>Supabase DB & Auth</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Auto REST, realtime sync, and complete RLS protection.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 backdrop-blur-sm">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                    <Zap className="w-4 h-4" />
                    <span>FastAPI ML Engine</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Triage NLP, no-show predictor, and imaging on port 8000.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Dynamic Tab Views */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <StatsOverview
              onOpenBooking={() => setIsOpenBooking(true)}
              onOpenAddPatient={() => setIsOpenAddPatient(true)}
              onOpenAddRecord={() => setIsOpenAddRecord(true)}
            />

            {/* Recent Appointments & Doctors preview */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Upcoming consultations preview */}
              <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-5 backdrop-blur-md">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <h3 className="font-bold text-white text-sm flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-sky-400" />
                    Upcoming Consultations
                  </h3>
                  <button
                    onClick={() => setActiveTab('appointments')}
                    className="text-xs text-sky-400 hover:text-sky-300 font-semibold flex items-center gap-1"
                  >
                    <span>View all</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>

                <div className="divide-y divide-slate-800/60">
                  {appointments.slice(0, 3).map((apt) => (
                    <div key={apt.id} className="py-3 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold text-white">{apt.patientName}</p>
                        <p className="text-[11px] text-slate-400">
                          {apt.doctorName} • <span className="text-slate-300">{apt.reason}</span>
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="font-mono text-sky-300 block">{apt.appointmentDate}</span>
                        <span className="text-[10px] text-slate-400">{apt.appointmentTime}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Active doctors roster preview */}
              <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-5 backdrop-blur-md">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <h3 className="font-bold text-white text-sm flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-teal-400" />
                    Specialist Roster
                  </h3>
                  <button
                    onClick={() => setActiveTab('doctors')}
                    className="text-xs text-teal-400 hover:text-teal-300 font-semibold flex items-center gap-1"
                  >
                    <span>Directory</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>

                <div className="divide-y divide-slate-800/60">
                  {doctors.slice(0, 3).map((doc) => (
                    <div key={doc.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <img
                          src={doc.avatarUrl}
                          alt={doc.fullName}
                          className="w-9 h-9 rounded-xl object-cover border border-slate-700"
                        />
                        <div>
                          <p className="font-semibold text-white">{doc.fullName}</p>
                          <p className="text-[11px] text-slate-400">{doc.specialization}</p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-emerald-400">
                        ${doc.consultationFee}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'ai' && (
          <AIDiagnosticsHub
            onScheduleConsultation={() => {
              setIsOpenBooking(true);
              setActiveTab('appointments');
            }}
          />
        )}

        {activeTab === 'appointments' && (
          <AppointmentsManager
            isOpenBooking={isOpenBooking}
            onCloseBooking={() => setIsOpenBooking(false)}
          />
        )}

        {activeTab === 'patients' && (
          <PatientsDirectory
            isOpenAddPatient={isOpenAddPatient}
            onCloseAddPatient={() => setIsOpenAddPatient(false)}
            onSelectPatientForBooking={() => {
              setIsOpenBooking(true);
              setActiveTab('appointments');
            }}
          />
        )}

        {activeTab === 'doctors' && (
          <DoctorsDirectory onBookWithDoctor={handleBookWithDoctor} />
        )}

        {activeTab === 'records' && (
          <MedicalRecordsView
            isOpenAddRecord={isOpenAddRecord}
            onCloseAddRecord={() => setIsOpenAddRecord(false)}
          />
        )}

        {activeTab === 'billing' && <BillingManager />}
      </main>

      {/* Global Modals */}
      <AuthModal />
      <MultiProviderAuthModal
        isOpen={isMultiAuthOpen}
        initialMode={authModalMode}
        onClose={() => setIsMultiAuthOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      {/* Footer */}
      <footer className="w-full border-t border-slate-900 bg-slate-950/80 py-8 px-4 sm:px-6 lg:px-8 mt-auto text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-sky-400" />
            <span className="font-bold text-slate-300">PulseCare Health Clinic Management System</span>
            <span>• Cloud Clinical Suite</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-slate-400">
            <span>Next.js / React 19</span>
            <span>•</span>
            <span>Tailwind CSS</span>
            <span>•</span>
            <span>Zustand</span>
            <span>•</span>
            <span>Supabase PostgreSQL + RLS</span>
            <span>•</span>
            <span>FastAPI ML Engine</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
