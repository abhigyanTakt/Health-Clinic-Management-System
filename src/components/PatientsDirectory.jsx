import { useState } from 'react';
import {
  Users,
  UserPlus,
  Heart,
  AlertTriangle,
  Phone,
  Mail,
  FileText,
  X,
  ShieldCheck,
} from 'lucide-react';
import { useClinicStore } from '../store/useClinicStore';
import { patientSchema } from '../lib/validations';
import { MedicalReportsVault } from './MedicalReportsVault';

export const PatientsDirectory = ({ isOpenAddPatient, onCloseAddPatient, onSelectPatientForBooking }) => {
  const { patients, addPatient, medicalRecords, appointments, searchQuery } = useClinicStore();

  const [selectedPatientForDetail, setSelectedPatientForDetail] = useState(null);
  const [bloodFilter, setBloodFilter] = useState('all');
  const [formData, setFormData] = useState({
    fullName: '',
    dob: '',
    gender: 'Male',
    phone: '',
    email: '',
    bloodGroup: 'O+',
    allergies: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    medicalHistory: '',
  });
  const [errors, setErrors] = useState({});

  const filteredPatients = patients.filter((p) => {
    if (bloodFilter !== 'all' && p.bloodGroup !== bloodFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const nameMatch = p.fullName.toLowerCase().includes(q);
      const phoneMatch = p.phone.includes(q);
      const emailMatch = p.email?.toLowerCase().includes(q);
      if (!nameMatch && !phoneMatch && !emailMatch) return false;
    }
    return true;
  });

  const handleAddPatientSubmit = (e) => {
    e.preventDefault();
    const result = patientSchema.safeParse(formData);

    if (!result.success) {
      const formattedErrors = {};
      result.error.errors.forEach((err) => {
        formattedErrors[err.path[0]] = err.message;
      });
      setErrors(formattedErrors);
      return;
    }

    setErrors({});
    addPatient(formData);
    onCloseAddPatient();
    setFormData({
      fullName: '',
      dob: '',
      gender: 'Male',
      phone: '',
      email: '',
      bloodGroup: 'O+',
      allergies: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      medicalHistory: '',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#FFFFFF] tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-[#FFFFFF]" />
            Patient Electronic Health Records (EHR)
          </h2>
          <p className="text-xs text-zinc-400">
            Secure clinical patient demographics, emergency contacts, allergy profiles, and history
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Blood group quick filter */}
          <select
            value={bloodFilter}
            onChange={(e) => setBloodFilter(e.target.value)}
            className="rounded-xl bg-[#121214] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] focus:outline-none focus:border-white/50"
          >
            <option value="all">All Blood Groups</option>
            <option value="A+">A+</option>
            <option value="O+">O+</option>
            <option value="B+">B+</option>
            <option value="AB-">AB-</option>
          </select>

          <button
            onClick={() => onCloseAddPatient()}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-semibold shadow-md shadow-white/10 transition"
          >
            <UserPlus className="w-4 h-4" />
            <span>New Patient</span>
          </button>
        </div>
      </div>

      {/* Patient Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredPatients.map((pat) => {
          const patientRecords = medicalRecords.filter((r) => r.patientId === pat.id);
          const patientAppointments = appointments.filter((a) => a.patientId === pat.id);

          return (
            <div
              key={pat.id}
              className="rounded-2xl bg-[#121214] border border-white/10 p-5 hover:border-white/30 hover:bg-[#18181B] transition-all duration-300 backdrop-blur-md shadow-lg flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[#FFFFFF] flex items-center justify-center font-bold text-[#0B0B0C] text-sm shadow-md">
                      {pat.fullName.split(' ').map((n) => n[0]).join('')}
                    </div>
                    <div>
                      <h3 className="font-bold text-[#FFFFFF] text-base leading-tight">
                        {pat.fullName}
                      </h3>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-zinc-400">
                        <span>{pat.gender}</span>
                        <span>•</span>
                        <span>DOB: {pat.dob}</span>
                      </div>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-white/10 text-[#FFFFFF] border border-white/20 flex items-center gap-1">
                    <Heart className="w-3 h-3 fill-current" />
                    {pat.bloodGroup}
                  </span>
                </div>

                {/* Contact Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-4 text-xs text-zinc-300">
                  <div className="flex items-center gap-2 text-zinc-400">
                    <Phone className="w-3.5 h-3.5 text-[#FFFFFF] shrink-0" />
                    <span className="truncate">{pat.phone}</span>
                  </div>
                  <div className="flex items-center gap-2 text-zinc-400">
                    <Mail className="w-3.5 h-3.5 text-[#FFFFFF] shrink-0" />
                    <span className="truncate">{pat.email || 'No email on file'}</span>
                  </div>
                </div>

                {/* Allergies Warning */}
                <div className="mt-3 pt-3 border-t border-white/10">
                  <span className="text-[11px] font-semibold text-zinc-400 flex items-center gap-1 mb-1">
                    <AlertTriangle className="w-3 h-3 text-[#FFFFFF]" />
                    Documented Allergies:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.isArray(pat.allergies) && pat.allergies.length > 0 ? (
                      pat.allergies.map((allergy, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-md bg-white/10 text-[#FFFFFF] text-[10px] font-medium border border-white/20"
                        >
                          {allergy}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] text-zinc-500">None documented</span>
                    )}
                  </div>
                </div>

                {/* Medical History */}
                {pat.medicalHistory && (
                  <div className="mt-2 text-xs text-zinc-400 line-clamp-2">
                    <span className="font-semibold text-zinc-300">History: </span>
                    {pat.medicalHistory}
                  </div>
                )}
              </div>

              {/* Card Footer Actions */}
              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                <span className="text-zinc-500 text-[11px]">
                  {patientAppointments.length} Visits • {patientRecords.length} Clinical Notes
                </span>
                <div className="flex items-center gap-2">
                  {onSelectPatientForBooking && (
                    <button
                      onClick={() => onSelectPatientForBooking(pat.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] font-semibold transition"
                    >
                      Book Visit
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedPatientForDetail(pat)}
                    className="px-3 py-1.5 rounded-lg bg-[#18181B] hover:bg-white/15 text-zinc-200 hover:text-[#FFFFFF] font-semibold transition border border-white/15"
                  >
                    View Record
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Patient EHR Detail Modal */}
      {selectedPatientForDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[#121214] border border-white/15 shadow-2xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FFFFFF] flex items-center justify-center text-[#0B0B0C] font-bold">
                  {selectedPatientForDetail.fullName[0]}
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#FFFFFF]">
                    {selectedPatientForDetail.fullName}
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Patient ID: <span className="font-mono text-[#FFFFFF]">{selectedPatientForDetail.id}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedPatientForDetail(null)}
                className="text-zinc-400 hover:text-[#FFFFFF] p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-xl bg-[#0B0B0C] border border-white/10">
                <div>
                  <span className="text-zinc-500 block">Blood Type</span>
                  <span className="font-bold text-[#FFFFFF] text-sm">{selectedPatientForDetail.bloodGroup}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Gender</span>
                  <span className="font-semibold text-[#FFFFFF]">{selectedPatientForDetail.gender}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Date of Birth</span>
                  <span className="font-semibold text-[#FFFFFF]">{selectedPatientForDetail.dob}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Phone</span>
                  <span className="font-semibold text-[#FFFFFF]">{selectedPatientForDetail.phone}</span>
                </div>
              </div>

              {/* Emergency Contact */}
              <div className="p-3 rounded-xl bg-[#0B0B0C] border border-white/10">
                <h4 className="font-semibold text-zinc-300 mb-1 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#FFFFFF]" />
                  Designated Emergency Contact:
                </h4>
                <p className="text-zinc-400">
                  {selectedPatientForDetail.emergencyContact?.name || 'Contact'} (
                  {selectedPatientForDetail.emergencyContact?.relationship || 'Family'}):{' '}
                  <span className="text-[#FFFFFF] font-mono">
                    {selectedPatientForDetail.emergencyContact?.phone}
                  </span>
                </p>
              </div>

              {/* Consultation History */}
              <div>
                <h4 className="font-bold text-[#FFFFFF] mb-2 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-[#FFFFFF]" />
                  Clinical History & Prescriptions
                </h4>
                {medicalRecords.filter((r) => r.patientId === selectedPatientForDetail.id).length === 0 ? (
                  <p className="text-zinc-500 italic p-4 text-center bg-[#0B0B0C] rounded-xl border border-white/10">
                    No clinical records or prescriptions filed yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {medicalRecords
                      .filter((r) => r.patientId === selectedPatientForDetail.id)
                      .map((rec) => (
                        <div key={rec.id} className="p-4 rounded-xl bg-[#0B0B0C] border border-white/10">
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-bold text-[#FFFFFF]">{rec.diagnosis}</span>
                            <span className="text-zinc-500 text-[11px]">{rec.date}</span>
                          </div>
                          <p className="text-zinc-300 mb-2">Symptoms: {rec.symptoms}</p>
                          <div className="p-2 rounded bg-[#141416] border border-white/10 text-[11px] space-y-1">
                            <span className="font-semibold text-[#FFFFFF]">Prescription:</span>
                            {rec.prescriptions?.map((rx, idx) => (
                              <div key={idx} className="text-zinc-300">
                                • {rx.name} - {rx.dosage} ({rx.frequency}, {rx.duration})
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {/* Uploaded Lab Reports & Scans */}
              <div>
                <h4 className="font-bold text-[#FFFFFF] mb-2 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-[#FFFFFF]" />
                  Uploaded Lab Reports &amp; Scans
                </h4>
                <MedicalReportsVault
                  patientId={selectedPatientForDetail.id}
                  patientName={selectedPatientForDetail.fullName}
                  allowUpload={false}
                  allowDelete={false}
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setSelectedPatientForDetail(null)}
                className="px-4 py-2 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-semibold"
              >
                Close Record
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Patient Modal */}
      {isOpenAddPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-2xl bg-[#121214] border border-white/15 shadow-2xl p-6 relative">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <h3 className="text-base font-bold text-[#FFFFFF] flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#FFFFFF]" />
                Register New Patient
              </h3>
              <button onClick={onCloseAddPatient} className="text-zinc-400 hover:text-[#FFFFFF] p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddPatientSubmit} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Johnathan Doe"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] placeholder-zinc-500 focus:outline-none focus:border-white/50"
                />
                {errors.fullName && <p className="text-[11px] text-rose-400 mt-1">{errors.fullName}</p>}
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">DOB</label>
                  <input
                    type="date"
                    value={formData.dob}
                    onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                    className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] focus:outline-none focus:border-white/50"
                  />
                  {errors.dob && <p className="text-[11px] text-rose-400 mt-1">{errors.dob}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Gender</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] focus:outline-none focus:border-white/50"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Blood Group</label>
                  <select
                    value={formData.bloodGroup}
                    onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                    className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] focus:outline-none focus:border-white/50"
                  >
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+1 (555) 000-0000"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] placeholder-zinc-500 focus:outline-none focus:border-white/50"
                  />
                  {errors.phone && <p className="text-[11px] text-rose-400 mt-1">{errors.phone}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Email</label>
                  <input
                    type="email"
                    placeholder="patient@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] placeholder-zinc-500 focus:outline-none focus:border-white/50"
                  />
                  {errors.email && <p className="text-[11px] text-rose-400 mt-1">{errors.email}</p>}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Allergies (comma separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Penicillin, Peanuts, Sulfa"
                  value={formData.allergies}
                  onChange={(e) => setFormData({ ...formData, allergies: e.target.value })}
                  className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] placeholder-zinc-500 focus:outline-none focus:border-white/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Emergency Contact Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Jane Doe"
                    value={formData.emergencyContactName}
                    onChange={(e) => setFormData({ ...formData, emergencyContactName: e.target.value })}
                    className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] placeholder-zinc-500 focus:outline-none focus:border-white/50"
                  />
                  {errors.emergencyContactName && (
                    <p className="text-[11px] text-rose-400 mt-1">{errors.emergencyContactName}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Emergency Contact Phone
                  </label>
                  <input
                    type="text"
                    placeholder="+1 (555) 999-9999"
                    value={formData.emergencyContactPhone}
                    onChange={(e) => setFormData({ ...formData, emergencyContactPhone: e.target.value })}
                    className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] placeholder-zinc-500 focus:outline-none focus:border-white/50"
                  />
                  {errors.emergencyContactPhone && (
                    <p className="text-[11px] text-rose-400 mt-1">{errors.emergencyContactPhone}</p>
                  )}
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onCloseAddPatient}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-[#FFFFFF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold shadow-lg shadow-white/10 transition"
                >
                  Save Patient Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
