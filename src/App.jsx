import { useEffect, useState } from 'react';
import {
  Activity,
  Calendar,
  UserCheck,
  Zap,
  Database,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  RefreshCw,
  LogOut,
  Sliders,
} from 'lucide-react';
import { useClinicStore } from './store/useClinicStore';
import { formatINR } from './lib/currency';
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
import { HospitalDashboard } from './components/HospitalDashboard';
import { HospitalLocatorMap } from './components/HospitalLocatorMap';
import {
  ML_API_BASE,
  clearAuthSession,
  getAuthToken,
  loadAuthSession,
  saveAuthSession,
} from './lib/auth';
import { DEMO_HOSPITAL_USER } from './lib/hospitalOperationsSeed';
import { useTranslation } from './lib/useTranslation';

export function App() {
  const {
    activeTab,
    setActiveTab,
    activeRole,
    currentUser,
    setCurrentUser,
    appointments,
    doctors,
    resetDemoData,
  } = useClinicStore();
  const { language, t } = useTranslation();

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // Authentication State
  const [authSession, setAuthSession] = useState(() => loadAuthSession());

  // Validate stored JWT against /api/v1/auth/me on startup when backend is reachable
  useEffect(() => {
    const token = getAuthToken();
    if (!token) return;

    let cancelled = false;
    fetch(`${ML_API_BASE}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (cancelled) return;
        if (res.status === 401) {
          clearAuthSession();
          setAuthSession(null);
          return;
        }
        if (res.ok) {
          const data = await res.json();
          if (data?.user) {
            setAuthSession(data.user);
            setCurrentUser(data.user);
          }
        }
      })
      .catch(() => {
        // Backend offline: preserve cached session cleanly
      });

    return () => {
      cancelled = true;
    };
  }, [setCurrentUser]);

  const [isMultiAuthOpen, setIsMultiAuthOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login'); // 'login' | 'signup'
  const [authModalRole, setAuthModalRole] = useState('doctor'); // 'doctor' | 'patient' | 'hospital'
  const [showFullAdminSuite, setShowFullAdminSuite] = useState(false);

  // Sub-modal states for full suite
  const [isOpenBooking, setIsOpenBooking] = useState(false);
  const [isOpenAddPatient, setIsOpenAddPatient] = useState(false);
  const [isOpenAddRecord, setIsOpenAddRecord] = useState(false);

  const handleOpenAuth = (mode = 'login', defaultRole = 'doctor') => {
    setAuthModalMode(mode);
    setAuthModalRole(defaultRole);
    setIsMultiAuthOpen(true);
  };

  const handleAuthSuccess = (userData, accessToken = null) => {
    const normalizedRole = userData.role || 'patient';
    const normalizedUser = { ...userData, role: normalizedRole };
    setAuthSession(normalizedUser);
    setCurrentUser(normalizedUser);
    saveAuthSession(normalizedUser, accessToken, true);
    setIsMultiAuthOpen(false);
    setShowFullAdminSuite(normalizedRole === 'admin');
  };

  const handleLogout = () => {
    setAuthSession(null);
    setShowFullAdminSuite(false);
    clearAuthSession();
  };

  const handleQuickDemoHospital = async () => {
    try {
      const res = await fetch(`${ML_API_BASE}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: DEMO_HOSPITAL_USER.email,
          password: 'Hospital@123',
          dial_code: '+91',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.user) {
          handleAuthSuccess(data.user, data.access_token || null);
          return;
        }
      }
    } catch {
      // Backend offline: use local demo hospital user cleanly
    }
    handleAuthSuccess(DEMO_HOSPITAL_USER, null);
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
          onQuickDemoHospital={handleQuickDemoHospital}
        />
        <MultiProviderAuthModal
          isOpen={isMultiAuthOpen}
          initialMode={authModalMode}
          initialRole={authModalRole}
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
            className="flex items-center gap-2 px-4 py-2 rounded-full liquid-glass bg-[#0B0B0C]/90 text-xs font-semibold text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#0B0B0C] shadow-xl cursor-pointer transition"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>{t.app.openAllTools}</span>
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
            className="flex items-center gap-2 px-4 py-2 rounded-full liquid-glass bg-[#0B0B0C]/90 text-xs font-semibold text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#0B0B0C] shadow-xl cursor-pointer transition"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>{t.app.openAllTools}</span>
          </button>
        </div>
      </>
    );
  }

  // 3B. AUTHENTICATED STATE: HOSPITAL ROLE DASHBOARD (INDIA REGION)
  if (authSession.role === 'hospital' && !showFullAdminSuite) {
    return (
      <>
        <HospitalDashboard
          user={authSession}
          onLogout={handleLogout}
        />
        <div className="fixed bottom-4 right-4 z-40">
          <button
            onClick={() => setShowFullAdminSuite(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-full liquid-glass bg-[#0B0B0C]/90 text-xs font-semibold text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#0B0B0C] shadow-xl cursor-pointer transition"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>{t.app.openAllTools}</span>
          </button>
        </div>
      </>
    );
  }

  // 4. FULL CLINIC OPERATIONS SUITE (For admin or deep exploration)
  return (
    <div className="min-h-screen flex flex-col bg-[#0B0B0C] text-[#FFFFFF] font-backend">
      {/* Top Glass Navigation Bar */}
      <Navbar authSession={authSession} />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Active Role & Welcome Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-[#121214] border border-white/15 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFFFFF] text-[#0B0B0C] flex items-center justify-center font-bold">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#FFFFFF]">
                  {t.app.welcome}, {authSession.fullName || currentUser.fullName}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/10 text-[#FFFFFF] border border-white/20">
                  {authSession.role || activeRole} {t.app.viewSuffix}
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                Clinic ID: <span className="font-mono text-zinc-200">PULSECARE-METRO-01</span> • {t.app.telemetryActive}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(authSession.role === 'doctor' || authSession.role === 'patient' || authSession.role === 'hospital') && (
              <button
                onClick={() => setShowFullAdminSuite(false)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-semibold transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>
                  {authSession.role === 'doctor'
                    ? t.app.backToDoctor
                    : authSession.role === 'hospital'
                    ? t.app.backToHospital
                    : t.app.backToPatient}
                </span>
              </button>
            )}
            <button
              onClick={resetDemoData}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#18181B] hover:bg-white/10 text-zinc-300 hover:text-[#FFFFFF] text-xs font-semibold border border-white/10 transition"
              title="Reset all appointments, patients, and records to initial demo dataset"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t.app.resetState}</span>
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 text-zinc-200 hover:text-[#FFFFFF] text-xs font-semibold border border-white/15 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.app.logOut}</span>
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
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-[#FFFFFF] border border-white/20">
                <Sparkles className="w-3.5 h-3.5" />
                {t.app.heroBadge}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#FFFFFF] tracking-tight leading-tight">
                {t.app.heroTitlePrefix}{' '}
                <span className="underline decoration-white/30 underline-offset-4">{t.app.heroTitleHighlight}</span>
              </h1>

              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                {t.app.heroDesc}
              </p>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3 rounded-xl bg-[#121214] border border-white/10 backdrop-blur-sm">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#FFFFFF]">
                    <Database className="w-4 h-4" />
                    <span>{t.app.card1Title}</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    {t.app.card1Desc}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-[#121214] border border-white/10 backdrop-blur-sm">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#FFFFFF]">
                    <Zap className="w-4 h-4" />
                    <span>{t.app.card2Title}</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    {t.app.card2Desc}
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
              <div className="rounded-2xl bg-[#121214] border border-white/10 p-5 backdrop-blur-md">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <h3 className="font-bold text-[#FFFFFF] text-sm flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#FFFFFF]" />
                    {t.app.upcomingConsultations}
                  </h3>
                  <button
                    onClick={() => setActiveTab('appointments')}
                    className="text-xs text-zinc-300 hover:text-[#FFFFFF] font-semibold flex items-center gap-1"
                  >
                    <span>{t.app.viewAll}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>

                <div className="divide-y divide-white/10">
                  {appointments.slice(0, 3).map((apt) => (
                    <div key={apt.id} className="py-3 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold text-[#FFFFFF]">{apt.patientName}</p>
                        <p className="text-[11px] text-zinc-400">
                          {apt.doctorName} • <span className="text-zinc-300">{apt.reason}</span>
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="font-mono text-[#FFFFFF] block">{apt.appointmentDate}</span>
                        <span className="text-[10px] text-zinc-400">{apt.appointmentTime}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Active doctors roster preview */}
              <div className="rounded-2xl bg-[#121214] border border-white/10 p-5 backdrop-blur-md">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <h3 className="font-bold text-[#FFFFFF] text-sm flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-[#FFFFFF]" />
                    {t.app.specialistRoster}
                  </h3>
                  <button
                    onClick={() => setActiveTab('doctors')}
                    className="text-xs text-zinc-300 hover:text-[#FFFFFF] font-semibold flex items-center gap-1"
                  >
                    <span>{t.app.directory}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>

                <div className="divide-y divide-white/10">
                  {doctors.slice(0, 3).map((doc) => (
                    <div key={doc.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <img
                          src={doc.avatarUrl}
                          alt={doc.fullName}
                          className="w-9 h-9 rounded-xl object-cover border border-white/15"
                        />
                        <div>
                          <p className="font-semibold text-[#FFFFFF]">{doc.fullName}</p>
                          <p className="text-[11px] text-zinc-400">{doc.specialization}</p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-[#FFFFFF]">
                        {formatINR(doc.consultationFee)}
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
            onBack={() =>
              authSession.role === 'doctor' || authSession.role === 'patient'
                ? setShowFullAdminSuite(false)
                : setActiveTab('overview')
            }
            backLabel={
              authSession.role === 'doctor'
                ? t.app.backToDoctor
                : authSession.role === 'patient'
                ? t.app.backToPatient
                : t.app.backToOverview
            }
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

        {activeTab === 'hospitals' && (
          <HospitalLocatorMap
            onBack={() =>
              authSession.role === 'doctor' || authSession.role === 'patient'
                ? setShowFullAdminSuite(false)
                : setActiveTab('overview')
            }
            backLabel={
              authSession.role === 'doctor'
                ? t.app.backToDoctor
                : authSession.role === 'patient'
                ? t.app.backToPatient
                : t.app.backToOverview
            }
          />
        )}

        {activeTab === 'hospital-portal' && (
          <HospitalDashboard user={authSession} />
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
      <AuthModal onAuthSuccess={handleAuthSuccess} />
      <MultiProviderAuthModal
        isOpen={isMultiAuthOpen}
        initialMode={authModalMode}
        initialRole={authModalRole}
        onClose={() => setIsMultiAuthOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      {/* Footer */}
      <footer className="w-full border-t border-white/10 bg-[#0B0B0C] py-8 px-4 sm:px-6 lg:px-8 mt-auto text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#FFFFFF]" />
            <span className="font-bold text-[#FFFFFF]">{t.app.footerTitle}</span>
            <span>• {t.app.footerSuite}</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-zinc-400">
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
