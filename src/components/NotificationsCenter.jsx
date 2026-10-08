import { useRef, useEffect } from 'react';
import {
  Bell,
  Calendar,
  FileText,
  CreditCard,
  Info,
  X,
} from 'lucide-react';
import { useClinicStore } from '../store/useClinicStore';

export const NotificationsCenter = ({ onClose }) => {
  const { notifications, markAllNotificationsRead, markNotificationRead } = useClinicStore();
  const trayRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (trayRef.current && !trayRef.current.contains(e.target)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const getIcon = (type) => {
    switch (type) {
      case 'appointment':
        return <Calendar className="w-4 h-4 text-sky-400" />;
      case 'prescription':
        return <FileText className="w-4 h-4 text-emerald-400" />;
      case 'billing':
        return <CreditCard className="w-4 h-4 text-amber-400" />;
      default:
        return <Info className="w-4 h-4 text-purple-400" />;
    }
  };

  return (
    <div
      ref={trayRef}
      className="absolute right-0 mt-3 w-80 sm:w-96 rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl shadow-black/80 z-50 overflow-hidden backdrop-blur-xl animate-in fade-in slide-in-from-top-2 duration-150"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950/60">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-sky-400" />
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">
            Clinical Notifications
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={markAllNotificationsRead}
            className="text-[11px] text-sky-400 hover:text-sky-300 font-medium transition"
          >
            Mark all read
          </button>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/60 scrollbar-thin">
        {notifications.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            No notifications yet
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => markNotificationRead(n.id)}
              className={`p-3 text-xs flex items-start gap-3 cursor-pointer transition ${
                n.read ? 'bg-slate-900/40 opacity-70' : 'bg-slate-800/40 hover:bg-slate-800/60'
              }`}
            >
              <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 shrink-0 mt-0.5">
                {getIcon(n.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1 mb-0.5">
                  <p className="font-semibold text-slate-200 truncate">{n.title}</p>
                  <span className="text-[10px] text-slate-500 whitespace-nowrap">{n.time}</span>
                </div>
                <p className="text-slate-400 text-[11px] leading-relaxed line-clamp-2">
                  {n.message}
                </p>
              </div>
              {!n.read && (
                <span className="w-2 h-2 rounded-full bg-sky-400 shrink-0 mt-2" />
              )}
            </div>
          ))
        )}
      </div>

      <div className="p-2.5 text-center border-t border-slate-800 bg-slate-950/40 text-[10px] text-slate-500">
        Supabase Realtime Channel: <code className="text-sky-400 font-mono">clinic_realtime</code>
      </div>
    </div>
  );
};
