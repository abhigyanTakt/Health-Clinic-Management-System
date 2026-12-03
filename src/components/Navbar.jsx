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
    <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-[#0B0B0C]/90 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-[#FFFFFF] shadow-lg shadow-white/10 text-[#0B0B0C] font-bold">
              <Activity className="w-5 h-5 text-[#0B0B0C] stroke-[2.5]" />
              <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#FFFFFF] border-2 border-[#0B0B0C] animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base tracking-tight text-[#FFFFFF]">
                  PulseCare Health
                </span>
                <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase rounded-full bg-white/10 text-[#FFFFFF] border border-white/20">
                  Cloud Clinic
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 font-medium">Integrated Clinical Ecosystem</p>
            </div>
          </div>

          {/* Search Bar */}
          <div className="hidden md:flex items-center flex-1 max-w-xs relative">
            <Search className="w-4 h-4 absolute left-3 text-zinc-400" />
            <input
              type="text"
              placeholder="Search patients, doctors, appointments..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#141416] border border-white/10 text-xs rounded-full pl-9 pr-4 py-2 text-[#FFFFFF] placeholder-zinc-500 focus:outline-none focus:border-white/40 focus:ring-1 focus:ring-white/30 transition-all"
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
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border bg-[#141416] border-white/15 text-zinc-200"
            >
              <Database className="w-3.5 h-3.5 text-[#FFFFFF]" />
              <span>{isSupabaseConfigured ? 'Supabase Live' : 'Demo Mode (Local)'}</span>
            </div>

            {/* Quick Demo Role Switcher */}
            <div className="flex items-center bg-[#141416] border border-white/10 rounded-lg p-0.5 text-xs">
              <span className="hidden sm:inline-block px-2 text-[11px] text-zinc-400 font-medium flex items-center gap-1">
                <SlidersHorizontal className="w-3 h-3" /> Role:
              </span>
              {(['admin', 'doctor', 'patient']).map((role) => (
                <button
                  key={role}
                  onClick={() => setActiveRole(role)}
                  className={`px-2.5 py-1 rounded-md capitalize font-medium transition-all ${
                    activeRole === role
                      ? 'bg-[#FFFFFF] text-[#0B0B0C] shadow-sm'
                      : 'text-zinc-400 hover:text-[#FFFFFF]'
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
                className="relative p-2 rounded-xl bg-[#141416] border border-white/10 text-zinc-300 hover:text-[#FFFFFF] hover:border-white/25 transition"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#FFFFFF] text-[#0B0B0C] text-[10px] font-bold flex items-center justify-center shadow-lg">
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
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] font-semibold text-xs transition shadow-md shadow-white/10"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign In</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center space-x-1 overflow-x-auto py-2 scrollbar-none border-t border-white/10">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-[#FFFFFF] text-[#0B0B0C] shadow-sm'
                    : 'text-zinc-400 hover:text-[#FFFFFF] hover:bg-white/5'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#0B0B0C]' : 'text-zinc-400'}`} />
                <span>{item.label}</span>
                {item.highlight && (
                  <span
                    className={`px-1.5 py-0.2 rounded text-[9px] font-extrabold border ${
                      isActive
                        ? 'bg-[#0B0B0C] text-[#FFFFFF] border-[#0B0B0C]'
                        : 'bg-white/10 text-[#FFFFFF] border-white/20'
                    }`}
                  >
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
