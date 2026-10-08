import { useState } from 'react';
import {
  Activity,
  Calendar,
  Users,
  UserCheck,
  FileText,
  CreditCard,
  Bell,
  Search,
  Database,
  LogIn,
  SlidersHorizontal,
  BrainCircuit,
} from 'lucide-react';
import { useClinicStore } from '../store/useClinicStore';
import { isSupabaseConfigured } from '../lib/supabase';
import { NotificationsCenter } from './NotificationsCenter';

export const Navbar = () => {
  const {
    activeTab,
    setActiveTab,
    activeRole,
    setActiveRole,
    searchQuery,
    setSearchQuery,
    notifications,
    setIsAuthModalOpen,
  } = useClinicStore();

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const navItems = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'ai', label: 'AI Intelligence (ML)', icon: BrainCircuit, highlight: true },
    { id: 'appointments', label: 'Appointments', icon: Calendar },
    { id: 'patients', label: 'Patients', icon: Users },
    { id: 'doctors', label: 'Doctors', icon: UserCheck },
    { id: 'records', label: 'Prescriptions & EHR', icon: FileText },
    { id: 'billing', label: 'Billing', icon: CreditCard },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800 bg-slate-950/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-500 via-teal-400 to-emerald-400 shadow-lg shadow-sky-500/20 text-slate-950 font-bold">
              <Activity className="w-5 h-5 text-slate-950 stroke-[2.5]" />
              <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 border-2 border-slate-950 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base tracking-tight bg-gradient-to-r from-white via-sky-100 to-sky-400 bg-clip-text text-transparent">
                  PulseCare Health
                </span>
                <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase rounded-full bg-sky-500/10 text-sky-400 border border-sky-500/30">
                  Cloud Clinic
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium">Integrated Clinical Ecosystem</p>
            </div>
          </div>

          {/* Search Bar */}
          <div className="hidden md:flex items-center flex-1 max-w-xs relative">
            <Search className="w-4 h-4 absolute left-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search patients, doctors, appointments..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900/90 border border-slate-800 text-xs rounded-full pl-9 pr-4 py-2 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all"
            />
          </div>

          {/* Right Controls: Role Switcher, Supabase Status, Notifications, Auth */}
          <div className="flex items-center gap-3">

            {/* Supabase Status Pill */}
            <div
              title={
                isSupabaseConfigured
                  ? 'Connected to remote Supabase database'
                  : 'Running in Free-Tier Local Persistent Demo mode. To connect live, set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env'
              }
              className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                isSupabaseConfigured
                  ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-400'
                  : 'bg-amber-950/40 border-amber-500/30 text-amber-300'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>{isSupabaseConfigured ? 'Supabase Live' : 'Demo Mode (Local)'}</span>
            </div>

            {/* Quick Demo Role Switcher */}
            <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5 text-xs">
              <span className="hidden sm:inline-block px-2 text-[11px] text-slate-400 font-medium flex items-center gap-1">
                <SlidersHorizontal className="w-3 h-3" /> Role:
              </span>
              {(['admin', 'doctor', 'patient']).map((role) => (
                <button
                  key={role}
                  onClick={() => setActiveRole(role)}
                  className={`px-2.5 py-1 rounded-md capitalize font-medium transition-all ${
                    activeRole === role
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setIsNotifOpen(!isNotifOpen)}
                className="relative p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow-lg shadow-rose-500/50">
                    {unreadCount}
                  </span>
                )}
              </button>

              {isNotifOpen && (
                <NotificationsCenter onClose={() => setIsNotifOpen(false)} />
              )}
            </div>

            {/* Auth Button */}
            <button
              onClick={() => setIsAuthModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-teal-500 hover:from-sky-400 hover:to-teal-400 text-slate-950 font-semibold text-xs transition shadow-md shadow-sky-500/20"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign In</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center space-x-1 overflow-x-auto py-2 scrollbar-none border-t border-slate-900">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-sky-400' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {item.highlight && (
                  <span className="px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 text-[9px] font-extrabold border border-indigo-500/30">
                    ML
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
