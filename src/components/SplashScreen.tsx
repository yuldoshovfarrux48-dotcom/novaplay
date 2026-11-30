import { useEffect, useState } from 'react';
import { TRANSLATIONS } from '../puzzle/i18n';
import { Language } from '../puzzle/types';
import { BlockCell } from './BlockCell';

interface SplashScreenProps {
  lang: Language;
  onFinish: () => void;
}

export function SplashScreen({ lang, onFinish }: SplashScreenProps) {
  const t = TRANSLATIONS[lang];
  const [progress, setProgress] = useState(12);

  useEffect(() => {
    const start = performance.now();
    const duration = 1350;
    let rafId = 0;

    const tick = (now: number) => {
      const ratio = Math.min(1, (now - start) / duration);
      setProgress(Math.round(12 + ratio * 88));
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
      className="relative flex h-dvh w-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#2563EB] via-[#1D4ED8] to-[#172554] px-6 cursor-pointer"
    >
      {/* Rotating 3x3 Square Puzzle Cube Loader matching the unified NovaPlay App Icon */}
      <div className="relative flex items-center justify-center">
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#131E3A]/75 p-3 shadow-2xl animate-puzzle-spin border border-white/20">
          <div className="h-7 w-7 sm:h-8 sm:w-8"><BlockCell color="amber" /></div>
          <div className="h-7 w-7 sm:h-8 sm:w-8"><BlockCell color="amber" /></div>
          <div className="h-7 w-7 sm:h-8 sm:w-8"><BlockCell color="cyan" /></div>
          <div className="h-7 w-7 sm:h-8 sm:w-8"><BlockCell color="amber" /></div>
          <div className="h-7 w-7 sm:h-8 sm:w-8"><BlockCell color="emerald" /></div>
          <div className="h-7 w-7 sm:h-8 sm:w-8"><BlockCell color="cyan" /></div>
          <div className="h-7 w-7 sm:h-8 sm:w-8"><BlockCell color="rose" /></div>
          <div className="h-7 w-7 sm:h-8 sm:w-8"><BlockCell color="emerald" /></div>
          <div className="h-7 w-7 sm:h-8 sm:w-8"><BlockCell color="violet" /></div>
        </div>
      </div>

      {/* NovaPlay Multi-color Arcade Wordmark */}
      <div className="mt-7 flex items-center justify-center font-display text-4xl sm:text-5xl font-black tracking-tight drop-shadow-[0_4px_0_rgba(15,23,42,0.5)]">
        <span className="text-yellow-300">N</span>
        <span className="text-sky-300">o</span>
        <span className="text-red-400">v</span>
        <span className="text-emerald-300">a</span>
        <span className="text-white">P</span>
        <span className="text-orange-300">l</span>
        <span className="text-purple-300">a</span>
        <span className="text-yellow-300">y</span>
      </div>

      {/* Smooth Loading Bar */}
      <div className="mt-6 w-56 sm:w-64">
        <div className="h-3 w-full overflow-hidden rounded-full border border-white/20 bg-[#0F172A]/60 p-0.5">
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
