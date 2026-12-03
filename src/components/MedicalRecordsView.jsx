import { useState } from 'react';
import {
  FileText,
  Plus,
  Pill,
  Activity,
  Heart,
  Thermometer,
  Wind,
  Calendar,
  X,
  Printer,
  CheckCircle2,
} from 'lucide-react';
import { useClinicStore } from '../store/useClinicStore';
import { prescriptionSchema } from '../lib/validations';

export const MedicalRecordsView = ({ isOpenAddRecord, onCloseAddRecord }) => {
  const { medicalRecords, patients, doctors, addMedicalRecord, searchQuery } = useClinicStore();

  const [formData, setFormData] = useState({
    patientId: patients[0]?.id || '',
    doctorId: doctors[0]?.id || '',
    diagnosis: '',
    symptoms: '',
    bp: '120/80 mmHg',
    heartRate: '72 bpm',
    temperature: '98.6 °F',
    spo2: '99%',
    medicines: '',
    notes: '',
  });
  const [errors, setErrors] = useState({});

  const filteredRecords = medicalRecords.filter((rec) => {
    const patient = patients.find((p) => p.id === rec.patientId);
    const doctor = doctors.find((d) => d.id === rec.doctorId);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const patientMatch = patient?.fullName.toLowerCase().includes(q);
      const doctorMatch = doctor?.fullName.toLowerCase().includes(q);
      const diagMatch = rec.diagnosis.toLowerCase().includes(q);
      if (!patientMatch && !doctorMatch && !diagMatch) return false;
    }
    return true;
  });

  const handleRecordSubmit = (e) => {
    e.preventDefault();
    const result = prescriptionSchema.safeParse(formData);

    if (!result.success) {
      const formattedErrors = {};
      result.error.errors.forEach((err) => {
        formattedErrors[err.path[0]] = err.message;
      });
      setErrors(formattedErrors);
      return;
    }

    setErrors({});
    addMedicalRecord(formData);
    onCloseAddRecord();
    setFormData({
      patientId: patients[0]?.id || '',
      doctorId: doctors[0]?.id || '',
      diagnosis: '',
      symptoms: '',
      bp: '120/80 mmHg',
      heartRate: '72 bpm',
      temperature: '98.6 °F',
      spo2: '99%',
      medicines: '',
      notes: '',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#FFFFFF] tracking-tight flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#FFFFFF]" />
            Clinical Records & Digital Prescriptions
          </h2>
          <p className="text-xs text-zinc-400">
            Diagnosis tracking, patient vitals monitoring, and authorized pharmaceutical prescriptions
          </p>
        </div>

        <button
          onClick={() => onCloseAddRecord()}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-semibold shadow-md shadow-white/10 transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Write Prescription</span>
        </button>
      </div>

      {/* Records List */}
      <div className="space-y-4">
        {filteredRecords.length === 0 ? (
          <div className="py-16 text-center text-zinc-500 text-sm bg-[#121214] rounded-2xl border border-white/10">
            No clinical records found.
          </div>
        ) : (
          filteredRecords.map((rec) => {
            const patient = patients.find((p) => p.id === rec.patientId);
            const doctor = doctors.find((d) => d.id === rec.doctorId);

            return (
              <div
                key={rec.id}
                className="rounded-2xl bg-[#121214] border border-white/10 p-5 hover:border-white/30 hover:bg-[#18181B] transition-all duration-300 backdrop-blur-md shadow-lg space-y-4"
              >
                {/* Header row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#FFFFFF] text-[#0B0B0C] flex items-center justify-center font-bold">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-[#FFFFFF] text-base">
                        {rec.diagnosis}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-zinc-400">
                        <span className="text-[#FFFFFF] font-medium">
                          Patient: {patient?.fullName || 'Patient'}
                        </span>
                        <span>•</span>
                        <span>Attending: {doctor?.fullName || 'Physician'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-zinc-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                      {rec.date}
                    </span>
                    <button
                      onClick={() => window.print()}
                      className="p-1.5 rounded-lg bg-[#18181B] hover:bg-white/15 text-zinc-300 hover:text-[#FFFFFF] border border-white/10 transition"
                      title="Print Prescription Slip"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Symptoms */}
                <div>
                  <h4 className="text-xs font-semibold text-zinc-300 mb-1">Chief Symptoms & Presentation:</h4>
                  <p className="text-xs text-zinc-400 leading-relaxed">{rec.symptoms}</p>
                </div>

                {/* Vitals Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-2.5 rounded-xl bg-[#0B0B0C] border border-white/10 flex items-center gap-2.5">
                    <Activity className="w-4 h-4 text-[#FFFFFF] shrink-0" />
                    <div>
                      <span className="text-[10px] text-zinc-500 uppercase block">Blood Pressure</span>
                      <span className="text-xs font-bold text-[#FFFFFF]">{rec.vitals?.bp || '120/80'}</span>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#0B0B0C] border border-white/10 flex items-center gap-2.5">
                    <Heart className="w-4 h-4 text-[#FFFFFF] shrink-0" />
                    <div>
                      <span className="text-[10px] text-zinc-500 uppercase block">Heart Rate</span>
                      <span className="text-xs font-bold text-[#FFFFFF]">{rec.vitals?.heartRate || '72 bpm'}</span>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#0B0B0C] border border-white/10 flex items-center gap-2.5">
                    <Thermometer className="w-4 h-4 text-[#FFFFFF] shrink-0" />
                    <div>
                      <span className="text-[10px] text-zinc-500 uppercase block">Temperature</span>
                      <span className="text-xs font-bold text-[#FFFFFF]">{rec.vitals?.temperature || '98.6 °F'}</span>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#0B0B0C] border border-white/10 flex items-center gap-2.5">
                    <Wind className="w-4 h-4 text-[#FFFFFF] shrink-0" />
                    <div>
                      <span className="text-[10px] text-zinc-500 uppercase block">Oxygen SpO2</span>
                      <span className="text-xs font-bold text-[#FFFFFF]">{rec.vitals?.spo2 || '99%'}</span>
                    </div>
                  </div>
                </div>

                {/* Prescribed Medications */}
                <div className="p-3.5 rounded-xl bg-[#0B0B0C] border border-white/10 space-y-2">
                  <h4 className="text-xs font-bold text-[#FFFFFF] flex items-center gap-1.5">
                    <Pill className="w-3.5 h-3.5" />
                    Prescribed Medication & Regimen:
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {Array.isArray(rec.prescriptions) && rec.prescriptions.map((med, i) => (
                      <div key={i} className="p-2 rounded-lg bg-[#141416] border border-white/10 flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#FFFFFF] mt-0.5 shrink-0" />
                        <div>
                          <span className="font-semibold text-[#FFFFFF]">{med.name}</span>
                          <span className="text-zinc-400 block text-[11px]">
                            {med.dosage} • {med.frequency} • {med.duration}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {rec.notes && (
                  <p className="text-[11px] text-zinc-500 italic">
                    Physician Advice: {rec.notes}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Add Record / Prescription Modal */}
      {isOpenAddRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-2xl bg-[#121214] border border-white/15 shadow-2xl p-6 relative">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <h3 className="text-base font-bold text-[#FFFFFF] flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#FFFFFF]" />
                Issue Prescription & EHR Note
              </h3>
              <button onClick={onCloseAddRecord} className="text-zinc-400 hover:text-[#FFFFFF] p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordSubmit} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Patient</label>
                  <select
                    value={formData.patientId}
                    onChange={(e) => setFormData({ ...formData, patientId: e.target.value })}
                    className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] focus:outline-none focus:border-white/50"
                  >
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName} ({p.bloodGroup})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Physician</label>
                  <select
                    value={formData.doctorId}
                    onChange={(e) => setFormData({ ...formData, doctorId: e.target.value })}
                    className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] focus:outline-none focus:border-white/50"
                  >
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.fullName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Diagnosis</label>
                <input
                  type="text"
                  placeholder="e.g. Acute Bronchitis, Hypertension Stage 1"
                  value={formData.diagnosis}
                  onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
                  className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] placeholder:text-zinc-500 focus:outline-none focus:border-white/50"
                />
                {errors.diagnosis && <p className="text-[11px] text-rose-400 mt-1">{errors.diagnosis}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Symptoms</label>
                <input
                  type="text"
                  placeholder="e.g. Persistent cough for 4 days, mild fatigue"
                  value={formData.symptoms}
                  onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })}
                  className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] placeholder:text-zinc-500 focus:outline-none focus:border-white/50"
                />
                {errors.symptoms && <p className="text-[11px] text-rose-400 mt-1">{errors.symptoms}</p>}
              </div>

              {/* Vitals Inputs */}
              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="block text-[10px] text-zinc-400 mb-1">Blood Pressure</label>
                  <input
                    type="text"
                    value={formData.bp}
                    onChange={(e) => setFormData({ ...formData, bp: e.target.value })}
                    className="w-full rounded-lg bg-[#0B0B0C] border border-white/15 text-xs px-2 py-1 text-[#FFFFFF]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-zinc-400 mb-1">Heart Rate</label>
                  <input
                    type="text"
                    value={formData.heartRate}
                    onChange={(e) => setFormData({ ...formData, heartRate: e.target.value })}
                    className="w-full rounded-lg bg-[#0B0B0C] border border-white/15 text-xs px-2 py-1 text-[#FFFFFF]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-zinc-400 mb-1">Temp</label>
                  <input
                    type="text"
                    value={formData.temperature}
                    onChange={(e) => setFormData({ ...formData, temperature: e.target.value })}
                    className="w-full rounded-lg bg-[#0B0B0C] border border-white/15 text-xs px-2 py-1 text-[#FFFFFF]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-zinc-400 mb-1">SpO2</label>
                  <input
                    type="text"
                    value={formData.spo2}
                    onChange={(e) => setFormData({ ...formData, spo2: e.target.value })}
                    className="w-full rounded-lg bg-[#0B0B0C] border border-white/15 text-xs px-2 py-1 text-[#FFFFFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Prescription & Medications
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Amoxicillin 500mg (1 tablet 3x daily with meals for 7 days)"
                  value={formData.medicines}
                  onChange={(e) => setFormData({ ...formData, medicines: e.target.value })}
                  className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] placeholder:text-zinc-500 focus:outline-none focus:border-white/50"
                />
                {errors.medicines && <p className="text-[11px] text-rose-400 mt-1">{errors.medicines}</p>}
              </div>

              <div className="pt-3 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onCloseAddRecord}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-[#FFFFFF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold shadow-lg shadow-white/10 transition"
                >
                  Save & Publish Prescription
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
