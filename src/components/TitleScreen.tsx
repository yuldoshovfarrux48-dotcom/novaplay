import { Crown, Flame, Info, Music, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { TRANSLATIONS } from '../puzzle/i18n';
import { GameMode, HighScores, Language } from '../puzzle/types';
import { BlockCell } from './BlockCell';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  lang: Language;
  musicOn: boolean;
  sfxOn: boolean;
  selectedMode: GameMode;
  highScores: HighScores;
  streakDays: number;
  onSelectMode: (mode: GameMode) => void;
  onStart: (mode?: GameMode) => void;
  onSelectLang: (lang: Language) => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onResetRecord: (mode: GameMode) => void;
  onResetStreak: () => void;
}

const LANG_OPTIONS: { code: Language; label: string }[] = [
  { code: 'ru', label: 'RU' },
  { code: 'en', label: 'EN' },
];

export function TitleScreen({
  lang,
  musicOn,
  sfxOn,
  selectedMode,
  highScores,
  streakDays,
  onSelectMode,
  onStart,
  onSelectLang,
  onToggleMusic,
  onToggleSfx,
  onResetRecord,
  onResetStreak,
}: TitleScreenProps) {
  const t = TRANSLATIONS[lang];
  const [showStreakInfo, setShowStreakInfo] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onStart]);

  return (
    <div className="relative flex h-dvh w-screen flex-col justify-between overflow-y-auto overflow-x-hidden px-3 pt-safe pb-safe sm:px-8">
      {/* Top Utility Header: Daily Streak + Language (RU/EN) + Music + SFX (always visible on phone, tablet, laptop & desktop) */}
      <header className="relative z-20 mx-auto flex w-full max-w-5xl items-center justify-between gap-1.5 sm:gap-2 pt-2">
        <div className="relative min-w-0 shrink-0">
          <button
            type="button"
            onClick={() => setShowStreakInfo((v) => !v)}
            aria-label={t.streakTooltip}
            className="flex h-9 sm:h-10 items-center gap-1 sm:gap-1.5 rounded-xl border border-amber-400/40 bg-[#131E3A]/85 px-2 sm:px-2.5 text-[11px] sm:text-xs font-bold text-amber-300 transition-colors hover:border-amber-300/70 cursor-pointer"
          >
            <Flame className="h-3.5 w-3.5 fill-amber-400 text-orange-400 shrink-0" />
            <span className="tabular-nums">{streakDays}</span>
            <span className="text-amber-100/90 whitespace-nowrap">{t.streakDaysLabel}</span>
            <Info className="h-3 w-3 text-amber-200/70 shrink-0" />
          </button>

          {showStreakInfo && (
            <div className="absolute left-0 top-11 sm:top-12 z-30 w-60 rounded-xl border border-amber-300/50 bg-[#0F172A]/95 p-3 text-left shadow-xl">
              <button
                type="button"
                onClick={() => setShowStreakInfo(false)}
                className="w-full text-left text-[11px] font-semibold leading-snug text-amber-100 cursor-pointer"
              >
                {t.streakTooltip}
              </button>
              {streakDays > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onResetStreak();
                    setShowStreakInfo(false);
                  }}
                  className="mt-2 inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-white/20 transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>{t.resetStreakBtn}</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="flex items-center rounded-xl border border-white/20 bg-[#131E3A]/80 p-0.5 sm:p-1">
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => onSelectLang(opt.code)}
                className={`h-8 px-2 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-bold tracking-wider transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                  lang === opt.code
                    ? 'bg-yellow-400 text-[#0F172A]'
                    : 'text-blue-100 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={t.musicLabel}
            title={t.musicLabel}
            className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border transition-colors duration-150 shrink-0 cursor-pointer ${
              musicOn
                ? 'border-yellow-400/50 bg-[#131E3A]/85 text-yellow-300'
                : 'border-white/20 bg-[#131E3A]/60 text-slate-400'
            }`}
          >
            <Music className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleSfx}
            aria-label={t.sfxLabel}
            title={t.sfxLabel}
            className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border transition-colors duration-150 shrink-0 cursor-pointer ${
              sfxOn
                ? 'border-sky-300/50 bg-[#131E3A]/85 text-sky-300'
                : 'border-white/20 bg-[#131E3A]/60 text-slate-400'
            }`}
          >
            {sfxOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Center Stage: Colorful Nova Block Title Lockup + 3 Mode Cards */}
      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center justify-center my-auto py-2">
        <div className="relative flex flex-col items-center">
          <Crown className="h-7 w-7 sm:h-8 sm:w-8 fill-yellow-400 text-yellow-200 drop-shadow-[0_2px_0_rgba(15,23,42,0.7)] mb-1" />
          <h1 className="font-display text-4xl sm:text-6xl font-black tracking-tight text-center drop-shadow-[0_5px_0_rgba(15,23,42,0.55)] flex items-center gap-2 sm:gap-3">
            <span>
              <span className="text-yellow-300">N</span>
              <span className="text-sky-300">o</span>
              <span className="text-red-400">v</span>
              <span className="text-emerald-300">a</span>
            </span>
            <span>
              <span className="text-white">B</span>
              <span className="text-orange-300">l</span>
              <span className="text-purple-300">o</span>
              <span className="text-sky-300">c</span>
              <span className="text-yellow-300">k</span>
            </span>
          </h1>
        </div>

        <p className="mt-2 max-w-lg text-center text-xs sm:text-sm font-medium text-blue-100/90">
          {t.tagline}
        </p>

        {/* 3 Mode Selection Cards */}
        <div className="mt-3 sm:mt-6 grid w-full grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3.5">
          {/* Mode 1: Adventure Levels */}
          <button
            type="button"
            onClick={() => onSelectMode('adventure')}
            onDoubleClick={() => onStart('adventure')}
            className={`flex flex-col justify-between rounded-2xl border-2 p-3 sm:p-4 text-left transition-all duration-150 cursor-pointer ${
              selectedMode === 'adventure'
                ? 'border-yellow-400 bg-[#131E3A] shadow-[0_8px_24px_rgba(0,0,0,0.35)]'
                : 'border-white/15 bg-[#131E3A]/75 hover:border-white/35'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-base sm:text-lg font-extrabold text-white">
                  {t.modeAdventureTitle}
                </h2>
                <p className="mt-0.5 sm:mt-1 text-xs leading-snug text-blue-100/80">
                  {t.modeAdventureDesc}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-[2px] shrink-0 pt-0.5">
                <div className="h-3.5 w-3.5"><BlockCell color="amber" compact /></div>
                <div className="h-3.5 w-3.5"><BlockCell color="rose" compact /></div>
                <div className="h-3.5 w-3.5"><BlockCell color="emerald" compact /></div>
                <div className="h-3.5 w-3.5"><BlockCell color="cyan" compact /></div>
              </div>
            </div>

            <div className="mt-2 sm:mt-2.5 flex items-center justify-between gap-2 text-xs font-mono font-bold tabular-nums text-yellow-300">
              <div className="flex items-center gap-2">
                <span>{t.levelLabel} {highScores.adventureLevel}</span>
                <span aria-hidden="true">·</span>
                <span>{highScores.adventure.toLocaleString()}</span>
              </div>
              {(highScores.adventure > 0 || highScores.adventureLevel > 1) && (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onResetRecord('adventure');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.stopPropagation();
                      onResetRecord('adventure');
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-blue-200 hover:bg-white/15 cursor-pointer"
                >
                  <RotateCcw className="h-2.5 w-2.5" />
                  <span>{t.resetLevelBtn}</span>
                </span>
              )}
            </div>
          </button>

          {/* Mode 2: Classic 8x8 */}
          <button
            type="button"
            onClick={() => onSelectMode('puzzle8x8')}
            onDoubleClick={() => onStart('puzzle8x8')}
            className={`flex flex-col justify-between rounded-2xl border-2 p-3.5 sm:p-4 text-left transition-all duration-150 cursor-pointer ${
              selectedMode === 'puzzle8x8'
                ? 'border-yellow-400 bg-[#131E3A] shadow-[0_8px_24px_rgba(0,0,0,0.35)]'
                : 'border-white/15 bg-[#131E3A]/75 hover:border-white/35'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-base sm:text-lg font-extrabold text-white">
                  {t.modePuzzleTitle}
                </h2>
                <p className="mt-1 text-xs leading-snug text-blue-100/80">
                  {t.modePuzzleDesc}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-[2px] shrink-0 pt-0.5">
                <div className="h-3 w-3"><BlockCell color="emerald" compact /></div>
                <div className="h-3 w-3"><BlockCell color="emerald" compact /></div>
                <div className="h-3 w-3"><BlockCell color={null} compact /></div>
                <div className="h-3 w-3"><BlockCell color="emerald" compact /></div>
                <div className="h-3 w-3"><BlockCell color="amber" compact /></div>
                <div className="h-3 w-3"><BlockCell color="amber" compact /></div>
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2 text-xs font-mono font-bold tabular-nums text-emerald-300">
              <div className="flex items-center gap-2">
                <span>{t.bestLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{highScores.puzzle8x8.toLocaleString()}</span>
              </div>
              {highScores.puzzle8x8 > 0 && (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onResetRecord('puzzle8x8');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.stopPropagation();
                      onResetRecord('puzzle8x8');
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-blue-200 hover:bg-white/15 cursor-pointer"
                >
                  <RotateCcw className="h-2.5 w-2.5" />
                  <span>{t.resetRecordBtn}</span>
                </span>
              )}
            </div>
          </button>

          {/* Mode 3: Classic Tetris */}
          <button
            type="button"
            onClick={() => onSelectMode('classic_tetris')}
            onDoubleClick={() => onStart('classic_tetris')}
            className={`flex flex-col justify-between rounded-2xl border-2 p-3.5 sm:p-4 text-left transition-all duration-150 cursor-pointer ${
              selectedMode === 'classic_tetris'
                ? 'border-yellow-400 bg-[#131E3A] shadow-[0_8px_24px_rgba(0,0,0,0.35)]'
                : 'border-white/15 bg-[#131E3A]/75 hover:border-white/35'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-base sm:text-lg font-extrabold text-white">
                  {t.modeTetrisTitle}
                </h2>
                <p className="mt-1 text-xs leading-snug text-blue-100/80">
                  {t.modeTetrisDesc}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-[2px] shrink-0 pt-0.5">
                <div className="h-3 w-3"><BlockCell color={null} compact /></div>
                <div className="h-3 w-3"><BlockCell color="cyan" compact /></div>
                <div className="h-3 w-3"><BlockCell color={null} compact /></div>
                <div className="h-3 w-3"><BlockCell color="cyan" compact /></div>
                <div className="h-3 w-3"><BlockCell color="cyan" compact /></div>
                <div className="h-3 w-3"><BlockCell color="cyan" compact /></div>
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2 text-xs font-mono font-bold tabular-nums text-sky-300">
              <div className="flex items-center gap-2">
                <span>{t.bestLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{highScores.classic_tetris.toLocaleString()}</span>
              </div>
              {highScores.classic_tetris > 0 && (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onResetRecord('classic_tetris');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.stopPropagation();
                      onResetRecord('classic_tetris');
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-blue-200 hover:bg-white/15 cursor-pointer"
                >
                  <RotateCcw className="h-2.5 w-2.5" />
                  <span>{t.resetRecordBtn}</span>
                </span>
              )}
            </div>
          </button>
        </div>

        {/* Play + Install Actions */}
        <div className="mt-3.5 sm:mt-7 flex w-full flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => onStart()}
            className="h-11 sm:h-14 w-full sm:w-auto sm:min-w-[240px] rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-8 font-display text-base sm:text-lg font-extrabold tracking-wide text-white shadow-lg hover:bg-emerald-400 active:translate-y-0.5 transition-all duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-300"
          >
            {t.startGame}
          </button>

          <PWAInstallButton lang={lang} />
        </div>
      </div>

      {/* Subtle Bottom Hint */}
      <footer className="relative z-10 flex flex-col items-center gap-1 pb-2 text-center">
        <p className="text-[11px] sm:text-xs text-blue-100/75">
          {selectedMode === 'classic_tetris' ? t.tetrisHintDesktop : t.puzzleHint}
        </p>
      </footer>
    </div>
  );
}
