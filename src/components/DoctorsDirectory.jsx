import {
  UserCheck,
  Star,
  Clock,
  Calendar,
  Award,
} from 'lucide-react';
import { useClinicStore } from '../store/useClinicStore';

export const DoctorsDirectory = ({ onBookWithDoctor }) => {
  const { doctors, searchQuery } = useClinicStore();

  const filteredDoctors = doctors.filter((doc) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const nameMatch = doc.fullName.toLowerCase().includes(q);
      const specMatch = doc.specialization.toLowerCase().includes(q);
      const deptMatch = doc.department.toLowerCase().includes(q);
      if (!nameMatch && !specMatch && !deptMatch) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-sky-400" />
            Medical Staff & Specialists Directory
          </h2>
          <p className="text-xs text-slate-400">
            Certified clinic practitioners, departmental coverage, schedules, and consultation fees
          </p>
        </div>
      </div>

      {/* Doctor Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
        {filteredDoctors.map((doc) => (
          <div
            key={doc.id}
            className="group rounded-2xl bg-slate-900/60 border border-slate-800 p-5 hover:border-sky-500/40 hover:bg-slate-900/90 transition-all duration-300 backdrop-blur-md shadow-lg flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start gap-4">
                <img
                  src={doc.avatarUrl}
                  alt={doc.fullName}
                  className="w-16 h-16 rounded-2xl object-cover border border-sky-500/30 shadow-md group-hover:scale-105 transition-transform shrink-0"
                />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-white text-base truncate">
                      {doc.fullName}
                    </h3>
                    <div className="flex items-center gap-1 text-amber-400 text-xs font-bold shrink-0">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span>{doc.rating}</span>
                      <span className="text-slate-500 font-normal text-[10px]">
                        ({doc.reviewsCount})
                      </span>
                    </div>
                  </div>

                  <p className="text-xs font-semibold text-sky-400 mt-0.5">
                    {doc.specialization}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Department: <span className="text-slate-300 font-medium">{doc.department}</span>
                  </p>
                  <div className="flex items-center gap-1 mt-1 text-[11px] text-slate-500">
                    <Award className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Lic: {doc.licenseNumber}</span>
                  </div>
                </div>
              </div>

              {/* Bio */}
              <p className="text-xs text-slate-300 mt-3 leading-relaxed">
                {doc.bio}
              </p>

              {/* Schedule and Fee */}
              <div className="mt-4 pt-3 border-t border-slate-800/80 grid grid-cols-2 gap-2 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-slate-400 text-[11px]">
                    <Clock className="w-3.5 h-3.5 text-sky-400" />
                    <span>Hours: {doc.availableHours}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {doc.availableDays.map((d, i) => (
                      <span
                        key={i}
                        className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300 font-medium"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col items-end justify-center">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider">Fee / Visit</span>
                  <span className="text-lg font-extrabold text-emerald-400">
                    ${doc.consultationFee}
                  </span>
                </div>
              </div>
            </div>

            {/* Action */}
            <div className="mt-4 pt-3 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => onBookWithDoctor(doc.id)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-500 hover:to-teal-500 text-white text-xs font-bold shadow-md shadow-sky-600/20 transition hover:scale-105 active:scale-95"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Book with Doctor</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
