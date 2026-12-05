import { useState } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  UserCheck,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Plus,
  Check,
} from 'lucide-react';
import { useClinicStore } from '../store/useClinicStore';
import { appointmentSchema } from '../lib/validations';
import { formatINR } from '../lib/currency';

export const AppointmentsManager = ({ isOpenBooking, onCloseBooking }) => {
  const {
    appointments,
    patients,
    doctors,
    bookAppointment,
    updateAppointmentStatus,
    cancelAppointment,
    searchQuery,
  } = useClinicStore();

  const [statusFilter, setStatusFilter] = useState('all');
  const [formData, setFormData] = useState({
    patientId: patients[0]?.id || '',
    doctorId: doctors[0]?.id || '',
    appointmentDate: new Date().toISOString().split('T')[0],
    appointmentTime: '10:00 AM',
    reason: '',
    notes: '',
  });
  const [errors, setErrors] = useState({});

  const filteredAppointments = appointments.filter((apt) => {
    const patient = patients.find((p) => p.id === apt.patientId);
    const doctor = doctors.find((d) => d.id === apt.doctorId);
    
    // Status filter
    if (statusFilter !== 'all' && apt.status !== statusFilter) return false;

    // Search query
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const patientMatch = patient?.fullName.toLowerCase().includes(q);
      const doctorMatch = doctor?.fullName.toLowerCase().includes(q);
      const reasonMatch = apt.reason?.toLowerCase().includes(q);
      if (!patientMatch && !doctorMatch && !reasonMatch) return false;
    }

    return true;
  });

  const handleBookingSubmit = (e) => {
    e.preventDefault();
    const result = appointmentSchema.safeParse(formData);

    if (!result.success) {
      const formattedErrors = {};
      result.error.errors.forEach((err) => {
        formattedErrors[err.path[0]] = err.message;
      });
      setErrors(formattedErrors);
      return;
    }

    setErrors({});
    bookAppointment(formData);
    onCloseBooking();
    setFormData({
      patientId: patients[0]?.id || '',
      doctorId: doctors[0]?.id || '',
      appointmentDate: new Date().toISOString().split('T')[0],
      appointmentTime: '10:00 AM',
      reason: '',
      notes: '',
    });
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'confirmed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/15 text-[#FFFFFF] border border-white/30">
            <CheckCircle2 className="w-3 h-3" /> Confirmed
          </span>
        );
      case 'scheduled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/10 text-zinc-200 border border-white/20">
            <Clock className="w-3 h-3" /> Scheduled
          </span>
        );
      case 'in_progress':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/10 text-zinc-200 border border-white/20">
            <AlertCircle className="w-3 h-3" /> In Progress
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FFFFFF] text-[#0B0B0C] border border-[#FFFFFF]">
            <Check className="w-3 h-3" /> Completed
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
            <XCircle className="w-3 h-3" /> Cancelled
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#FFFFFF] tracking-tight flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-[#FFFFFF]" />
            Appointments Roster
          </h2>
          <p className="text-xs text-zinc-400">
            Realtime appointment management with automated patient notification and billing sync
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter buttons */}
          <div className="flex items-center bg-[#121214] border border-white/10 rounded-xl p-1 text-xs">
            {['all', 'confirmed', 'scheduled', 'completed', 'cancelled'].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1 rounded-lg capitalize font-medium transition ${
                  statusFilter === status
                    ? 'bg-[#FFFFFF] text-[#0B0B0C] shadow-sm'
                    : 'text-zinc-400 hover:text-[#FFFFFF]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <button
            onClick={() => onCloseBooking()}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-semibold shadow-md shadow-white/10 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Book New</span>
          </button>
        </div>
      </div>

      {/* Appointments List / Table */}
      <div className="overflow-hidden rounded-2xl bg-[#121214] border border-white/10 backdrop-blur-md shadow-xl">
        <div className="divide-y divide-white/10">
          {filteredAppointments.length === 0 ? (
            <div className="py-16 text-center text-zinc-500 text-sm">
              No appointments found matching the current filters.
            </div>
          ) : (
            filteredAppointments.map((apt) => {
              const patient = patients.find((p) => p.id === apt.patientId);
              const doctor = doctors.find((d) => d.id === apt.doctorId);

              return (
                <div
                  key={apt.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-white/[0.04] transition group"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-[#FFFFFF] font-bold shrink-0">
                      <CalendarIcon className="w-6 h-6" />
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[#FFFFFF] text-sm">
                          {patient?.fullName || 'Unknown Patient'}
                        </span>
                        <span className="text-zinc-500">•</span>
                        <span className="text-xs text-zinc-200 font-medium flex items-center gap-1">
                          <UserCheck className="w-3.5 h-3.5 text-[#FFFFFF]" />
                          {doctor?.fullName || 'Assigned Specialist'}
                        </span>
                        {getStatusBadge(apt.status)}
                      </div>

                      <p className="text-xs text-zinc-300 font-medium">
                        Reason: <span className="text-zinc-400">{apt.reason}</span>
                      </p>

                      {apt.notes && (
                        <p className="text-[11px] text-zinc-400 italic">
                          Notes: {apt.notes}
                        </p>
                      )}

                      <div className="flex items-center gap-4 text-xs text-zinc-400 pt-1">
                        <span className="flex items-center gap-1">
                          <CalendarIcon className="w-3.5 h-3.5 text-zinc-500" />
                          {apt.appointmentDate}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-zinc-500" />
                          {apt.appointmentTime}
                        </span>
                        <span className="text-zinc-500">
                          Fee: {formatINR(doctor?.consultationFee || 0)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions according to role */}
                  <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                    {apt.status !== 'completed' && apt.status !== 'cancelled' && (
                      <>
                        {apt.status === 'scheduled' && (
                          <button
                            onClick={() => updateAppointmentStatus(apt.id, 'confirmed')}
                            className="px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-semibold transition"
                          >
                            Confirm
                          </button>
                        )}
                        {apt.status === 'confirmed' && (
                          <button
                            onClick={() => updateAppointmentStatus(apt.id, 'in_progress')}
                            className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#FFFFFF] text-xs font-semibold border border-white/20 transition"
                          >
                            Start Visit
                          </button>
                        )}
                        {apt.status === 'in_progress' && (
                          <button
                            onClick={() => updateAppointmentStatus(apt.id, 'completed')}
                            className="px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-semibold transition"
                          >
                            Mark Done
                          </button>
                        )}
                        <button
                          onClick={() => cancelAppointment(apt.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-semibold border border-rose-500/30 transition"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Booking Modal */}
      {isOpenBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-2xl bg-[#121214] border border-white/15 shadow-2xl p-6 relative">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <h3 className="text-base font-bold text-[#FFFFFF] flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-[#FFFFFF]" />
                Schedule Consultation
              </h3>
              <button
                onClick={onCloseBooking}
                className="text-zinc-400 hover:text-[#FFFFFF] p-1"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleBookingSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Select Patient
                </label>
                <select
                  value={formData.patientId}
                  onChange={(e) => setFormData({ ...formData, patientId: e.target.value })}
                  className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2.5 text-[#FFFFFF] focus:outline-none focus:border-white/50"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} ({p.gender}, {p.bloodGroup})
                    </option>
                  ))}
                </select>
                {errors.patientId && (
                  <p className="text-[11px] text-rose-400 mt-1">{errors.patientId}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Assign Specialist
                </label>
                <select
                  value={formData.doctorId}
                  onChange={(e) => setFormData({ ...formData, doctorId: e.target.value })}
                  className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2.5 text-[#FFFFFF] focus:outline-none focus:border-white/50"
                >
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.fullName} — {d.specialization} ({formatINR(d.consultationFee)})
                    </option>
                  ))}
                </select>
                {errors.doctorId && (
                  <p className="text-[11px] text-rose-400 mt-1">{errors.doctorId}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={formData.appointmentDate}
                    onChange={(e) => setFormData({ ...formData, appointmentDate: e.target.value })}
                    className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] focus:outline-none focus:border-white/50"
                  />
                  {errors.appointmentDate && (
                    <p className="text-[11px] text-rose-400 mt-1">{errors.appointmentDate}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Time Slot
                  </label>
                  <select
                    value={formData.appointmentTime}
                    onChange={(e) => setFormData({ ...formData, appointmentTime: e.target.value })}
                    className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] focus:outline-none focus:border-white/50"
                  >
                    <option value="09:00 AM">09:00 AM</option>
                    <option value="10:00 AM">10:00 AM</option>
                    <option value="11:30 AM">11:30 AM</option>
                    <option value="02:00 PM">02:00 PM</option>
                    <option value="03:30 PM">03:30 PM</option>
                    <option value="04:45 PM">04:45 PM</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Primary Reason / Chief Complaint
                </label>
                <input
                  type="text"
                  placeholder="e.g., Routine cardiac follow-up, acute fever, headache"
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2.5 text-[#FFFFFF] placeholder-zinc-500 focus:outline-none focus:border-white/50"
                />
                {errors.reason && (
                  <p className="text-[11px] text-rose-400 mt-1">{errors.reason}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Additional Clinical Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Special instructions or telemetry details..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] placeholder-zinc-500 focus:outline-none focus:border-white/50"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onCloseBooking}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-[#FFFFFF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold shadow-lg shadow-white/10 transition"
                >
                  Confirm & Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
