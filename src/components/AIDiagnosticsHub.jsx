import { useState, useEffect } from 'react';
import {
  BrainCircuit,
  Cpu,
  Upload,
  Send,
  Sparkles,
  Server,
  RefreshCw,
  Eye,
  Activity,
  Calendar,
  ArrowLeft,
} from 'lucide-react';
import {
  checkMlBackendHealth,
  classifyTriage,
  analyzeMedicalImage,
  sendAssistantMessage,
} from '../lib/mlApi';

export const AIDiagnosticsHub = ({
  onScheduleConsultation,
  onBack,
  backLabel = 'Back to Dashboard',
}) => {
  // Backend Connection State
  const [backendStatus, setBackendStatus] = useState({ isOnline: false, checking: true });
  
  // Triage State
  const [triageInput, setTriageInput] = useState('');
  const [triageResult, setTriageResult] = useState(null);
  const [isTriaging, setIsTriaging] = useState(false);

  // Image Analysis State
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageResult, setImageResult] = useState(null);
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);

  // Assistant Chat State
  const [chatMessages, setChatMessages] = useState([
    {
      sender: 'assistant',
      text: 'Hello, I am the PulseCare Clinical AI Assistant. You can describe symptoms or ask questions about specialist departments, insurance coverage, or preparation for visits.',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);

  // Active Sub-Tab
  const [subTab, setSubTab] = useState('imaging'); // 'imaging' | 'triage' | 'assistant'

  const verifyBackend = async () => {
    setBackendStatus((prev) => ({ ...prev, checking: true }));
    const status = await checkMlBackendHealth();
    setBackendStatus({ isOnline: status.isOnline, checking: false, data: status.data });
  };

  useEffect(() => {
    let isMounted = true;
    checkMlBackendHealth().then((status) => {
      if (isMounted) {
        setBackendStatus({ isOnline: status.isOnline, checking: false, data: status.data });
      }
    });

    const interval = setInterval(() => {
      checkMlBackendHealth().then((status) => {
        if (isMounted) {
          setBackendStatus({ isOnline: status.isOnline, checking: false, data: status.data });
        }
      });
    }, 15000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Handle Triage
  const handleTriageSubmit = async (e) => {
    e.preventDefault();
    if (!triageInput.trim()) return;
    setIsTriaging(true);
    const res = await classifyTriage(triageInput);
    setTriageResult(res);
    setIsTriaging(false);
  };

  // Handle Image Upload
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      setImagePreview(URL.createObjectURL(file));
      setImageResult(null);
    }
  };

  const handleRunImageAnalysis = async () => {
    if (!selectedImage) return;
    setIsAnalyzingImage(true);
    const res = await analyzeMedicalImage(selectedImage);
    setImageResult(res);
    setIsAnalyzingImage(false);
  };

  // Generate Sample Canvas Image for quick testing
  const handleLoadSampleScan = (type) => {
    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');
    
    // Create synthetic medical radiograph pattern
    ctx.fillStyle = '#0a0a0f';
    ctx.fillRect(0, 0, 300, 300);

    if (type === 'chest_normal') {
      // Simulate symmetric lungs
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.ellipse(90, 150, 45, 90, 0, 0, Math.PI * 2);
      ctx.ellipse(210, 150, 45, 90, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Simulate unilateral opacity / pneumonia
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.ellipse(90, 150, 45, 90, 0, 0, Math.PI * 2);
      ctx.fill();

      // Right lung focal opacity
      ctx.fillStyle = '#666';
      ctx.beginPath();
      ctx.ellipse(210, 150, 45, 90, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Spine center
    ctx.fillStyle = '#444';
    ctx.fillRect(145, 40, 10, 220);

    canvas.toBlob((blob) => {
      const sampleFile = new File([blob], `${type}.jpg`, { type: 'image/jpeg' });
      setSelectedImage(sampleFile);
      setImagePreview(URL.createObjectURL(sampleFile));
      setImageResult(null);
    }, 'image/jpeg');
  };

  // Handle Assistant Message
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || isChatting) return;

    const userText = chatInput.trim();
    setChatMessages((prev) => [...prev, { sender: 'user', text: userText }]);
    setChatInput('');
    setIsChatting(true);

    const reply = await sendAssistantMessage(userText);
    setChatMessages((prev) => [
      ...prev,
      {
        sender: 'assistant',
        text: reply.response,
        suggestedDept: reply.suggested_department,
        urgency: reply.triage_urgency,
      },
    ]);
    setIsChatting(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Status Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-2xl bg-[#121214] border border-white/15 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#FFFFFF] flex items-center justify-center text-[#0B0B0C] font-bold shadow-lg shadow-white/10">
            <BrainCircuit className="w-6 h-6 text-[#0B0B0C] stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-[#FFFFFF] tracking-tight">
                PulseCare AI Clinical Intelligence Hub
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-white/10 text-[#FFFFFF] border border-white/20">
                Machine Learning
              </span>
            </div>
            <p className="text-xs text-zinc-400">
              Computer Vision Radiology Scanner • NLP Urgency Triage • Disease Risk Analytics
            </p>
          </div>
        </div>

        {/* Backend Connection Indicator & Back Navigation */}
        <div className="flex flex-wrap items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold shadow-md shadow-white/10 transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{backLabel}</span>
            </button>
          )}

          <div className="px-3.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-2 bg-[#0B0B0C] border-white/15 text-[#FFFFFF]">
            <Server className="w-3.5 h-3.5" />
            <span>
              {backendStatus.isOnline
                ? backendStatus.data?.gemini_ai_configured
                  ? 'FastAPI + Gemini AI: Connected (:8000)'
                  : 'Python FastAPI Server: Connected (:8000)'
                : 'Python Backend: Offline (Using Local Fallback)'}
            </span>
            <button
              onClick={verifyBackend}
              title="Ping Python Backend"
              className="p-1 hover:bg-white/10 rounded-lg text-zinc-400 hover:text-[#FFFFFF] transition"
            >
              <RefreshCw className={`w-3 h-3 ${backendStatus.checking ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Sub-Navigation */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-3">
        <button
          onClick={() => setSubTab('imaging')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            subTab === 'imaging'
              ? 'bg-[#FFFFFF] text-[#0B0B0C] shadow-md shadow-white/10'
              : 'bg-[#121214] text-zinc-400 hover:text-[#FFFFFF] border border-white/10'
          }`}
        >
          <Eye className="w-4 h-4" />
          <span>Medical Image & X-Ray Scanner</span>
        </button>

        <button
          onClick={() => setSubTab('triage')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            subTab === 'triage'
              ? 'bg-[#FFFFFF] text-[#0B0B0C] shadow-md shadow-white/10'
              : 'bg-[#121214] text-zinc-400 hover:text-[#FFFFFF] border border-white/10'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Patient Urgency Triage</span>
        </button>

        <button
          onClick={() => setSubTab('assistant')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            subTab === 'assistant'
              ? 'bg-[#FFFFFF] text-[#0B0B0C] shadow-md shadow-white/10'
              : 'bg-[#121214] text-zinc-400 hover:text-[#FFFFFF] border border-white/10'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>AI Health Assistant</span>
        </button>
      </div>

      {/* --- TAB 1: MEDICAL IMAGE & X-RAY SCANNER --- */}
      {subTab === 'imaging' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Upload & Controls */}
          <div className="lg:col-span-6 space-y-4">
            <div className="p-5 rounded-2xl bg-[#121214] border border-white/10 backdrop-blur-md space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#FFFFFF] flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[#FFFFFF]" />
                  Radiology & X-Ray Ingestion
                </h3>
                <span className="text-[11px] text-zinc-400">Pillow + Feature Density Engine</span>
              </div>

              {/* Upload Box */}
              <label className="border-2 border-dashed border-white/20 hover:border-white/60 rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition bg-[#0B0B0C] group">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
                <Upload className="w-8 h-8 text-[#FFFFFF] group-hover:scale-110 transition-transform mb-2" />
                <span className="text-xs font-semibold text-zinc-200">
                  Click to browse or drop an X-ray / CT / scan
                </span>
                <span className="text-[10px] text-zinc-500 mt-1">
                  Supports JPEG, PNG, DICOM exported images
                </span>
              </label>

              {/* Quick Sample Presets */}
              <div>
                <span className="text-xs text-zinc-400 font-medium block mb-2">
                  Or test immediately with synthetic presets:
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleLoadSampleScan('chest_normal')}
                    className="flex-1 py-1.5 px-3 rounded-lg bg-[#18181B] hover:bg-white/15 text-[11px] font-semibold text-zinc-200 border border-white/10 transition"
                  >
                    Sample: Clear Lungs
                  </button>
                  <button
                    onClick={() => handleLoadSampleScan('chest_infiltrate')}
                    className="flex-1 py-1.5 px-3 rounded-lg bg-[#18181B] hover:bg-white/15 text-[11px] font-semibold text-zinc-200 border border-white/10 transition"
                  >
                    Sample: Focal Infiltrate
                  </button>
                </div>
              </div>

              {/* Run Scan Button */}
              {imagePreview && (
                <button
                  onClick={handleRunImageAnalysis}
                  disabled={isAnalyzingImage}
                  className="w-full py-2.5 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold shadow-lg shadow-white/10 transition flex items-center justify-center gap-2"
                >
                  <Cpu className="w-4 h-4" />
                  <span>{isAnalyzingImage ? 'Analyzing Image Density...' : 'Run Machine Learning Scanner'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Image Preview & Diagnostic Output */}
          <div className="lg:col-span-6 space-y-4">
            <div className="p-5 rounded-2xl bg-[#121214] border border-white/10 backdrop-blur-md space-y-4 min-h-[320px] flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#FFFFFF] mb-3 flex items-center gap-2">
                  <BrainCircuit className="w-4 h-4 text-[#FFFFFF]" />
                  AI Radiologic Evaluation
                </h3>

                {imagePreview ? (
                  <div className="space-y-4">
                    <div className="relative w-full h-48 rounded-xl overflow-hidden bg-[#0B0B0C] flex items-center justify-center border border-white/10">
                      <img
                        src={imagePreview}
                        alt="Medical Scan"
                        className="max-h-full max-w-full object-contain"
                      />
                      <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-[#0B0B0C]/85 border border-white/10 text-[10px] text-zinc-200 font-mono">
                        {selectedImage?.name}
                      </div>
                    </div>

                    {/* Result Card */}
                    {imageResult ? (
                      <div className="p-4 rounded-xl bg-[#0B0B0C] border border-white/15 space-y-3 animate-in fade-in duration-150">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-[10px] text-zinc-500 uppercase font-semibold block">Primary Finding</span>
                            <span className="text-sm font-bold text-[#FFFFFF]">{imageResult.primary_finding}</span>
                          </div>
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                            imageResult.status === 'Normal Scan'
                              ? 'bg-[#FFFFFF] text-[#0B0B0C] border-[#FFFFFF]'
                              : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                          }`}>
                            {imageResult.status}
                          </span>
                        </div>

                        {/* Confidence Bar */}
                        <div>
                          <div className="flex justify-between text-xs text-zinc-400 mb-1">
                            <span>Diagnostic Confidence</span>
                            <span className="font-bold text-[#FFFFFF]">{imageResult.confidence_percentage}%</span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className="h-full bg-[#FFFFFF] rounded-full transition-all duration-500"
                              style={{ width: `${imageResult.confidence_percentage}%` }}
                            />
                          </div>
                        </div>

                        <p className="text-xs text-zinc-300 leading-relaxed bg-[#141416] p-3 rounded-lg border border-white/10">
                          {imageResult.clinical_notes}
                        </p>

                        {imageResult.radiologic_telemetry && (
                          <div className="grid grid-cols-2 gap-2 text-[11px] text-zinc-400 border-t border-white/10 pt-2">
                            <span>Density Mean: <strong className="text-[#FFFFFF]">{imageResult.radiologic_telemetry.mean_density}</strong></span>
                            <span>Contrast Variance: <strong className="text-[#FFFFFF]">{imageResult.radiologic_telemetry.contrast_variance}</strong></span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-6 text-xs text-zinc-500">
                        Click "Run Machine Learning Scanner" to evaluate this scan.
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="h-64 flex flex-col items-center justify-center text-zinc-500 text-xs text-center border border-dashed border-white/15 rounded-xl p-4">
                    <Eye className="w-8 h-8 text-zinc-600 mb-2" />
                    <span>No medical scan selected yet.</span>
                    <span className="text-[11px] text-zinc-600 mt-1">
                      Upload an X-ray or click a sample preset above to see ML in action.
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- TAB 2: PATIENT TRIAGE CLASSIFIER --- */}
      {subTab === 'triage' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-4">
            <div className="p-5 rounded-2xl bg-[#121214] border border-white/10 backdrop-blur-md space-y-4">
              <h3 className="text-sm font-bold text-[#FFFFFF] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#FFFFFF]" />
                NLP Patient Urgency Triage
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Classifies incoming chief complaints to prioritize clinic queues and route to the correct specialist department.
              </p>

              <form onSubmit={handleTriageSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Enter Patient Chief Complaint & Symptoms:
                  </label>
                  <textarea
                    rows={4}
                    placeholder="e.g., Acute crushing chest pain radiating to left shoulder, diaphoresis, shortness of breath..."
                    value={triageInput}
                    onChange={(e) => setTriageInput(e.target.value)}
                    className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs p-3 text-[#FFFFFF] placeholder:text-zinc-500 focus:outline-none focus:border-white/50"
                  />
                </div>

                <div className="flex flex-wrap gap-2 text-[11px]">
                  <span className="text-zinc-500">Quick tests:</span>
                  <button
                    type="button"
                    onClick={() => setTriageInput("Crushing chest pain radiating to left arm and shortness of breath")}
                    className="text-[#FFFFFF] hover:underline"
                  >
                    Cardiac Emergency
                  </button>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => setTriageInput("Severe migraine with visual aura and photophobia for 24 hours")}
                    className="text-[#FFFFFF] hover:underline"
                  >
                    Urgent Migraine
                  </button>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => setTriageInput("Annual cholesterol review and blood pressure medication refill")}
                    className="text-[#FFFFFF] hover:underline"
                  >
                    Routine Refill
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isTriaging}
                  className="w-full py-2.5 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold shadow-lg shadow-white/10 transition flex items-center justify-center gap-2"
                >
                  <Cpu className="w-4 h-4" />
                  <span>{isTriaging ? 'Classifying Urgency...' : 'Classify Urgency & Route Specialist'}</span>
                </button>
              </form>
            </div>
          </div>

          {/* Triage Output */}
          <div className="lg:col-span-6">
            <div className="p-5 rounded-2xl bg-[#121214] border border-white/10 backdrop-blur-md h-full flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#FFFFFF] mb-4 flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-[#FFFFFF]" />
                  Triage Decision Protocol
                </h3>

                {triageResult ? (
                  <div className="space-y-4 animate-in fade-in duration-150">
                    <div className="flex items-center justify-between p-4 rounded-xl bg-[#0B0B0C] border border-white/15">
                      <div>
                        <span className="text-[10px] text-zinc-500 uppercase font-semibold block">Assigned Urgency Level</span>
                        <span className="text-lg font-extrabold text-[#FFFFFF]">{triageResult.urgency_level}</span>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase border ${
                        triageResult.urgency_level === 'Emergency'
                          ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                          : triageResult.urgency_level === 'Urgent'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          : 'bg-[#FFFFFF] text-[#0B0B0C] border-[#FFFFFF]'
                      }`}>
                        {triageResult.urgency_level}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#0B0B0C] border border-white/10 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Recommended Department:</span>
                        <span className="font-bold text-[#FFFFFF]">{triageResult.recommended_department}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Classifier Confidence:</span>
                        <span className="font-bold text-[#FFFFFF]">{triageResult.confidence_score}%</span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#0B0B0C] border border-white/10">
                      <span className="text-[11px] font-semibold text-zinc-300 block mb-1">Action Protocol:</span>
                      <p className="text-xs text-zinc-300 leading-relaxed font-medium mb-3">
                        {triageResult.action_plan}
                      </p>
                      {onScheduleConsultation && (
                        <button
                          type="button"
                          onClick={onScheduleConsultation}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-semibold shadow-md transition"
                        >
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Schedule Priority Encounter</span>
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="py-16 text-center text-zinc-500 text-xs">
                    Submit symptoms on the left to run the Machine Learning triage classifier.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- TAB 3: AI CLINICAL HEALTH ASSISTANT --- */}
      {subTab === 'assistant' && (
        <div className="max-w-3xl mx-auto rounded-2xl bg-[#121214] border border-white/10 backdrop-blur-md overflow-hidden flex flex-col h-[520px]">
          <div className="p-4 border-b border-white/10 bg-[#0B0B0C] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#FFFFFF]" />
              <h3 className="text-xs font-bold text-[#FFFFFF] uppercase tracking-wider">
                PulseCare Virtual Clinical Assistant
              </h3>
            </div>
            <span className="text-[11px] text-zinc-200 font-semibold flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#FFFFFF] animate-pulse" />
              NLP Engine Active
            </span>
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-3">
            {chatMessages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-md p-3.5 rounded-2xl text-xs leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-[#FFFFFF] text-[#0B0B0C] font-medium rounded-br-none'
                      : 'bg-[#0B0B0C] border border-white/15 text-zinc-200 rounded-bl-none shadow-md'
                  }`}
                >
                  <p>{msg.text}</p>
                  {msg.suggestedDept && (
                    <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between text-[11px]">
                      <span className="text-[#FFFFFF] font-semibold">Specialist: {msg.suggestedDept}</span>
                      <span className="text-zinc-400">Urgency: {msg.urgency}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleSendMessage} className="p-3 border-t border-white/10 bg-[#0B0B0C] flex gap-2">
            <input
              type="text"
              placeholder="Ask about symptoms, specialists, clinic hours, or fees..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="flex-1 rounded-xl bg-[#141416] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] placeholder:text-zinc-500 focus:outline-none focus:border-white/50"
            />
            <button
              type="submit"
              disabled={isChatting}
              className="px-4 py-2 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold shadow-md shadow-white/10 transition flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
