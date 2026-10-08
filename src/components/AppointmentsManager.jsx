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
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 className="w-3 h-3" /> Confirmed
          </span>
        );
      case 'scheduled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-500/10 text-sky-400 border border-sky-500/30">
            <Clock className="w-3 h-3" /> Scheduled
          </span>
        );
      case 'in_progress':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
            <AlertCircle className="w-3 h-3" /> In Progress
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/30">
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
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-sky-400" />
            Appointments Roster
          </h2>
          <p className="text-xs text-slate-400">
            Realtime appointment management with automated patient notification and billing sync
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter buttons */}
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs">
            {['all', 'confirmed', 'scheduled', 'completed', 'cancelled'].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1 rounded-lg capitalize font-medium transition ${
                  statusFilter === status
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <button
            onClick={() => onCloseBooking()}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow-md shadow-sky-600/20 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Book New</span>
          </button>
        </div>
      </div>

      {/* Appointments List / Table */}
      <div className="overflow-hidden rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-md shadow-xl">
        <div className="divide-y divide-slate-800/60">
          {filteredAppointments.length === 0 ? (
            <div className="py-16 text-center text-slate-500 text-sm">
              No appointments found matching the current filters.
            </div>
          ) : (
            filteredAppointments.map((apt) => {
              const patient = patients.find((p) => p.id === apt.patientId);
              const doctor = doctors.find((d) => d.id === apt.doctorId);

              return (
                <div
                  key={apt.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-800/40 transition group"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500/20 to-teal-500/20 border border-sky-500/30 flex items-center justify-center text-sky-400 font-bold shrink-0">
                      <CalendarIcon className="w-6 h-6" />
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-white text-sm">
                          {patient?.fullName || 'Unknown Patient'}
                        </span>
                        <span className="text-slate-500">•</span>
                        <span className="text-xs text-sky-400 font-medium flex items-center gap-1">
                          <UserCheck className="w-3.5 h-3.5" />
                          {doctor?.fullName || 'Assigned Specialist'}
                        </span>
                        {getStatusBadge(apt.status)}
                      </div>

                      <p className="text-xs text-slate-300 font-medium">
                        Reason: <span className="text-slate-400">{apt.reason}</span>
                      </p>

                      {apt.notes && (
                        <p className="text-[11px] text-slate-400 italic">
                          Notes: {apt.notes}
                        </p>
                      )}

                      <div className="flex items-center gap-4 text-xs text-slate-400 pt-1">
                        <span className="flex items-center gap-1">
                          <CalendarIcon className="w-3.5 h-3.5 text-slate-500" />
                          {apt.appointmentDate}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-500" />
                          {apt.appointmentTime}
                        </span>
                        <span className="text-slate-500">
                          Fee: ${doctor?.consultationFee || 0}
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
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-semibold border border-emerald-500/30 transition"
                          >
                            Confirm
                          </button>
                        )}
                        {apt.status === 'confirmed' && (
                          <button
                            onClick={() => updateAppointmentStatus(apt.id, 'in_progress')}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-xs font-semibold border border-amber-500/30 transition"
                          >
                            Start Visit
                          </button>
                        )}
                        {apt.status === 'in_progress' && (
                          <button
                            onClick={() => updateAppointmentStatus(apt.id, 'completed')}
                            className="px-2.5 py-1.5 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 text-xs font-semibold border border-purple-500/30 transition"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-6 relative">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-sky-400" />
                Schedule Consultation
              </h3>
              <button
                onClick={onCloseBooking}
                className="text-slate-400 hover:text-white p-1"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleBookingSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Select Patient
                </label>
                <select
                  value={formData.patientId}
                  onChange={(e) => setFormData({ ...formData, patientId: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 text-xs px-3 py-2.5 text-slate-200 focus:outline-none focus:border-sky-500"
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
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Assign Specialist
                </label>
                <select
                  value={formData.doctorId}
                  onChange={(e) => setFormData({ ...formData, doctorId: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 text-xs px-3 py-2.5 text-slate-200 focus:outline-none focus:border-sky-500"
                >
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.fullName} — {d.specialization} (${d.consultationFee})
                    </option>
                  ))}
                </select>
                {errors.doctorId && (
                  <p className="text-[11px] text-rose-400 mt-1">{errors.doctorId}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={formData.appointmentDate}
                    onChange={(e) => setFormData({ ...formData, appointmentDate: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 text-xs px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
                  />
                  {errors.appointmentDate && (
                    <p className="text-[11px] text-rose-400 mt-1">{errors.appointmentDate}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Time Slot
                  </label>
                  <select
                    value={formData.appointmentTime}
                    onChange={(e) => setFormData({ ...formData, appointmentTime: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 text-xs px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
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
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Primary Reason / Chief Complaint
                </label>
                <input
                  type="text"
                  placeholder="e.g., Routine cardiac follow-up, acute fever, headache"
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 text-xs px-3 py-2.5 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500"
                />
                {errors.reason && (
                  <p className="text-[11px] text-rose-400 mt-1">{errors.reason}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Additional Clinical Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Special instructions or telemetry details..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 text-xs px-3 py-2 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onCloseBooking}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow-lg shadow-sky-600/30 transition"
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
