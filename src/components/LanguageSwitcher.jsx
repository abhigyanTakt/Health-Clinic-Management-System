import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Globe } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../lib/i18n';
import { useTranslation } from '../lib/useTranslation';
import SpecularButton from './SpecularButton';
import OptionWheel from './OptionWheel';

export function LanguageSwitcher({ variant = 'compact', className = '' }) {
  const { language, setLanguage, t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const activeIndex = useMemo(() => {
    const idx = SUPPORTED_LANGUAGES.findIndex((item) => item.code === language);
    return idx >= 0 ? idx : 0;
  }, [language]);

  const activeLang = SUPPORTED_LANGUAGES[activeIndex];

  const wheelItems = useMemo(
    () =>
      SUPPORTED_LANGUAGES.map((item) =>
        item.nativeLabel !== item.label ? `${item.nativeLabel} · ${item.label}` : item.label
      ),
    []
  );

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <div ref={containerRef} className={`relative inline-block text-left ${className}`}>
      <SpecularButton
        size="xs"
        radius={variant === 'glass' ? 999 : 12}
        tint="#ffffff"
        tintOpacity={variant === 'glass' ? 0.06 : 0.08}
        blur={variant === 'glass' ? 16 : 10}
        textColor="#ffffff"
        lineColor="#ffffff"
        baseColor="#52525b"
        idleIntensity={0.42}
        intensity={1}
        thickness={1.2}
        glow={1}
        followMouse={true}
        autoAnimate={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={t.lan.ariaLabel}
        title={`${t.lan.menuTitle}: ${activeLang.label}`}
      >
        <Globe className="w-3.5 h-3.5 text-zinc-200 shrink-0" />
        <span className="tracking-wider font-bold text-[#FFFFFF]">{t.lan.buttonLabel}</span>
        <span className="px-1.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-mono font-bold text-zinc-100 leading-none">
          {activeLang.shortCode}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-zinc-300 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#FFFFFF]' : ''
          }`}
        />
      </SpecularButton>

      {isOpen && (
        <div className="absolute left-0 mt-3 w-72 rounded-2xl bg-[#0D0D0F]/95 backdrop-blur-2xl border border-white/15 shadow-2xl shadow-black/85 overflow-hidden z-50">
          <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              {t.lan.menuTitle}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-white/10 border border-white/15 text-[10px] font-mono font-bold text-zinc-200">
              {activeLang.shortCode} · {activeLang.label}
            </span>
          </div>

          <div className="relative h-56 w-full">
            {/* Active center selection highlight band */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-3 top-1/2 -translate-y-1/2 h-10 rounded-xl bg-white/[0.07] border border-white/15"
            />
            <OptionWheel
              items={wheelItems}
              defaultSelected={activeIndex}
              onChange={(idx) => {
                const chosen = SUPPORTED_LANGUAGES[idx];
                if (chosen) setLanguage(chosen.code);
              }}
              onConfirm={() => setIsOpen(false)}
              side="left"
              fontSize={1.05}
              spacing={2.15}
              curve={0.85}
              tilt={7}
              blur={1.2}
              fade={0.28}
              minOpacity={0.22}
              smoothing={180}
              inset={24}
              textColor="#8e8e93"
              activeColor="#ffffff"
              ariaLabel={t.lan.menuTitle}
            />
          </div>

          <div className="px-3.5 py-2 border-t border-white/10 flex items-center justify-between text-[10px] text-zinc-400">
            <span>Scroll, drag, or click</span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-zinc-100 font-semibold transition cursor-pointer"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
