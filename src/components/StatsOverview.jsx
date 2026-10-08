import {
  Users,
  Calendar,
  UserCheck,
  CreditCard,
  PlusCircle,
  TrendingUp,
} from 'lucide-react';
import { useClinicStore } from '../store/useClinicStore';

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
      color: 'from-sky-500 to-blue-600',
      tab: 'patients',
    },
    {
      title: 'Active Appointments',
      value: activeAppointments,
      change: `${completedAppointments} completed`,
      subtext: 'Next slot in 45 mins',
      icon: Calendar,
      color: 'from-teal-400 to-emerald-600',
      tab: 'appointments',
    },
    {
      title: 'Specialists on Duty',
      value: doctors.length,
      change: '100% active coverage',
      subtext: 'Cardiology, Neuro, Peds, Ortho',
      icon: UserCheck,
      color: 'from-indigo-500 to-violet-600',
      tab: 'doctors',
    },
    {
      title: 'Collected Revenue',
      value: `$${totalRevenue.toLocaleString()}`,
      change: `$${pendingRevenue.toLocaleString()} pending`,
      subtext: 'Free-tier payment tracking',
      icon: CreditCard,
      color: 'from-emerald-400 to-teal-600',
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
              className="group relative overflow-hidden rounded-2xl bg-slate-900/60 border border-slate-800 p-5 hover:border-sky-500/50 hover:bg-slate-900/80 transition-all duration-300 cursor-pointer shadow-lg hover:shadow-sky-500/10 hover:-translate-y-1 backdrop-blur-md"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  {s.title}
                </span>
                <div
                  className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${s.color} flex items-center justify-center text-white shadow-md group-hover:scale-110 transition-transform`}
                >
                  <Icon className="w-5 h-5" />
                </div>
              </div>

              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-white tracking-tight">
                  {s.value}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs border-t border-slate-800/80 pt-3">
                <span className="text-emerald-400 font-medium flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  {s.change}
                </span>
                <span className="text-slate-500 truncate">{s.subtext}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-900/40 border border-slate-800/80 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-sky-400 animate-ping" />
          <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Quick Clinic Operations:
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={onOpenBooking}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow-md shadow-sky-600/20 transition hover:scale-105 active:scale-95"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Book Appointment</span>
          </button>

          <button
            onClick={onOpenAddPatient}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition hover:scale-105 active:scale-95"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Register Patient</span>
          </button>

          <button
            onClick={onOpenAddRecord}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition hover:scale-105 active:scale-95"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Create Prescription / EHR</span>
          </button>
        </div>
      </div>
    </div>
  );
};
