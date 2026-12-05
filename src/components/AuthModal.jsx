import { useState } from 'react';
import {
  Lock,
  Mail,
  User,
  X,
  Sparkles,
  CheckCircle,
} from 'lucide-react';
import { useClinicStore } from '../store/useClinicStore';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { authSchema } from '../lib/validations';
import { ML_API_BASE } from '../lib/auth';

export const AuthModal = ({ onAuthSuccess }) => {
  const { isAuthModalOpen, setIsAuthModalOpen, setCurrentUser } = useClinicStore();

  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    role: 'patient',
  });
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isAuthModalOpen) return null;

  const buildUserProfile = (role, name, email) => {
    const base = {
      id: role === 'doctor' ? 'doc-1' : role === 'patient' ? 'pat-1' : 'user-admin-1',
      fullName: name,
      email,
      role,
    };

    if (role === 'doctor') {
      base.doctorProfile = {
        specialization: 'Cardiology & Preventive Medicine',
        clinicName: 'PulseCare Metro Health Center',
        yearsExperience: 8,
      };
    } else if (role === 'patient') {
      base.patientProfile = {
        age: 38,
        gender: 'Male',
        medicalHistory: 'Mild essential hypertension; penicillin allergy.',
      };
    } else if (role === 'hospital') {
      base.hospitalProfile = {
        hospitalName: 'Indraprastha PulseCare Multi-Specialty Hospital',
        addressName: 'Sarita Vihar, Delhi-Mathura Road, Block A',
        city: 'New Delhi',
        state: 'Delhi',
        pinCode: '110076',
        country: 'India',
        trustedAuthType: 'NABH',
        trustedAuthId: 'NABH-H-2024-1194',
        authorizedSignatory: 'Dr. Arvind Mehta',
        signatoryDesignation: 'Medical Superintendent',
        emergencyHelpline: '+91 11 2692 5858',
        detailsVerified: true,
        verificationStatus: 'verified',
      };
    }

    return base;
  };

  const completeAuth = (userData, accessToken = null) => {
    if (onAuthSuccess) {
      onAuthSuccess(userData, accessToken);
    } else {
      setCurrentUser(userData);
    }
    setIsAuthModalOpen(false);
  };

  const handleQuickDemoLogin = (role, name, email) => {
    completeAuth(buildUserProfile(role, name, email), null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const validation = authSchema.safeParse(formData);
    if (!validation.success) {
      setErrorMsg(validation.error.errors[0]?.message || 'Invalid input values');
      return;
    }

    setLoading(true);

    if (isSupabaseConfigured && supabase) {
      try {
        if (mode === 'signup') {
          const { data, error } = await supabase.auth.signUp({
            email: formData.email,
            password: formData.password,
            options: {
              data: {
                full_name: formData.fullName || 'Clinic Member',
                role: formData.role,
              },
            },
          });
          if (error) throw error;
          if (data?.user && data?.session) {
            completeAuth(
              buildUserProfile(
                formData.role,
                data.user.user_metadata?.full_name || formData.fullName || formData.email.split('@')[0],
                data.user.email
              ),
              data.session.access_token || null
            );
            return;
          }
          setSuccessMsg('Account created successfully! Check your email or proceed.');
        } else {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: formData.email,
            password: formData.password,
          });
          if (error) throw error;
          const resolvedRole = data.user.user_metadata?.role || formData.role || 'patient';
          completeAuth(
            buildUserProfile(
              resolvedRole,
              data.user.user_metadata?.full_name || data.user.email,
              data.user.email
            ),
            data.session?.access_token || null
          );
        }
      } catch (err) {
        setErrorMsg(err.message || 'Authentication failed');
      } finally {
        setLoading(false);
      }
      return;
    }

    // Try local FastAPI backend auth when reachable
    try {
      const endpoint = mode === 'signup' ? '/api/v1/auth/signup' : '/api/v1/auth/login';
      const payload =
        mode === 'signup'
          ? {
              fullName: formData.fullName || formData.email.split('@')[0],
              email: formData.email,
              password: formData.password,
              role: formData.role,
            }
          : {
              identifier: formData.email,
              password: formData.password,
            };

      const res = await fetch(`${ML_API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        const userObj = {
          ...data.user,
          role: formData.role || data.user?.role || 'patient',
        };
        setLoading(false);
        completeAuth(userObj, data.access_token || null);
        return;
      }
    } catch {
      // Backend offline: fall back to Free-Tier Local Mode
    }

    // Local persistent demo mode fallback
    const emailLower = formData.email.trim().toLowerCase();
    const knownDemoNames = {
      'dr.sarah.lin@pulsecare.health': 'Dr. Sarah Lin, MD',
      'sarah.lin@pulsecare-clinic.com': 'Dr. Sarah Lin, MD',
      'alex.wright@example.com': 'Alexander Wright',
      'evelyn.reed@pulsecare-clinic.com': 'Dr. Evelyn Reed (CMO)',
    };
    const resolvedName =
      formData.fullName ||
      knownDemoNames[emailLower] ||
      (mode === 'signup' ? 'New Clinic User' : formData.email.split('@')[0]);

    setLoading(false);
    completeAuth(buildUserProfile(formData.role, resolvedName, formData.email), null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-2xl bg-[#121214] border border-white/15 shadow-2xl p-6 relative">
        <button
          onClick={() => setIsAuthModalOpen(false)}
          className="absolute top-4 right-4 text-zinc-400 hover:text-[#FFFFFF] p-1"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 pb-3 border-b border-white/10">
          <div className="w-10 h-10 rounded-xl bg-[#FFFFFF] flex items-center justify-center text-[#0B0B0C] font-bold">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#FFFFFF]">
              {mode === 'signin' ? 'Sign In to PulseCare Clinic' : 'Create Clinic Account'}
            </h3>
            <p className="text-xs text-zinc-400">
              {isSupabaseConfigured ? 'Connected to Supabase Auth' : 'Free-Tier Local Mode Active'}
            </p>
          </div>
        </div>

        {/* 1-Click Quick Demo Switchers */}
        <div className="mt-4 p-3 rounded-xl bg-[#0B0B0C] border border-white/10">
          <span className="text-[11px] font-bold text-[#FFFFFF] uppercase tracking-wider block mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Quick Demo Role Logins:
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs">
            <button
              onClick={() =>
                handleQuickDemoLogin(
                  'admin',
                  'Dr. Evelyn Reed (CMO)',
                  'evelyn.reed@pulsecare-clinic.com'
                )
              }
              className="p-1.5 rounded-lg bg-[#18181B] hover:bg-[#FFFFFF] text-[#FFFFFF] hover:text-[#0B0B0C] font-semibold border border-white/15 transition text-center"
            >
              Admin CMO
            </button>
            <button
              onClick={() =>
                handleQuickDemoLogin(
                  'doctor',
                  'Dr. Sarah Lin, MD',
                  'sarah.lin@pulsecare-clinic.com'
                )
              }
              className="p-1.5 rounded-lg bg-[#18181B] hover:bg-[#FFFFFF] text-[#FFFFFF] hover:text-[#0B0B0C] font-semibold border border-white/15 transition text-center"
            >
              Doctor
            </button>
            <button
              onClick={() =>
                handleQuickDemoLogin(
                  'patient',
                  'Alexander Wright',
                  'alex.wright@example.com'
                )
              }
              className="p-1.5 rounded-lg bg-[#18181B] hover:bg-[#FFFFFF] text-[#FFFFFF] hover:text-[#0B0B0C] font-semibold border border-white/15 transition text-center"
            >
              Patient
            </button>
            <button
              onClick={() =>
                handleQuickDemoLogin(
                  'hospital',
                  'Dr. Arvind Mehta (Medical Superintendent)',
                  'admin@apollo-indraprastha.in'
                )
              }
              className="p-1.5 rounded-lg bg-[#18181B] hover:bg-[#FFFFFF] text-[#FFFFFF] hover:text-[#0B0B0C] font-semibold border border-white/15 transition text-center"
            >
              Hospital (IN)
            </button>
          </div>
        </div>

        {/* Auth Form */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="p-2.5 rounded-xl bg-white/10 border border-white/25 text-[#FFFFFF] text-xs flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4" />
              <span>{successMsg}</span>
            </div>
          )}

          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-2.5 text-zinc-500" />
                <input
                  type="text"
                  placeholder="e.g. Dr. Jane Smith"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs pl-9 pr-3 py-2 text-[#FFFFFF] placeholder:text-zinc-500 focus:outline-none focus:border-white/50"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-2.5 text-zinc-500" />
              <input
                type="email"
                placeholder="name@clinic.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs pl-9 pr-3 py-2 text-[#FFFFFF] placeholder:text-zinc-500 focus:outline-none focus:border-white/50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-2.5 text-zinc-500" />
              <input
                type="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs pl-9 pr-3 py-2 text-[#FFFFFF] placeholder:text-zinc-500 focus:outline-none focus:border-white/50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Clinic Role</label>
            <div className="grid grid-cols-3 gap-2">
              {(['patient', 'doctor', 'admin']).map((r) => (
                <button
                  type="button"
                  key={r}
                  onClick={() => setFormData({ ...formData, role: r })}
                  className={`p-2 rounded-xl capitalize text-xs font-semibold border transition ${
                    formData.role === r
                      ? 'bg-[#FFFFFF] text-[#0B0B0C] border-[#FFFFFF]'
                      : 'bg-[#0B0B0C] text-zinc-400 border-white/10 hover:text-[#FFFFFF]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] font-bold text-xs shadow-lg shadow-white/10 transition"
            >
              {loading
                ? 'Processing...'
                : mode === 'signin'
                ? 'Sign In to Dashboard'
                : 'Create Free Clinic Account'}
            </button>
          </div>
        </form>

        <div className="mt-4 text-center text-xs text-zinc-400">
          {mode === 'signin' ? (
            <p>
              Need an account?{' '}
              <button
                onClick={() => {
                  setMode('signup');
                  setErrorMsg('');
                }}
                className="text-[#FFFFFF] hover:underline font-semibold"
              >
                Sign up free
              </button>
            </p>
          ) : (
            <p>
              Already registered?{' '}
              <button
                onClick={() => {
                  setMode('signin');
                  setErrorMsg('');
                }}
                className="text-[#FFFFFF] hover:underline font-semibold"
              >
                Sign in
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
