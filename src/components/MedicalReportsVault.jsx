import { useState } from 'react';
import {
  Upload,
  FileText,
  Image as ImageIcon,
  Sparkles,
  Trash2,
  ExternalLink,
  MapPin,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { useClinicStore } from '../store/useClinicStore';
import { analyzeMedicalReport } from '../lib/mlApi';

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function createSafePreviewUrl(file) {
  if (file.type.startsWith('image/')) {
    try {
      const rawUrl = await readFileAsDataUrl(file);
      const img = new window.Image();
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = rej;
        img.src = rawUrl;
      });
      const maxDim = 900;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return { previewDataUrl: canvas.toDataURL('image/jpeg', 0.72), isPersistedPreview: true };
    } catch {
      return { previewDataUrl: null, isPersistedPreview: false };
    }
  }

  if (file.type === 'application/pdf' && file.size <= 300 * 1024) {
    try {
      const dataUrl = await readFileAsDataUrl(file);
      return { previewDataUrl: dataUrl, isPersistedPreview: true };
    } catch {
      return { previewDataUrl: null, isPersistedPreview: false };
    }
  }

  return { previewDataUrl: null, isPersistedPreview: false };
}

const SPECIALTY_TO_BODY_PART = {
  Heart: 'heart',
  Surgery: 'surgery',
  Kidney: 'kidney',
  'Brain & Spine': 'brain',
  'Bones & Joints': 'bones',
  Lungs: 'lungs',
  'Liver & Gastro': 'liver',
  Eye: 'eye',
};

