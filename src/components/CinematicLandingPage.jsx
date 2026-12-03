import { useState, useRef } from 'react';
import {
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Stethoscope,
  HeartPulse,
  Volume2,
  VolumeX,
  Lock,
  Cpu,
  Eye,
  EyeOff,
} from 'lucide-react';

const VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260314_131748_f2ca2a28-fed7-44c8-b9a9-bd9acdd5ec31.mp4';

export function CinematicLandingPage({ onOpenAuth, onQuickDemoLogin }) {
  const [isMuted, setIsMuted] = useState(true);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [cinemaMode, setCinemaMode] = useState(false); // Allows user to view the full video characters without UI clutter
  const videoRef = useRef(null);

  const toggleSound = () => {
    if (videoRef.current) {
      videoRef.current.muted = !videoRef.current.muted;
      setIsMuted(videoRef.current.muted);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#0B0B0C] text-[#FFFFFF] select-none">
      {/* Background Cinematic Video — High Visibility & Crisp Clarity for Characters */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <video
          ref={videoRef}
          src={VIDEO_URL}
          autoPlay
          loop
          muted={isMuted}
          playsInline
          onLoadedData={() => setVideoLoaded(true)}
          className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-1000 ${
            videoLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
          }`}
        />

        {/* Midnight black vignette: Keeps video vivid while anchoring midnight black contrast */}
        <div
          className={`absolute inset-0 transition-opacity duration-700 pointer-events-none ${
            cinemaMode
              ? 'opacity-10 bg-gradient-to-b from-[#0B0B0C]/30 to-[#0B0B0C]/45'
              : 'bg-gradient-to-b from-[#0B0B0C]/60 via-transparent to-[#0B0B0C]/80'
          }`}
        />
      </div>

      {/* Foreground Interactive Content — Full Width & Expansive Layout */}
      <div className="relative z-10 min-h-screen flex flex-col justify-between px-4 sm:px-8 md:px-12 lg:px-20 py-6 max-w-[1920px] mx-auto w-full">
        {/* Navigation Bar */}
        <header className="w-full flex items-center justify-between animate-fade-rise">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#FFFFFF] to-zinc-400 p-[1.5px] shadow-lg shadow-white/10">
              <div className="w-full h-full rounded-full bg-[#0B0B0C] flex items-center justify-center">
                <HeartPulse className="w-5 h-5 text-[#FFFFFF]" />
              </div>
            </div>
            <div className="flex flex-col">
              <span className="font-serif-display text-2xl sm:text-3xl tracking-wider font-semibold text-[#FFFFFF]">
                PulseCare<span className="text-xs align-super text-zinc-300 font-sans ml-0.5">®</span>
              </span>
              <span className="text-[10px] tracking-widest text-zinc-400 uppercase -mt-1 font-mono">
                Clinical OS
              </span>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-10 text-sm font-medium text-zinc-300 drop-shadow-md">
            <a href="#features" className="hover:text-[#FFFFFF] transition">Clinical AI</a>
            <a href="#providers" className="hover:text-[#FFFFFF] transition">Multi-Auth</a>
            <a href="#roles" className="hover:text-[#FFFFFF] transition">Doctor & Patient</a>
            <a href="#security" className="hover:text-[#FFFFFF] transition">HIPAA & RLS</a>
          </nav>

          <div className="flex items-center gap-3 sm:gap-4">
            {/* View Full Scene Toggle (Reveals background characters) */}
            <button
              onClick={() => setCinemaMode(!cinemaMode)}
              aria-label={cinemaMode ? 'Show Interface' : 'View Full Scene & Characters'}
              className="px-3 py-2 rounded-full liquid-glass text-xs text-zinc-200 hover:text-[#FFFFFF] transition flex items-center gap-1.5 cursor-pointer"
              title={cinemaMode ? 'Restore UI Controls' : 'Clear View to see Video Characters'}
            >
              {cinemaMode ? <Eye className="w-4 h-4 text-[#FFFFFF]" /> : <EyeOff className="w-4 h-4" />}
              <span className="hidden sm:inline">{cinemaMode ? 'Show UI' : 'View Scene'}</span>
            </button>

            {/* Ambient Sound Toggle */}
            <button
              onClick={toggleSound}
              aria-label={isMuted ? 'Unmute cinematic ambient audio' : 'Mute audio'}
              className="p-2.5 rounded-full liquid-glass text-zinc-300 hover:text-[#FFFFFF] transition cursor-pointer"
              title={isMuted ? 'Play Audio' : 'Mute Audio'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#FFFFFF]" />}
            </button>

            {/* Sign In Trigger */}
            <button
              onClick={() => onOpenAuth('login')}
              className="px-6 py-2 rounded-full text-sm font-medium liquid-glass text-zinc-200 hover:text-[#FFFFFF] transition cursor-pointer shadow-lg"
            >
              Sign In
            </button>
          </div>
        </header>

        {/* Center Hero Section — Widen Container for Maximum Legibility without obscuring characters */}
        <main
          className={`my-auto w-full max-w-6xl mx-auto text-center flex flex-col items-center py-6 transition-all duration-700 ${
            cinemaMode ? 'opacity-0 pointer-events-none translate-y-6' : 'opacity-100 translate-y-0'
          }`}
        >
          {/* Eyebrow badge */}
          <div className="inline-flex items-center gap-2 px-5 py-1.5 rounded-full liquid-glass text-xs font-semibold text-[#FFFFFF] mb-6 animate-fade-rise shadow-lg">
            <Sparkles className="w-3.5 h-3.5 text-[#FFFFFF]" />
            <span>Next-Generation Autonomous Healthcare Platform</span>
          </div>

          {/* Requested Hero Typography — Wide, crisp & elegant with text-shadow */}
          <h1 className="font-serif-display italic text-5xl sm:text-7xl md:text-8xl lg:text-9xl tracking-tight leading-[1.06] text-[#FFFFFF] animate-fade-rise drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)] max-w-5xl">
            Where dreams rise through the silence.
          </h1>

          {/* Subheading */}
          <p className="mt-5 text-base sm:text-lg md:text-xl text-zinc-200 max-w-3xl font-normal leading-relaxed animate-fade-rise-delay drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
            Unified physician workflow and empathetic patient care. Empowered by machine learning diagnostics,
            instant OTP authentication, and resilient clinical telemetry.
          </p>

          {/* Call to Action Buttons */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-rise-delay-2 w-full sm:w-auto">
            <button
              onClick={() => onOpenAuth('signup')}
              className="group w-full sm:w-auto px-9 py-4 rounded-full text-base font-semibold bg-[#FFFFFF] text-[#0B0B0C] hover:bg-zinc-200 transition flex items-center justify-center gap-3 cursor-pointer shadow-xl shadow-white/10"
            >
              <span>Begin Journey</span>
              <div className="w-7 h-7 rounded-full bg-[#0B0B0C]/10 text-[#0B0B0C] flex items-center justify-center group-hover:translate-x-1 transition-transform">
                <ArrowRight className="w-4 h-4" />
              </div>
            </button>

            <button
              onClick={() => onOpenAuth('login')}
              className="w-full sm:w-auto px-7 py-4 rounded-full text-sm font-medium text-zinc-200 hover:text-[#FFFFFF] transition flex items-center justify-center gap-2 bg-[#0B0B0C]/75 hover:bg-[#161618] border border-white/20 backdrop-blur-md shadow-xl cursor-pointer"
            >
              <Lock className="w-4 h-4 text-[#FFFFFF]" />
              <span>Sign In with Existing Account</span>
            </button>
          </div>

          {/* Quick Demo Shortcuts for instant testing */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-xs text-zinc-300 animate-fade-rise-delay-2 drop-shadow-md">
            <span>Instant Sandbox:</span>
            <button
              onClick={() => onQuickDemoLogin('doctor')}
              className="px-3.5 py-1.5 rounded-lg bg-[#0B0B0C]/80 hover:bg-[#FFFFFF] border border-white/25 text-[#FFFFFF] hover:text-[#0B0B0C] transition flex items-center gap-1.5 cursor-pointer backdrop-blur-sm"
            >
              <Stethoscope className="w-3.5 h-3.5" />
              <span>Doctor Portal</span>
            </button>
            <button
              onClick={() => onQuickDemoLogin('patient')}
              className="px-3.5 py-1.5 rounded-lg bg-[#0B0B0C]/80 hover:bg-[#FFFFFF] border border-white/25 text-[#FFFFFF] hover:text-[#0B0B0C] transition flex items-center gap-1.5 cursor-pointer backdrop-blur-sm"
            >
              <HeartPulse className="w-3.5 h-3.5" />
              <span>Patient Portal</span>
            </button>
          </div>
        </main>

        {/* Bottom Highlights & Feature Pills — Wide Grid with High Transparency */}
        <footer
          className={`w-full pt-6 border-t border-white/10 transition-all duration-700 ${
            cinemaMode ? 'opacity-0 pointer-events-none translate-y-6' : 'opacity-100 translate-y-0'
          }`}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-7xl mx-auto w-full">
            {/* Feature 1 */}
            <div className="liquid-glass bg-[#0B0B0C]/55 backdrop-blur-md rounded-2xl p-4 sm:p-5 flex items-start gap-4 border border-white/15 shadow-lg">
              <div className="w-10 h-10 rounded-xl bg-white/10 text-[#FFFFFF] border border-white/15 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[#FFFFFF]">Multi-Provider Auth</h2>
                <p className="text-xs text-zinc-300 mt-1">
                  Google OAuth, Email passwordless/passcode, and 2-step SMS OTP verification.
                </p>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="liquid-glass bg-[#0B0B0C]/55 backdrop-blur-md rounded-2xl p-4 sm:p-5 flex items-start gap-4 border border-white/15 shadow-lg">
              <div className="w-10 h-10 rounded-xl bg-white/10 text-[#FFFFFF] border border-white/15 flex items-center justify-center shrink-0">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[#FFFFFF]">Dual Role Isolation</h2>
                <p className="text-xs text-zinc-300 mt-1">
                  Doctor workspace with clinical notes & patient queue; Patient dashboard with self-scheduling.
                </p>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="liquid-glass bg-[#0B0B0C]/55 backdrop-blur-md rounded-2xl p-4 sm:p-5 flex items-start gap-4 border border-white/15 shadow-lg">
              <div className="w-10 h-10 rounded-xl bg-white/10 text-[#FFFFFF] border border-white/15 flex items-center justify-center shrink-0">
                <Cpu className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[#FFFFFF]">AI Diagnostic Engine</h2>
                <p className="text-xs text-zinc-300 mt-1">
                  FastAPI Python ML backend for triage risk, no-show prediction, and medical imaging.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 text-center text-xs text-zinc-400 flex flex-col sm:flex-row items-center justify-center gap-4 drop-shadow">
            <span>© 2026 PulseCare® Health Clinic Systems. All rights reserved.</span>
            <span className="hidden sm:inline">•</span>
            <span>Supabase Postgres RLS Enabled</span>
            <span className="hidden sm:inline">•</span>
            <span>FastAPI ML Engine Connected</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
