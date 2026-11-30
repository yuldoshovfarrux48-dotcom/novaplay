/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ArrowLeft, Crown, Music, Pause, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BlockPuzzleBoard } from './components/BlockPuzzleBoard';
import { ClassicTetrisBoard } from './components/ClassicTetrisBoard';
import { OfflineIndicator } from './components/PWAInstallButton';
import { SplashScreen } from './components/SplashScreen';
import { TitleScreen } from './components/TitleScreen';
import { PuzzleAudio } from './puzzle/audio';
import { TRANSLATIONS } from './puzzle/i18n';
import {
  GameEndSummary,
  GameMode,
  GameStatus,
  HighScores,
  Language,
} from './puzzle/types';

const HIGH_SCORES_KEY = 'novaplay_highscores_v1';
const LANG_KEY = 'novaplay_lang';
const LANG_CYCLE: Language[] = ['ru', 'en', 'uz'];

function loadHighScores(): HighScores {
  try {
    const raw = localStorage.getItem(HIGH_SCORES_KEY);
    if (!raw) return { adventure: 0, adventureLevel: 1, puzzle8x8: 0, classic_tetris: 0 };
    const parsed = JSON.parse(raw) as Partial<HighScores>;
    return {
      adventure: typeof parsed.adventure === 'number' ? parsed.adventure : 0,
      adventureLevel:
        typeof parsed.adventureLevel === 'number' && parsed.adventureLevel >= 1
          ? parsed.adventureLevel
          : 1,
      puzzle8x8: typeof parsed.puzzle8x8 === 'number' ? parsed.puzzle8x8 : 0,
      classic_tetris:
        typeof parsed.classic_tetris === 'number' ? parsed.classic_tetris : 0,
    };
  } catch {
    return { adventure: 0, adventureLevel: 1, puzzle8x8: 0, classic_tetris: 0 };
  }
}

function loadLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'ru' || saved === 'en' || saved === 'uz') return saved;
    if (typeof navigator !== 'undefined') {
      const navLang = navigator.language.toLowerCase();
      if (navLang.startsWith('uz')) return 'uz';
      if (navLang.startsWith('ru')) return 'ru';
    }
    return 'ru';
  } catch {
    return 'ru';
  }
}

