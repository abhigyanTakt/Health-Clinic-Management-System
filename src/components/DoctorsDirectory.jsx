import {
  UserCheck,
  Star,
  Clock,
  Calendar,
  Award,
} from 'lucide-react';
import { useClinicStore } from '../store/useClinicStore';
import { formatINR } from '../lib/currency';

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
          <h2 className="text-xl font-bold text-[#FFFFFF] tracking-tight flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-[#FFFFFF]" />
            Medical Staff & Specialists Directory
          </h2>
          <p className="text-xs text-zinc-400">
            Certified clinic practitioners, departmental coverage, schedules, and consultation fees
          </p>
        </div>
      </div>

      {/* Doctor Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
        {filteredDoctors.map((doc) => (
          <div
            key={doc.id}
            className="group rounded-2xl bg-[#121214] border border-white/10 p-5 hover:border-white/30 hover:bg-[#18181B] transition-all duration-300 backdrop-blur-md shadow-lg flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start gap-4">
                <img
                  src={doc.avatarUrl}
                  alt={doc.fullName}
                  className="w-16 h-16 rounded-2xl object-cover border border-white/20 shadow-md group-hover:scale-105 transition-transform shrink-0"
                />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-[#FFFFFF] text-base truncate">
                      {doc.fullName}
                    </h3>
                    <div className="flex items-center gap-1 text-[#FFFFFF] text-xs font-bold shrink-0">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span>{doc.rating}</span>
                      <span className="text-zinc-500 font-normal text-[10px]">
                        ({doc.reviewsCount})
                      </span>
                    </div>
                  </div>

                  <p className="text-xs font-semibold text-zinc-200 mt-0.5">
                    {doc.specialization}
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    Department: <span className="text-zinc-200 font-medium">{doc.department}</span>
                  </p>
                  <div className="flex items-center gap-1 mt-1 text-[11px] text-zinc-500">
                    <Award className="w-3.5 h-3.5 text-[#FFFFFF]" />
                    <span>Lic: {doc.licenseNumber}</span>
                  </div>
                </div>
              </div>

              {/* Bio */}
              <p className="text-xs text-zinc-300 mt-3 leading-relaxed">
                {doc.bio}
              </p>

              {/* Schedule and Fee */}
              <div className="mt-4 pt-3 border-t border-white/10 grid grid-cols-2 gap-2 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-zinc-400 text-[11px]">
                    <Clock className="w-3.5 h-3.5 text-[#FFFFFF]" />
                    <span>Hours: {doc.availableHours}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {doc.availableDays.map((d, i) => (
                      <span
                        key={i}
                        className="px-1.5 py-0.5 rounded bg-[#0B0B0C] border border-white/10 text-[10px] text-zinc-300 font-medium"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col items-end justify-center">
                  <span className="text-[10px] text-zinc-500 uppercase tracking-wider">Fee / Visit</span>
                  <span className="text-lg font-extrabold text-[#FFFFFF]">
                    {formatINR(doc.consultationFee)}
                  </span>
                </div>
              </div>
            </div>

            {/* Action */}
            <div className="mt-4 pt-3 border-t border-white/10 flex justify-end">
              <button
                onClick={() => onBookWithDoctor(doc.id)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold shadow-md shadow-white/10 transition hover:scale-105 active:scale-95"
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
