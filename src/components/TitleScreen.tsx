import { Crown, Music, Volume2, VolumeX } from 'lucide-react';
import { useEffect } from 'react';
import { TRANSLATIONS } from '../puzzle/i18n';
import { GameMode, HighScores, Language } from '../puzzle/types';
import { BlockCell } from './BlockCell';

interface TitleScreenProps {
  lang: Language;
  musicOn: boolean;
  sfxOn: boolean;
  selectedMode: GameMode;
  highScores: HighScores;
  onSelectMode: (mode: GameMode) => void;
  onStart: (mode?: GameMode) => void;
  onSelectLang: (lang: Language) => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
}

const LANG_OPTIONS: { code: Language; label: string }[] = [
  { code: 'ru', label: 'RU' },
  { code: 'en', label: 'EN' },
  { code: 'uz', label: 'UZ' },
];

export function TitleScreen({
  lang,
  musicOn,
  sfxOn,
  selectedMode,
  highScores,
  onSelectMode,
  onStart,
  onSelectLang,
  onToggleMusic,
  onToggleSfx,
}: TitleScreenProps) {
  const t = TRANSLATIONS[lang];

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
    <div className="relative flex h-dvh w-screen flex-col justify-between overflow-y-auto overflow-x-hidden bg-gradient-to-b from-[#2563EB] via-[#1D4ED8] to-[#172554] px-4 pt-safe pb-safe sm:px-8">
      {/* Top Utility Header: Language (RU/EN/UZ) + Music + SFX */}
      <header className="relative z-10 flex items-center justify-end gap-2 pt-2">
        <div className="ml-auto flex items-center gap-2">
          <div className="flex items-center rounded-xl border border-white/20 bg-[#131E3A]/80 p-1">
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => onSelectLang(opt.code)}
                className={`h-9 px-2.5 rounded-lg text-xs font-bold tracking-wider transition-colors duration-150 whitespace-nowrap cursor-pointer ${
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
            className={`flex h-11 w-11 items-center justify-center rounded-xl border transition-colors duration-150 shrink-0 cursor-pointer ${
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
            className={`flex h-11 w-11 items-center justify-center rounded-xl border transition-colors duration-150 shrink-0 cursor-pointer ${
              sfxOn
                ? 'border-sky-300/50 bg-[#131E3A]/85 text-sky-300'
                : 'border-white/20 bg-[#131E3A]/60 text-slate-400'
            }`}
          >
            {sfxOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Center Stage: Block-Blast Style Colorful Title Lockup + 3 Mode Cards */}
      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center justify-center my-auto py-2">
        <div className="relative flex flex-col items-center">
          <Crown className="h-7 w-7 sm:h-8 sm:w-8 fill-yellow-400 text-yellow-200 drop-shadow-[0_2px_0_rgba(15,23,42,0.7)] mb-1" />
          <h1 className="font-display text-4xl sm:text-6xl font-black tracking-tight text-center drop-shadow-[0_5px_0_rgba(15,23,42,0.55)]">
            <span className="text-yellow-300">N</span>
            <span className="text-sky-300">o</span>
            <span className="text-red-400">v</span>
            <span className="text-emerald-300">a</span>
            <span className="text-white">P</span>
            <span className="text-orange-300">l</span>
            <span className="text-purple-300">a</span>
            <span className="text-yellow-300">y</span>
          </h1>
        </div>

        <p className="mt-2 max-w-lg text-center text-xs sm:text-sm font-medium text-blue-100/90">
          {t.tagline}
        </p>

        {/* 3 Mode Selection Cards */}
        <div className="mt-4 sm:mt-6 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
          {/* Mode 1: Adventure Levels */}
          <button
            type="button"
            onClick={() => onSelectMode('adventure')}
            onDoubleClick={() => onStart('adventure')}
            className={`flex flex-col justify-between rounded-2xl border-2 p-3.5 sm:p-4 text-left transition-all duration-150 cursor-pointer ${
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
                <p className="mt-1 text-xs leading-snug text-blue-100/80">
                  {t.modeAdventureDesc}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-[2px] shrink-0 pt-0.5">
                <div className="h-3.5 w-3.5"><BlockCell color="amber" /></div>
                <div className="h-3.5 w-3.5"><BlockCell color="rose" /></div>
                <div className="h-3.5 w-3.5"><BlockCell color="emerald" /></div>
                <div className="h-3.5 w-3.5"><BlockCell color="cyan" /></div>
              </div>
            </div>

            <div className="mt-2.5 flex items-center gap-2 text-xs font-mono font-bold tabular-nums text-yellow-300">
              <span>{t.levelLabel} {highScores.adventureLevel}</span>
              <span aria-hidden="true">·</span>
              <span>{highScores.adventure.toLocaleString()}</span>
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
                <div className="h-3 w-3"><BlockCell color="emerald" /></div>
                <div className="h-3 w-3"><BlockCell color="emerald" /></div>
                <div className="h-3 w-3"><BlockCell color={null} /></div>
                <div className="h-3 w-3"><BlockCell color="emerald" /></div>
                <div className="h-3 w-3"><BlockCell color="amber" /></div>
                <div className="h-3 w-3"><BlockCell color="amber" /></div>
              </div>
            </div>

            <div className="mt-2.5 flex items-center gap-2 text-xs font-mono font-bold tabular-nums text-emerald-300">
              <span>{t.bestLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{highScores.puzzle8x8.toLocaleString()}</span>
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
                <div className="h-3 w-3"><BlockCell color={null} /></div>
                <div className="h-3 w-3"><BlockCell color="cyan" /></div>
                <div className="h-3 w-3"><BlockCell color={null} /></div>
                <div className="h-3 w-3"><BlockCell color="cyan" /></div>
                <div className="h-3 w-3"><BlockCell color="cyan" /></div>
                <div className="h-3 w-3"><BlockCell color="cyan" /></div>
              </div>
            </div>

            <div className="mt-2.5 flex items-center gap-2 text-xs font-mono font-bold tabular-nums text-sky-300">
              <span>{t.bestLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{highScores.classic_tetris.toLocaleString()}</span>
            </div>
          </button>
        </div>

        {/* Vibrant Green Play CTA matching Block Blast screenshot */}
        <button
          type="button"
          onClick={() => onStart()}
          className="mt-5 sm:mt-7 h-12 sm:h-14 w-full sm:w-auto sm:min-w-[260px] rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-8 font-display text-lg font-extrabold tracking-wide text-white shadow-lg hover:bg-emerald-400 active:translate-y-0.5 transition-all duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-300"
        >
          {t.startGame}
        </button>
      </div>

      {/* Subtle Bottom Hint */}
      <footer className="relative z-10 pb-1 text-center text-[11px] sm:text-xs text-blue-100/70">
        {selectedMode === 'classic_tetris' ? t.tetrisHintDesktop : t.puzzleHint}
      </footer>
    </div>
  );
}