export function MedicalReportsVault({
  patientId = null,
  patientName = 'Patient',
  allowUpload = true,
  allowDelete = true,
  patientsList = null,
  onOpenHospitalMap = null,
  compact = false,
}) {
  const { uploadedReports, addUploadedReport, deleteUploadedReport } = useClinicStore();

  const [selectedFile, setSelectedFile] = useState(null);
  const [targetPatientId, setTargetPatientId] = useState(
    patientId || patientsList?.[0]?.id || 'pat-1'
  );
  const [docTypeOverride, setDocTypeOverride] = useState('auto');
  const [patientNote, setPatientNote] = useState('');
  const [runAiSummary, setRunAiSummary] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState('');
  const [previewReport, setPreviewReport] = useState(null);

  const visibleReports = patientId
    ? uploadedReports.filter((r) => r.patientId === patientId)
    : uploadedReports;

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile || isUploading) return;

    setIsUploading(true);
    setUploadFeedback('');

    const resolvedPatientId = patientId || targetPatientId;
    const matchedPatient = patientsList?.find((p) => p.id === resolvedPatientId);
    const resolvedPatientName = matchedPatient?.fullName || patientName;

    const [{ previewDataUrl }, aiAnalysis] = await Promise.all([
      createSafePreviewUrl(selectedFile),
      runAiSummary ? analyzeMedicalReport(selectedFile) : Promise.resolve(null),
    ]);

    const isPdf =
      selectedFile.type === 'application/pdf' ||
      selectedFile.name.toLowerCase().endsWith('.pdf');

    const fallbackTitle =
      selectedFile.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() ||
      'Medical Document';

    addUploadedReport({
      patientId: resolvedPatientId,
      patientName: resolvedPatientName,
      fileName: selectedFile.name,
      fileSizeKb: Math.max(1, Math.round(selectedFile.size / 1024)),
      mimeType: selectedFile.type || (isPdf ? 'application/pdf' : 'image/jpeg'),
      previewUrl: previewDataUrl,
      title: aiAnalysis?.title || fallbackTitle,
      documentType:
        docTypeOverride !== 'auto'
          ? docTypeOverride
          : aiAnalysis?.document_type || (isPdf ? 'Lab Report' : 'Radiology / Scan'),
      summary:
        aiAnalysis?.summary ||
        `Uploaded ${selectedFile.name} (${Math.max(1, Math.round(selectedFile.size / 1024))} KB) to patient EHR.`,
      keyFindings: aiAnalysis?.key_findings || [],
      recommendedSpecialty: aiAnalysis?.recommended_specialty || 'General Medicine',
      urgency: aiAnalysis?.urgency || 'Routine',
      aiEngine: aiAnalysis?.source || (runAiSummary ? 'local_fallback' : 'manual'),
      userNote: patientNote.trim(),
    });

    setSelectedFile(null);
    setPatientNote('');
    setDocTypeOverride('auto');
    setIsUploading(false);
    setUploadFeedback('Report saved to EHR and visible to your attending doctor.');
    setTimeout(() => setUploadFeedback(''), 3500);
  };

  return (
    <div className="space-y-4">
      {allowUpload && (
        <form
          onSubmit={handleUploadSubmit}
          className="p-5 rounded-2xl liquid-card border border-white/10 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-[#FFFFFF] flex items-center gap-2">
                <Upload className="w-4 h-4 text-[#FFFFFF]" />
                <span>Upload Medical Report, Lab Result, or Scan</span>
              </h4>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Supports JPEG, PNG, WebP images and PDF reports (saved to EHR for doctor review).
              </p>
            </div>
            <label className="flex items-center gap-2 text-[11px] text-zinc-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={runAiSummary}
                onChange={(e) => setRunAiSummary(e.target.checked)}
                className="accent-white"
              />
              <Sparkles className="w-3.5 h-3.5 text-[#FFFFFF]" />
              <span>Summarize with Gemini AI</span>
            </label>
          </div>

          {uploadFeedback && (
            <div className="p-3 rounded-xl bg-white/10 border border-white/25 text-xs text-[#FFFFFF] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{uploadFeedback}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {patientsList && !patientId && (
              <div>
                <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                  Assign to Patient
                </label>
                <select
                  value={targetPatientId}
                  onChange={(e) => setTargetPatientId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF] focus:outline-none focus:border-white/50"
                >
                  {patientsList.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                Document Category
              </label>
              <select
                value={docTypeOverride}
                onChange={(e) => setDocTypeOverride(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF] focus:outline-none focus:border-white/50"
              >
                <option value="auto">Auto-detect (AI / File type)</option>
                <option value="Lab Report">Lab / Blood Test Report</option>
                <option value="Radiology / Scan">X-Ray / MRI / CT / Ultrasound</option>
                <option value="Prescription">External Prescription</option>
                <option value="Discharge Summary">Hospital Discharge Summary</option>
              </select>
            </div>

            <div className={patientsList && !patientId ? 'sm:col-span-2' : ''}>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                Optional Note for Doctor
              </label>
              <input
                type="text"
                value={patientNote}
                onChange={(e) => setPatientNote(e.target.value)}
                placeholder="e.g., Fasting blood work done this morning, knee MRI from last week..."
                className="w-full px-3 py-2 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs text-[#FFFFFF] placeholder:text-zinc-500 focus:outline-none focus:border-white/50"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <label className="flex-1 border border-dashed border-white/25 hover:border-white/60 rounded-xl px-4 py-3 flex items-center gap-3 cursor-pointer bg-[#0B0B0C] transition">
              <input
                type="file"
                accept="image/*,.pdf,application/pdf"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="hidden"
              />
              <Upload className="w-4 h-4 text-[#FFFFFF] shrink-0" />
              <span className="text-xs text-zinc-300 truncate">
                {selectedFile
                  ? `${selectedFile.name} (${Math.max(1, Math.round(selectedFile.size / 1024))} KB)`
                  : 'Choose photo, scan, or PDF file...'}
              </span>
            </label>

            <button
              type="submit"
              disabled={!selectedFile || isUploading}
              className="px-5 py-3 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 disabled:opacity-45 text-[#0B0B0C] text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shrink-0"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{runAiSummary ? 'Analyzing & Saving...' : 'Saving...'}</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  <span>Save to Health Records</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Uploaded Reports List */}
      {visibleReports.length === 0 ? (
        !compact && (
          <div className="p-6 rounded-2xl bg-[#121214] border border-white/10 text-center text-xs text-zinc-500">
            No medical reports or scans uploaded yet.
          </div>
        )
      ) : (
        <div className="space-y-3">
          {visibleReports.map((rep) => {
            const isImage = rep.mimeType?.startsWith('image/');
            const mapBodyPart = SPECIALTY_TO_BODY_PART[rep.recommendedSpecialty];

            return (
              <div
                key={rep.id}
                className="p-4 rounded-2xl liquid-card border border-white/10 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#0B0B0C] border border-white/15 flex items-center justify-center text-[#FFFFFF] shrink-0">
                      {isImage ? <ImageIcon className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h5 className="text-sm font-bold text-[#FFFFFF] truncate">{rep.title}</h5>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/10 text-zinc-200 border border-white/15">
                          {rep.documentType}
                        </span>
                        {rep.urgency && rep.urgency !== 'Routine' && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                              rep.urgency === 'Emergency'
                                ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            }`}
                          >
                            {rep.urgency}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        {rep.patientName} • {rep.fileName} ({rep.fileSizeKb} KB) • {rep.uploadedAt}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {rep.previewUrl && (
                      <button
                        type="button"
                        onClick={() => setPreviewReport(rep)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#18181B] hover:bg-white/15 border border-white/15 text-[11px] font-semibold text-[#FFFFFF] flex items-center gap-1 transition cursor-pointer"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>View</span>
                      </button>
                    )}
                    {allowDelete && (
                      <button
                        type="button"
                        onClick={() => deleteUploadedReport(rep.id)}
                        className="p-1.5 rounded-lg bg-[#18181B] hover:bg-rose-500/20 border border-white/10 text-zinc-400 hover:text-rose-300 transition cursor-pointer"
                        title="Remove report"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {rep.summary && (
                  <p className="text-xs text-zinc-300 leading-relaxed bg-[#0B0B0C]/70 p-3 rounded-xl border border-white/10">
                    {rep.summary}
                  </p>
                )}

                {Array.isArray(rep.keyFindings) && rep.keyFindings.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {rep.keyFindings.map((finding, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-[#0B0B0C] border border-white/10 text-[11px] text-zinc-300"
                      >
                        • {finding}
                      </span>
                    ))}
                  </div>
                )}

                {rep.userNote && (
                  <p className="text-[11px] text-zinc-400 italic">Patient note: {rep.userNote}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px]">
                  <span className="text-zinc-400">
                    Suggested Specialty:{' '}
                    <strong className="text-[#FFFFFF]">{rep.recommendedSpecialty}</strong>
                  </span>

                  {onOpenHospitalMap && mapBodyPart && (
                    <button
                      type="button"
                      onClick={() => onOpenHospitalMap(mapBodyPart)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] font-semibold transition cursor-pointer"
                    >
                      <MapPin className="w-3 h-3" />
                      <span>Find {rep.recommendedSpecialty} Hospital</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      {previewReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl bg-[#121214] border border-white/15 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h4 className="text-sm font-bold text-[#FFFFFF]">{previewReport.title}</h4>
                <p className="text-[11px] text-zinc-400">{previewReport.fileName}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewReport(null)}
                className="px-3 py-1 rounded-lg bg-[#FFFFFF] text-[#0B0B0C] text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
            {previewReport.mimeType?.startsWith('image/') ? (
              <div className="bg-[#0B0B0C] rounded-xl p-2 flex items-center justify-center max-h-[70vh] overflow-hidden">
                <img
                  src={previewReport.previewUrl}
                  alt={previewReport.title}
                  className="max-h-[65vh] object-contain rounded-lg"
                />
              </div>
            ) : (
              <iframe
                title={previewReport.title}
                src={previewReport.previewUrl}
                className="w-full h-[65vh] rounded-xl bg-white"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