export default function App() {
  const audioRef = useRef<PuzzleAudio | null>(null);
  if (!audioRef.current) {
    audioRef.current = new PuzzleAudio();
  }

  const [status, setStatus] = useState<GameStatus>('SPLASH');
  const [mode, setMode] = useState<GameMode>('adventure');
  const [adventureLevel, setAdventureLevel] = useState<number>(() => loadHighScores().adventureLevel);
  const [lang, setLang] = useState<Language>(loadLanguage);
  const [musicOn, setMusicOn] = useState<boolean>(() => audioRef.current?.isMusicEnabled() ?? true);
  const [sfxOn, setSfxOn] = useState<boolean>(() => audioRef.current?.isSfxEnabled() ?? true);
  const [highScores, setHighScores] = useState<HighScores>(loadHighScores);
  const [resetSignal, setResetSignal] = useState(1);

  const [liveScore, setLiveScore] = useState(0);
  const [liveSecondary, setLiveSecondary] = useState(0);
  const [liveTertiary, setLiveTertiary] = useState(0);
  const [summary, setSummary] = useState<GameEndSummary | null>(null);

  const runStartBestRef = useRef<number>(0);

  const t = TRANSLATIONS[lang];

  const handleSplashFinish = useCallback(() => {
    setStatus('TITLE');
  }, []);

  const handleSelectLang = useCallback((nextLang: Language) => {
    setLang(nextLang);
    try {
      localStorage.setItem(LANG_KEY, nextLang);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleCycleLang = useCallback(() => {
    setLang((prev) => {
      const idx = LANG_CYCLE.indexOf(prev);
      const next = LANG_CYCLE[(idx + 1) % LANG_CYCLE.length];
      try {
        localStorage.setItem(LANG_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const handleToggleMusic = useCallback(() => {
    if (!audioRef.current) return;
    setMusicOn(audioRef.current.toggleMusic());
  }, []);

  const handleToggleSfx = useCallback(() => {
    if (!audioRef.current) return;
    setSfxOn(audioRef.current.toggleSfx());
  }, []);

  const handleStart = useCallback(
    (explicitMode?: GameMode) => {
      audioRef.current?.unlockAndStartMusic();
      const activeMode = explicitMode ?? mode;
      if (explicitMode) setMode(explicitMode);
      if (activeMode === 'adventure') {
        setAdventureLevel(highScores.adventureLevel);
      }
      runStartBestRef.current = highScores[activeMode];
      setSummary(null);
      setLiveScore(0);
      setLiveSecondary(0);
      setLiveTertiary(activeMode === 'classic_tetris' ? 1 : 0);
      setResetSignal((n) => n + 1);
      setStatus('PLAYING');
    },
    [mode, highScores]
  );

  // Immediately update live score & save record whenever blocks clear and fly away
  const handleScoreChange = useCallback(
    (score: number, secondary: number, tertiary: number) => {
      setLiveScore(score);
      setLiveSecondary(secondary);
      setLiveTertiary(tertiary);

      setHighScores((prev) => {
        if (score <= prev[mode]) return prev;
        const next: HighScores = {
          ...prev,
          [mode]: score,
        };
        try {
          localStorage.setItem(HIGH_SCORES_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });
    },
    [mode]
  );

  const handleLevelComplete = useCallback(
    (completedLevel: number, levelScore: number) => {
      const nextLevel = completedLevel + 1;
      setHighScores((prev) => {
        const next: HighScores = {
          ...prev,
          adventure: Math.max(prev.adventure, levelScore),
          adventureLevel: Math.max(prev.adventureLevel, nextLevel),
        };
        try {
          localStorage.setItem(HIGH_SCORES_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });
      setStatus('LEVEL_COMPLETE');
    },
    []
  );

  const handleNextLevel = useCallback(() => {
    audioRef.current?.unlockAndStartMusic();
    setAdventureLevel((lvl) => lvl + 1);
    setResetSignal((n) => n + 1);
    setStatus('PLAYING');
  }, []);

  const handleGameOver = useCallback(
    (endSummary: GameEndSummary) => {
      const prevStartBest = runStartBestRef.current;
      const finalBest = Math.max(highScores[endSummary.mode], endSummary.score);
      setSummary({
        ...endSummary,
        bestScore: finalBest,
        isNewBest: endSummary.score > prevStartBest && endSummary.score > 0,
      });
      setHighScores((prev) => {
        const next: HighScores = {
          ...prev,
          [endSummary.mode]: Math.max(prev[endSummary.mode], endSummary.score),
        };
        try {
          localStorage.setItem(HIGH_SCORES_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });
      setStatus('GAME_OVER');
    },
    [highScores]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (status === 'PLAYING') {
          setStatus('PAUSED');
        } else if (status === 'PAUSED') {
          setStatus('PLAYING');
        }
      } else if (e.code === 'KeyM') {
        handleToggleMusic();
      }
    };
    const onBlur = () => {
      if (status === 'PLAYING' && mode === 'classic_tetris') {
        setStatus('PAUSED');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlur);
    };
  }, [status, mode, handleToggleMusic]);

  useEffect(() => {
    const unlockOnce = () => {
      audioRef.current?.unlockAndStartMusic();
    };
    window.addEventListener('pointerdown', unlockOnce, { once: true, passive: true });
    window.addEventListener('keydown', unlockOnce, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
      audioRef.current?.stopMusic();
    };
  }, []);

  const currentBest = Math.max(highScores[mode], liveScore);

  if (status === 'SPLASH') {
    return <SplashScreen lang={lang} onFinish={handleSplashFinish} />;
  }

  return (
    <main className="relative flex h-dvh w-screen flex-col overflow-hidden bg-gradient-to-b from-[#2563EB] via-[#1D4ED8] to-[#172554]">
      {status === 'TITLE' ? (
        <TitleScreen
          lang={lang}
          musicOn={musicOn}
          sfxOn={sfxOn}
          selectedMode={mode}
          highScores={highScores}
          onSelectMode={setMode}
          onStart={handleStart}
          onSelectLang={handleSelectLang}
          onToggleMusic={handleToggleMusic}
          onToggleSfx={handleToggleSfx}
        />
      ) : (
        <>
          {/* Block-Blast Style Top Bar: Back + Crown Best (left), Big Score (center), Controls (right) */}
          <header className="relative flex shrink-0 items-center justify-between gap-2 px-3 pt-safe pb-1 sm:px-6">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStatus('TITLE')}
                aria-label={t.mainMenu}
                title={t.mainMenu}
                className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-white/20 bg-[#131E3A]/85 text-white hover:border-white/50 transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-1 font-mono font-bold tabular-nums text-yellow-300 text-sm sm:text-base">
                <Crown className="h-4 w-4 sm:h-5 sm:w-5 fill-yellow-400 text-yellow-200 shrink-0" />
                <span>{currentBest.toLocaleString()}</span>
              </div>
            </div>

            <div className="font-display text-2xl sm:text-3xl font-black tabular-nums text-white drop-shadow-[0_3px_0_rgba(15,23,42,0.55)]">
              {liveScore.toLocaleString()}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCycleLang}
                className="flex h-10 min-w-[40px] items-center justify-center rounded-xl border border-white/20 bg-[#131E3A]/85 px-2 text-xs font-bold text-white hover:border-white/50 transition-colors cursor-pointer"
              >
                {lang.toUpperCase()}
              </button>
              <button
                type="button"
                onClick={handleToggleMusic}
                aria-label={t.musicLabel}
                className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                  musicOn
                    ? 'border-yellow-400/45 bg-[#131E3A]/85 text-yellow-300'
                    : 'border-white/20 bg-[#131E3A]/60 text-slate-400'
                }`}
              >
                <Music className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleToggleSfx}
                aria-label={t.sfxLabel}
                className={`hidden sm:flex h-10 w-10 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                  sfxOn
                    ? 'border-sky-300/45 bg-[#131E3A]/85 text-sky-300'
                    : 'border-white/20 bg-[#131E3A]/60 text-slate-400'
                }`}
              >
                {sfxOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setStatus('PAUSED')}
                aria-label={t.pausedTitle}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-[#131E3A]/85 text-white hover:border-white/50 transition-colors cursor-pointer"
              >
                <Pause className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Active Board Area */}
          <div className="min-h-0 flex-1">
            {mode === 'classic_tetris' ? (
              <ClassicTetrisBoard
                status={status}
                lang={lang}
                bestScore={highScores.classic_tetris}
                audio={audioRef.current}
                resetSignal={resetSignal}
                onGameOver={handleGameOver}
                onScoreChange={handleScoreChange}
              />
            ) : (
              <BlockPuzzleBoard
                isAdventure={mode === 'adventure'}
                adventureLevel={adventureLevel}
                status={status}
                lang={lang}
                bestScore={highScores[mode]}
                audio={audioRef.current}
                resetSignal={resetSignal}
                onLevelComplete={handleLevelComplete}
                onGameOver={handleGameOver}
                onScoreChange={handleScoreChange}
              />
            )}
          </div>
        </>
      )}

      {/* Pause Modal */}
      {status === 'PAUSED' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-xs rounded-3xl border-2 border-blue-400/35 bg-[#131E3A] p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-extrabold text-white">{t.pausedTitle}</h2>
            <p className="mt-1 text-xs text-blue-200">
              {mode === 'adventure'
                ? `${t.modeAdventureTitle} · ${t.levelLabel} ${adventureLevel}`
                : mode === 'puzzle8x8'
                  ? t.modePuzzleTitle
                  : t.modeTetrisTitle}
            </p>

            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleToggleMusic}
                className={`flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                  musicOn
                    ? 'border-yellow-400/50 bg-yellow-400/15 text-yellow-300'
                    : 'border-white/15 bg-slate-800/70 text-slate-400'
                }`}
              >
                <Music className="h-3.5 w-3.5" />
                <span>{t.musicLabel}</span>
              </button>
              <button
                type="button"
                onClick={handleToggleSfx}
                className={`flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                  sfxOn
                    ? 'border-sky-400/50 bg-sky-400/15 text-sky-300'
                    : 'border-white/15 bg-slate-800/70 text-slate-400'
                }`}
              >
                {sfxOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                <span>{t.sfxLabel}</span>
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setStatus('PLAYING')}
                className="h-11 w-full rounded-xl border-b-4 border-emerald-700 bg-emerald-500 font-bold text-sm text-white hover:bg-emerald-400 transition-colors cursor-pointer"
              >
                {t.resume}
              </button>
              <button
                type="button"
                onClick={() => handleStart(mode)}
                className="h-11 w-full rounded-xl border border-white/15 bg-blue-900/60 font-semibold text-sm text-white hover:border-white/40 transition-colors cursor-pointer"
              >
                {t.restart}
              </button>
              <button
                type="button"
                onClick={() => setStatus('TITLE')}
                className="h-11 w-full rounded-xl border border-white/10 bg-transparent font-medium text-sm text-blue-200 hover:text-white transition-colors cursor-pointer"
              >
                {t.mainMenu}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Adventure Level Complete Modal */}
      {status === 'LEVEL_COMPLETE' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm rounded-3xl border-2 border-yellow-400/50 bg-[#131E3A] p-6 sm:p-7 text-center shadow-2xl">
            <Crown className="mx-auto h-10 w-10 fill-yellow-400 text-yellow-200" />
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-black text-white">
              {t.levelCompleteTitle}
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-blue-100/85">{t.levelCompleteSub}</p>

            <div className="mt-5 flex items-center justify-around rounded-2xl border border-white/10 bg-[#0F172A]/60 py-3">
              <div>
                <p className="text-xs text-blue-200">{t.levelLabel}</p>
                <p className="font-mono text-xl font-bold tabular-nums text-yellow-300">
                  {adventureLevel}
                </p>
              </div>
              <div>
                <p className="text-xs text-blue-200">{t.scoreLabel}</p>
                <p className="font-mono text-xl font-bold tabular-nums text-white">
                  {liveScore.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-blue-200">{t.clearsLabel}</p>
                <p className="font-mono text-xl font-bold tabular-nums text-emerald-300">
                  {liveSecondary}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleNextLevel}
                className="h-12 w-full rounded-xl border-b-4 border-emerald-700 bg-emerald-500 font-display text-base font-extrabold text-white hover:bg-emerald-400 transition-colors cursor-pointer"
              >
                {t.nextLevel} ({adventureLevel + 1})
              </button>
              <button
                type="button"
                onClick={() => setStatus('TITLE')}
                className="h-11 w-full rounded-xl border border-white/15 bg-transparent font-medium text-sm text-blue-200 hover:text-white transition-colors cursor-pointer"
              >
                {t.mainMenu}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {status === 'GAME_OVER' && summary && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-sm rounded-3xl border-2 border-blue-400/35 bg-[#131E3A] p-6 sm:p-7 shadow-2xl">
            <div className="text-center">
              {summary.isNewBest && (
                <p className="mb-1 text-xs font-extrabold tracking-wider text-yellow-300">
                  {t.newRecord}
                </p>
              )}
              <h2 className="font-display text-2xl sm:text-3xl font-black text-white">
                {t.gameOverTitle}
              </h2>
              {mode !== 'classic_tetris' && (
                <p className="mt-1 text-xs text-blue-200">{t.noMovesLeft}</p>
              )}
            </div>

            <div className="mt-5 divide-y divide-white/10 border-y border-white/10 text-sm">
              <div className="flex items-center justify-between py-2.5">
                <span className="text-blue-200">{t.scoreLabel}</span>
                <span className="font-mono font-bold tabular-nums text-white">
                  {summary.score.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-blue-200">{t.bestLabel}</span>
                <span className="font-mono font-bold tabular-nums text-yellow-300">
                  {summary.bestScore.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-blue-200">
                  {summary.mode === 'classic_tetris' ? t.linesLabel : t.clearsLabel}
                </span>
                <span className="font-mono font-bold tabular-nums text-sky-300">
                  {summary.linesOrClears}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-blue-200">
                  {summary.mode === 'puzzle8x8' ? t.comboLabel : t.levelLabel}
                </span>
                <span className="font-mono font-bold tabular-nums text-emerald-300">
                  {summary.mode === 'puzzle8x8'
                    ? `${summary.levelOrMaxCombo}×`
                    : summary.levelOrMaxCombo}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => handleStart(summary.mode)}
                className="h-12 w-full rounded-xl border-b-4 border-emerald-700 bg-emerald-500 font-display text-base font-extrabold text-white hover:bg-emerald-400 transition-colors cursor-pointer"
              >
                {t.playAgain}
              </button>
              <button
                type="button"
                onClick={() => setStatus('TITLE')}
                className="h-11 w-full rounded-xl border border-white/15 bg-blue-900/50 font-medium text-sm text-blue-100 hover:border-white/40 transition-colors cursor-pointer"
              >
                {t.mainMenu}
              </button>
            </div>
          </div>
        </div>
      )}

      <OfflineIndicator lang={lang} />
    </main>
  );
}
