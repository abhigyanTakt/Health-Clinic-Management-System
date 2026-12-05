import {
  Users,
  Calendar,
  UserCheck,
  CreditCard,
  PlusCircle,
  TrendingUp,
} from 'lucide-react';
import { useClinicStore } from '../store/useClinicStore';
import { formatINR } from '../lib/currency';

export const StatsOverview = ({ onOpenBooking, onOpenAddPatient, onOpenAddRecord }) => {
  const { patients, doctors, appointments, invoices, setActiveTab } = useClinicStore();

  const activeAppointments = appointments.filter(
    (a) => a.status === 'scheduled' || a.status === 'confirmed'
  ).length;

  const completedAppointments = appointments.filter((a) => a.status === 'completed').length;

  const totalRevenue = invoices
    .filter((i) => i.status === 'paid')
    .reduce((sum, i) => sum + Number(i.amount), 0);

  const pendingRevenue = invoices
    .filter((i) => i.status === 'pending' || i.status === 'unpaid')
    .reduce((sum, i) => sum + Number(i.amount), 0);

  const stats = [
    {
      title: 'Total Patients',
      value: patients.length,
      change: '+12% this month',
      subtext: `${patients.filter((p) => p.gender === 'Female').length} female • ${
        patients.filter((p) => p.gender === 'Male').length
      } male`,
      icon: Users,
      tab: 'patients',
    },
    {
      title: 'Active Appointments',
      value: activeAppointments,
      change: `${completedAppointments} completed`,
      subtext: 'Next slot in 45 mins',
      icon: Calendar,
      tab: 'appointments',
    },
    {
      title: 'Specialists on Duty',
      value: doctors.length,
      change: '100% active coverage',
      subtext: 'Cardiology, Neuro, Peds, Ortho',
      icon: UserCheck,
      tab: 'doctors',
    },
    {
      title: 'Collected Revenue',
      value: formatINR(totalRevenue),
      change: `${formatINR(pendingRevenue)} pending`,
      subtext: 'Free-tier payment tracking',
      icon: CreditCard,
      tab: 'billing',
    },
  ];

  return (
    <div className="space-y-6">
      {/* 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, idx) => {
          const Icon = s.icon;
          return (
            <div
              key={idx}
              onClick={() => setActiveTab(s.tab)}
              className="group relative overflow-hidden rounded-2xl bg-[#121214] border border-white/10 p-5 hover:border-white/35 hover:bg-[#18181B] transition-all duration-300 cursor-pointer shadow-lg hover:shadow-white/5 hover:-translate-y-1 backdrop-blur-md"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                  {s.title}
                </span>
                <div className="w-10 h-10 rounded-xl bg-[#FFFFFF] text-[#0B0B0C] flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                  <Icon className="w-5 h-5" />
                </div>
              </div>

              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-[#FFFFFF] tracking-tight">
                  {s.value}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs border-t border-white/10 pt-3">
                <span className="text-zinc-200 font-medium flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-[#FFFFFF]" />
                  {s.change}
                </span>
                <span className="text-zinc-500 truncate">{s.subtext}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#121214] border border-white/10 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[#FFFFFF] animate-ping" />
          <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
            Quick Clinic Operations:
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={onOpenBooking}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-semibold shadow-md shadow-white/10 transition hover:scale-105 active:scale-95"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Book Appointment</span>
          </button>

          <button
            onClick={onOpenAddPatient}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#18181B] hover:bg-white/10 text-zinc-200 hover:text-[#FFFFFF] text-xs font-semibold border border-white/15 transition hover:scale-105 active:scale-95"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Register Patient</span>
          </button>

          <button
            onClick={onOpenAddRecord}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#18181B] hover:bg-white/10 text-zinc-200 hover:text-[#FFFFFF] text-xs font-semibold border border-white/15 transition hover:scale-105 active:scale-95"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Create Prescription / EHR</span>
          </button>
        </div>
      </div>
    </div>
  );
};
