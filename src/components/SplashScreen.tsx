import { useEffect, useState } from 'react';
import { TRANSLATIONS } from '../puzzle/i18n';
import { Language } from '../puzzle/types';

interface SplashScreenProps {
  lang: Language;
  onFinish: () => void;
}

export function SplashScreen({ lang, onFinish }: SplashScreenProps) {
  const t = TRANSLATIONS[lang];
  const [progress, setProgress] = useState(18);

  useEffect(() => {
    const start = performance.now();
    const duration = 1050;
    let rafId = 0;

    const tick = (now: number) => {
      const ratio = Math.min(1, (now - start) / duration);
      setProgress(Math.round(18 + ratio * 82));
      if (ratio >= 1) {
        onFinish();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onFinish]);

  return (
    <div
      onClick={onFinish}
      className="relative flex h-dvh w-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#1D4ED8] via-[#172D7A] to-[#0B1538] px-6 cursor-pointer"
    >
      {/* Unified 3D Play Store App Icon Showcase */}
      <div className="relative flex flex-col items-center justify-center">
        <div className="h-28 w-28 sm:h-32 sm:w-32 overflow-hidden rounded-[28px] border-2 border-sky-300/60 shadow-[0_18px_45px_rgba(0,0,0,0.55)]">
          <img
            src="/pwa-512x512.png"
            alt="Nova Block"
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      {/* Nova Block Multi-color Arcade Wordmark */}
      <div className="mt-6 flex items-center justify-center gap-2 font-display text-4xl sm:text-5xl font-black tracking-tight drop-shadow-[0_4px_0_rgba(15,23,42,0.55)]">
        <div>
          <span className="text-yellow-300">N</span>
          <span className="text-sky-300">o</span>
          <span className="text-red-400">v</span>
          <span className="text-emerald-300">a</span>
        </div>
        <div>
          <span className="text-white">B</span>
          <span className="text-orange-300">l</span>
          <span className="text-purple-300">o</span>
          <span className="text-sky-300">c</span>
          <span className="text-yellow-300">k</span>
        </div>
      </div>

      {/* Smooth Loading Bar */}
      <div className="mt-5 w-56 sm:w-64">
        <div className="h-3 w-full overflow-hidden rounded-full border border-white/20 bg-[#0F172A]/70 p-0.5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-yellow-400 via-emerald-400 to-cyan-400 transition-transform duration-75 origin-left"
            style={{ transform: `scaleX(${progress / 100})` }}
          />
        </div>
        <p className="mt-2.5 text-center text-xs font-semibold tracking-wide text-blue-100/90 font-mono tabular-nums">
          {t.loadingText} {progress}%
        </p>
      </div>
    </div>
  );
}
