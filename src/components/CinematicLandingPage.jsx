import { useState } from 'react';
import {
  ArrowRight,
  Stethoscope,
  HeartPulse,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react';
import TechText from './TechText';
import Topography from './Topography';

export function CinematicLandingPage({ onOpenAuth, onQuickDemoLogin }) {
  const [cinemaMode, setCinemaMode] = useState(false); // Allows user to view the interactive topography without UI clutter

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#0B0B0C] text-[#FFFFFF] select-none font-frontend">
      {/* Background Interactive White Topography */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <Topography color="#ffffff" />

        {/* Subtle midnight vignette for legibility */}
        <div
          className={`absolute inset-0 transition-opacity duration-700 pointer-events-none ${
            cinemaMode
              ? 'opacity-10 bg-gradient-to-b from-[#0B0B0C]/30 to-[#0B0B0C]/45'
              : 'bg-gradient-to-b from-[#0B0B0C]/55 via-transparent to-[#0B0B0C]/75'
          }`}
        />
      </div>

      {/* Foreground Interactive Content — Full Width & Expansive Layout */}
      <div className="relative z-10 min-h-screen flex flex-col justify-between px-4 sm:px-8 md:px-12 lg:px-20 py-6 max-w-[1920px] mx-auto w-full">
        {/* Navigation Bar */}
        <header className="w-full flex items-center justify-end animate-fade-rise">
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
          {/* Hero Brand Logo + Interactive TechText */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 w-full max-w-4xl animate-fade-rise drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)]">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-tr from-[#FFFFFF] to-zinc-400 p-[2px] shadow-xl shadow-white/15 shrink-0">
              <div className="w-full h-full rounded-full bg-[#0B0B0C] flex items-center justify-center">
                <HeartPulse className="w-8 h-8 sm:w-10 sm:h-10 text-[#FFFFFF]" />
              </div>
            </div>
            <div className="w-full max-w-2xl h-[120px] sm:h-[150px] md:h-[180px]">
              <TechText
                text="PulseCare"
                fontFamily="'Space Grotesk', sans-serif"
                fontWeight={700}
                fontSize={140}
                letterSpacing={-0.04}
                color="#FFFFFF"
                accentColor="#FFFFFF"
                intro="metrics"
              />
            </div>
          </div>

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
      </div>
    </div>
  );
}
