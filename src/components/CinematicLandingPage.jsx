import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  HeartPulse,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react';
import TechText from './TechText';
import Topography from './Topography';
import { LanguageSwitcher } from './LanguageSwitcher';
import { useTranslation } from '../lib/useTranslation';

export function CinematicLandingPage({ onOpenAuth, onQuickDemoHospital }) {
  const [cinemaMode, setCinemaMode] = useState(false); // Allows user to view the interactive topography without UI clutter
  const { t } = useTranslation();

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
        <header className="w-full flex items-center justify-between animate-fade-rise relative z-30">
          {/* Top-Left Language Switcher (LAN) */}
          <LanguageSwitcher variant="glass" />

          <div className="flex items-center gap-3 sm:gap-4">
            {/* View Full Scene Toggle (Reveals background characters) */}
            <button
              onClick={() => setCinemaMode(!cinemaMode)}
              aria-label={cinemaMode ? t.landing.showUi : t.landing.viewScene}
              className="px-3 py-2 rounded-full liquid-glass text-xs text-zinc-200 hover:text-[#FFFFFF] transition flex items-center gap-1.5 cursor-pointer"
              title={cinemaMode ? t.landing.showUiTitle : t.landing.viewSceneTitle}
            >
              {cinemaMode ? <Eye className="w-4 h-4 text-[#FFFFFF]" /> : <EyeOff className="w-4 h-4" />}
              <span className="hidden sm:inline">{cinemaMode ? t.landing.showUi : t.landing.viewScene}</span>
            </button>

            {/* Sign In Trigger */}
            <button
              onClick={() => onOpenAuth('login')}
              className="px-6 py-2 rounded-full text-sm font-medium liquid-glass text-zinc-200 hover:text-[#FFFFFF] transition cursor-pointer shadow-lg"
            >
              {t.landing.signIn}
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
            {t.landing.subtitle}
          </p>

          {/* Call to Action Buttons */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-rise-delay-2 w-full sm:w-auto">
            <button
              onClick={() => onOpenAuth('signup')}
              className="group w-full sm:w-auto px-9 py-4 rounded-full text-base font-semibold bg-[#FFFFFF] text-[#0B0B0C] hover:bg-zinc-200 transition flex items-center justify-center gap-3 cursor-pointer shadow-xl shadow-white/10"
            >
              <span>{t.landing.beginJourney}</span>
              <div className="w-7 h-7 rounded-full bg-[#0B0B0C]/10 text-[#0B0B0C] flex items-center justify-center group-hover:translate-x-1 transition-transform">
                <ArrowRight className="w-4 h-4" />
              </div>
            </button>

            <button
              onClick={() => onOpenAuth('signup', 'hospital')}
              className="w-full sm:w-auto px-7 py-4 rounded-full text-sm font-semibold text-[#FFFFFF] transition flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 border border-white/25 backdrop-blur-md shadow-xl cursor-pointer"
            >
              <Building2 className="w-4 h-4 text-[#FFFFFF]" />
              <span>{t.landing.registerHospital}</span>
            </button>

            {onQuickDemoHospital && (
              <button
                onClick={onQuickDemoHospital}
                className="w-full sm:w-auto px-6 py-4 rounded-full text-sm font-semibold text-[#FFFFFF] transition flex items-center justify-center gap-2 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 backdrop-blur-md shadow-xl cursor-pointer"
              >
                <Building2 className="w-4 h-4 text-emerald-300" />
                <span>{t.landing.demoHospital}</span>
              </button>
            )}

            <button
              onClick={() => onOpenAuth('login')}
              className="w-full sm:w-auto px-7 py-4 rounded-full text-sm font-medium text-zinc-200 hover:text-[#FFFFFF] transition flex items-center justify-center gap-2 bg-[#0B0B0C]/75 hover:bg-[#161618] border border-white/20 backdrop-blur-md shadow-xl cursor-pointer"
            >
              <Lock className="w-4 h-4 text-[#FFFFFF]" />
              <span>{t.landing.signInExisting}</span>
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}
