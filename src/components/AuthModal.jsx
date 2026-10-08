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

export const AuthModal = () => {
  const { isAuthModalOpen, setIsAuthModalOpen, setCurrentUser, setActiveRole } = useClinicStore();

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

  const handleQuickDemoLogin = (role, name, email) => {
    setCurrentUser({
      id: `user-${role}-${Date.now()}`,
      fullName: name,
      email,
      role,
    });
    setActiveRole(role);
    setIsAuthModalOpen(false);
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
          const { error } = await supabase.auth.signUp({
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
          setSuccessMsg('Account created successfully! Check your email or proceed.');
        } else {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: formData.email,
            password: formData.password,
          });
          if (error) throw error;
          setCurrentUser({
            id: data.user.id,
            fullName: data.user.user_metadata?.full_name || data.user.email,
            email: data.user.email,
            role: data.user.user_metadata?.role || 'patient',
          });
          setIsAuthModalOpen(false);
        }
      } catch (err) {
        setErrorMsg(err.message || 'Authentication failed');
      } finally {
        setLoading(false);
      }
    } else {
      // Local persistent demo mode
      setTimeout(() => {
        setLoading(false);
        setCurrentUser({
          id: `demo-${Date.now()}`,
          fullName: formData.fullName || (mode === 'signup' ? 'New Clinic User' : formData.email.split('@')[0]),
          email: formData.email,
          role: formData.role,
        });
        setActiveRole(formData.role);
        setIsAuthModalOpen(false);
      }, 300);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-6 relative">
        <button
          onClick={() => setIsAuthModalOpen(false)}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-500 to-teal-400 flex items-center justify-center text-slate-950 font-bold">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">
              {mode === 'signin' ? 'Sign In to PulseCare Clinic' : 'Create Clinic Account'}
            </h3>
            <p className="text-xs text-slate-400">
              {isSupabaseConfigured ? 'Connected to Supabase Auth' : 'Free-Tier Local Mode Active'}
            </p>
          </div>
        </div>

        {/* 1-Click Quick Demo Switchers */}
        <div className="mt-4 p-3 rounded-xl bg-slate-950/80 border border-slate-800/80">
          <span className="text-[11px] font-bold text-sky-400 uppercase tracking-wider block mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Quick Demo Role Logins:
          </span>
          <div className="grid grid-cols-3 gap-1.5 text-xs">
            <button
              onClick={() =>
                handleQuickDemoLogin(
                  'admin',
                  'Dr. Evelyn Reed (CMO)',
                  'evelyn.reed@pulsecare-clinic.com'
                )
              }
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-sky-600/30 text-sky-300 font-semibold border border-slate-700 transition text-center"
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
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-teal-600/30 text-teal-300 font-semibold border border-slate-700 transition text-center"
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
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600/30 text-indigo-300 font-semibold border border-slate-700 transition text-center"
            >
              Patient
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
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4" />
              <span>{successMsg}</span>
            </div>
          )}

          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="e.g. Dr. Jane Smith"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 text-xs pl-9 pr-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="email"
                placeholder="name@clinic.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full rounded-xl bg-slate-950 border border-slate-800 text-xs pl-9 pr-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full rounded-xl bg-slate-950 border border-slate-800 text-xs pl-9 pr-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Clinic Role</label>
            <div className="grid grid-cols-3 gap-2">
              {(['patient', 'doctor', 'admin']).map((r) => (
                <button
                  type="button"
                  key={r}
                  onClick={() => setFormData({ ...formData, role: r })}
                  className={`p-2 rounded-xl capitalize text-xs font-semibold border transition ${
                    formData.role === r
                      ? 'bg-sky-600 text-white border-sky-500'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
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
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-500 hover:to-teal-500 text-white font-bold text-xs shadow-lg shadow-sky-600/30 transition"
            >
              {loading
                ? 'Processing...'
                : mode === 'signin'
                ? 'Sign In to Dashboard'
                : 'Create Free Clinic Account'}
            </button>
          </div>
        </form>

        <div className="mt-4 text-center text-xs text-slate-400">
          {mode === 'signin' ? (
            <p>
              Need an account?{' '}
              <button
                onClick={() => {
                  setMode('signup');
                  setErrorMsg('');
                }}
                className="text-sky-400 hover:underline font-semibold"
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
                className="text-sky-400 hover:underline font-semibold"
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
