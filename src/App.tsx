/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ArrowLeft, Crown, Music, Pause, Star, Trophy, Users, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BlockPuzzleBoard } from './components/BlockPuzzleBoard';
import { ClassicTetrisBoard } from './components/ClassicTetrisBoard';
import { GameBackdrop } from './components/GameBackdrop';
import { OfflineIndicator } from './components/PWAInstallButton';
import { SplashScreen } from './components/SplashScreen';
import { TitleScreen } from './components/TitleScreen';
import { WhatsNewModal } from './components/WhatsNewModal';
import { PuzzleAudio } from './puzzle/audio';
import { TRANSLATIONS } from './puzzle/i18n';
import {
  fetchPendingLiveNews,
  loadHighScores,
  loadLanguage,
  loadTopRuns,
  markLiveNewsSeen,
  recordStreakPlayToday,
  recordTopRun,
  RemoteNewsPayload,
  resetDailyPlayStreak,
  saveHighScores,
  saveLanguage,
  syncAppVersionAndMigration,
  syncDailyPlayStreak,
  TopRunsMap,
} from './puzzle/storage';
import {
  GameEndSummary,
  GameMode,
  GameStatus,
  HighScores,
  Language,
} from './puzzle/types';

const LANG_CYCLE: Language[] = ['ru', 'en'];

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
  const [topRuns, setTopRuns] = useState<TopRunsMap>(loadTopRuns);
  const [dailyStreak, setDailyStreak] = useState(() => syncDailyPlayStreak());
  const [completedStars, setCompletedStars] = useState(3);
  const [resetSignal, setResetSignal] = useState(1);

  const [liveScore, setLiveScore] = useState(0);
  const [liveSecondary, setLiveSecondary] = useState(0);
  const [liveTertiary, setLiveTertiary] = useState(0);
  const [summary, setSummary] = useState<GameEndSummary | null>(null);
  const [whatsNewOpen, setWhatsNewOpen] = useState(false);
  const [liveNews, setLiveNews] = useState<RemoteNewsPayload | null>(null);

  const runStartBestRef = useRef<number>(0);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    const { justUpdatedFrom } = syncAppVersionAndMigration();
    if (justUpdatedFrom) {
      setWhatsNewOpen(true);
    }
    fetchPendingLiveNews().then((news) => {
      if (news) {
        setLiveNews(news);
        if (justUpdatedFrom) {
          setWhatsNewOpen(true);
        }
      }
    });
  }, []);

  const handleSplashFinish = useCallback(() => {
    setStatus('TITLE');
  }, []);

  const handleSelectLang = useCallback((nextLang: Language) => {
    setLang(nextLang);
    saveLanguage(nextLang);
  }, []);

  const handleCycleLang = useCallback(() => {
    setLang((prev) => {
      const idx = LANG_CYCLE.indexOf(prev);
      const next = LANG_CYCLE[(idx + 1) % LANG_CYCLE.length];
      saveLanguage(next);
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
      setDailyStreak(recordStreakPlayToday());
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

  // Keep the old record visible as target until beaten; commit new record when completed
  const handleScoreChange = useCallback(
    (score: number, secondary: number, tertiary: number) => {
      setLiveScore(score);
      setLiveSecondary(secondary);
      setLiveTertiary(tertiary);
    },
    []
  );

  const handleResetModeRecord = useCallback((targetMode: GameMode) => {
    setHighScores((prev) => {
      const next: HighScores = {
        ...prev,
        [targetMode]: 0,
        ...(targetMode === 'adventure' ? { adventureLevel: 1 } : {}),
      };
      saveHighScores(next);
      return next;
    });
    if (targetMode === 'adventure') {
      setAdventureLevel(1);
    }
  }, []);

  const handleResetStreak = useCallback(() => {
    setDailyStreak(resetDailyPlayStreak());
  }, []);

  const handleNextChallenger = useCallback(
    (targetMode: GameMode) => {
      audioRef.current?.unlockAndStartMusic();
      setDailyStreak(recordStreakPlayToday());
      setHighScores((prev) => {
        const next: HighScores = {
          ...prev,
          [targetMode]: 0,
          ...(targetMode === 'adventure' ? { adventureLevel: 1 } : {}),
        };
        saveHighScores(next);
        return next;
      });
      setMode(targetMode);
      if (targetMode === 'adventure') {
        setAdventureLevel(1);
      }
      runStartBestRef.current = 0;
      setSummary(null);
      setLiveScore(0);
      setLiveSecondary(0);
      setLiveTertiary(targetMode === 'classic_tetris' ? 1 : 0);
      setResetSignal((n) => n + 1);
      setStatus('PLAYING');
    },
    []
  );

  const handleLevelComplete = useCallback(
    (completedLevel: number, levelScore: number, _clears: number, maxCombo = 1) => {
      const nextLevel = completedLevel + 1;
      const stars =
        maxCombo >= 3 || levelScore >= completedLevel * 320
          ? 3
          : maxCombo >= 2 || levelScore >= completedLevel * 180
            ? 2
            : 1;
      setCompletedStars(stars);
      setHighScores((prev) => {
        const next: HighScores = {
          ...prev,
          adventure: levelScore > prev.adventure ? levelScore : prev.adventure,
          adventureLevel: Math.max(prev.adventureLevel, nextLevel),
        };
        saveHighScores(next);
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
      const beatenOldRecord = endSummary.score > prevStartBest && endSummary.score > 0;
      const finalBest = Math.max(highScores[endSummary.mode], endSummary.score);
      setSummary({
        ...endSummary,
        bestScore: finalBest,
        isNewBest: beatenOldRecord,
      });
      setTopRuns(recordTopRun(endSummary.mode, endSummary.score));
      setHighScores((prev) => {
        if (endSummary.score <= prev[endSummary.mode]) return prev;
        const next: HighScores = {
          ...prev,
          [endSummary.mode]: endSummary.score,
        };
        saveHighScores(next);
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
    let resumeTimer: number | null = null;
    const cancelResumeTimer = () => {
      if (resumeTimer !== null) {
        window.clearTimeout(resumeTimer);
        resumeTimer = null;
      }
    };

    const onBackground = () => {
      cancelResumeTimer();
      audioRef.current?.suspendForBackground();
      if (status === 'PLAYING' && mode === 'classic_tetris') {
        setStatus('PAUSED');
      }
    };

    const onVisibility = () => {
      if (document.hidden || document.visibilityState !== 'visible') {
        onBackground();
      } else {
        cancelResumeTimer();
        resumeTimer = window.setTimeout(() => {
          if (!document.hidden && document.visibilityState === 'visible') {
            audioRef.current?.resumeFromBackground();
          }
        }, 120);
      }
    };

    const onFocusOrShow = () => {
      if (document.hidden || document.visibilityState !== 'visible') return;
      cancelResumeTimer();
      resumeTimer = window.setTimeout(() => {
        if (!document.hidden && document.visibilityState === 'visible' && document.hasFocus()) {
          audioRef.current?.resumeFromBackground();
        }
      }, 120);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBackground);
    window.addEventListener('focus', onFocusOrShow);
    window.addEventListener('pagehide', onBackground);
    window.addEventListener('beforeunload', onBackground);
    window.addEventListener('pageshow', onFocusOrShow);
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('freeze', onBackground);
    return () => {
      cancelResumeTimer();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBackground);
      window.removeEventListener('focus', onFocusOrShow);
      window.removeEventListener('pagehide', onBackground);
      window.removeEventListener('beforeunload', onBackground);
      window.removeEventListener('pageshow', onFocusOrShow);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('freeze', onBackground);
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
      audioRef.current?.suspendForBackground();
    };
  }, []);

  const targetBest = highScores[mode];
  const isBeatingRecord = liveScore > targetBest && liveScore > 0;
  const pointsToRecord = targetBest > 0 && liveScore < targetBest ? targetBest - liveScore : 0;
  const currentBest = Math.max(targetBest, liveScore);
  const dynamicLevelProgress =
    mode === 'adventure'
      ? adventureLevel
      : mode === 'classic_tetris'
        ? Math.max(1, liveTertiary)
        : Math.floor(liveScore / 400) + 1;

  if (status === 'SPLASH') {
    return <SplashScreen lang={lang} onFinish={handleSplashFinish} />;
  }

  return (
    <main className="relative flex h-dvh w-screen flex-col overflow-hidden bg-[#10205A]">
      <GameBackdrop
        mode={mode}
        adventureLevel={adventureLevel}
        levelProgress={dynamicLevelProgress}
        status={status}
      />
      {status === 'TITLE' ? (
        <TitleScreen
          lang={lang}
          musicOn={musicOn}
          sfxOn={sfxOn}
          selectedMode={mode}
          highScores={highScores}
          streakDays={dailyStreak.streakDays}
          onSelectMode={setMode}
          onStart={handleStart}
          onSelectLang={handleSelectLang}
          onToggleMusic={handleToggleMusic}
          onToggleSfx={handleToggleSfx}
          onResetRecord={handleResetModeRecord}
          onResetStreak={handleResetStreak}
        />
      ) : (
        <>
          {/* Block-Blast Style Top Bar: Back + Crown Best (left), Big Score (center), Controls (right) */}
          <header className="relative mx-auto flex w-full max-w-5xl shrink-0 items-center justify-between gap-1.5 px-2.5 pt-safe pb-1 sm:px-6">
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setStatus('TITLE')}
                aria-label={t.mainMenu}
                title={t.mainMenu}
                className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-white/20 bg-[#131E3A]/85 text-white hover:border-white/50 transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-1 sm:gap-1.5 font-mono font-bold tabular-nums text-yellow-300 text-xs sm:text-base">
                <Crown className="h-4 w-4 sm:h-5 sm:w-5 fill-yellow-400 text-yellow-200 shrink-0" />
                <span>{currentBest.toLocaleString()}</span>
                {isBeatingRecord ? (
                  <span className="rounded bg-emerald-400 px-1 py-0.5 font-sans text-[9px] font-black uppercase text-slate-950">
                    {t.newBadge}
                  </span>
                ) : pointsToRecord > 0 && pointsToRecord <= 120 ? (
                  <span className="hidden sm:inline rounded bg-amber-400/20 border border-amber-300/40 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                    -{pointsToRecord}
                  </span>
                ) : null}
              </div>
            </div>

            <div className="font-display text-xl sm:text-3xl font-black tabular-nums text-white drop-shadow-[0_3px_0_rgba(15,23,42,0.55)] shrink-0">
              {liveScore.toLocaleString()}
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleCycleLang}
                className="flex h-9 sm:h-10 min-w-[34px] sm:min-w-[40px] items-center justify-center rounded-xl border border-white/20 bg-[#131E3A]/85 px-1.5 sm:px-2 text-[11px] sm:text-xs font-bold text-white hover:border-white/50 transition-colors cursor-pointer"
              >
                {lang.toUpperCase()}
              </button>
              <button
                type="button"
                onClick={handleToggleMusic}
                aria-label={t.musicLabel}
                title={t.musicLabel}
                className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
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
                title={t.sfxLabel}
                className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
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
                title={t.pausedTitle}
                className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-white/20 bg-[#131E3A]/85 text-white hover:border-white/50 transition-colors cursor-pointer"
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
                bonusStartingHints={dailyStreak.bonusHints}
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
                bonusStartingHints={dailyStreak.bonusHints}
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

      {/* Adventure Level Complete Modal with 3-Star Mastery */}
      {status === 'LEVEL_COMPLETE' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm rounded-3xl border-2 border-yellow-400/50 bg-[#131E3A] p-6 sm:p-7 text-center shadow-2xl">
            <div className="flex items-center justify-center gap-2 mb-2">
              {[1, 2, 3].map((starNum) => (
                <Star
                  key={starNum}
                  className={`h-8 w-8 ${starNum === 2 ? '-translate-y-1.5 h-10 w-10' : ''} ${
                    starNum <= completedStars
                      ? 'fill-yellow-300 text-amber-400 drop-shadow-[0_2px_6px_rgba(250,204,21,0.6)]'
                      : 'fill-slate-800 text-slate-600'
                  }`}
                />
              ))}
            </div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-yellow-300/90">
              {t.masteryStarsLabel}
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-black text-white">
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
              {!summary.isNewBest &&
              runStartBestRef.current > summary.score &&
              runStartBestRef.current - summary.score <= 150 ? (
                <p className="mt-1.5 rounded-xl bg-amber-400/15 border border-amber-400/35 px-3 py-1 text-xs font-bold text-amber-200">
                  {t.nearRecordNudge.replace(
                    '{n}',
                    String(runStartBestRef.current - summary.score)
                  )}
                </p>
              ) : (
                mode !== 'classic_tetris' && (
                  <p className="mt-1 text-xs text-blue-200">{t.noMovesLeft}</p>
                )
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

            {/* Top-3 Phone Competition Podium */}
            {topRuns[summary.mode].length > 0 && (
              <div className="mt-4 rounded-2xl border border-white/10 bg-[#0B1530]/80 p-3">
                <div className="mb-1.5 flex items-center justify-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-yellow-300">
                  <Trophy className="h-3.5 w-3.5" />
                  <span>{t.competitionTopTitle}</span>
                </div>
                <div className="flex items-center justify-around gap-2">
                  {topRuns[summary.mode].map((val, idx) => (
                    <div
                      key={`${idx}-${val}`}
                      className={`flex flex-1 flex-col items-center rounded-xl py-1.5 px-2 ${
                        val === summary.score && summary.score > 0
                          ? 'bg-emerald-400/20 border border-emerald-400/40'
                          : 'bg-white/5'
                      }`}
                    >
                      <span className="text-[10px] font-bold text-blue-200">#{idx + 1}</span>
                      <span className="font-mono text-xs sm:text-sm font-bold tabular-nums text-white">
                        {val.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => handleStart(summary.mode)}
                className="h-12 w-full rounded-xl border-b-4 border-emerald-700 bg-emerald-500 font-display text-base font-extrabold text-white hover:bg-emerald-400 transition-colors cursor-pointer"
              >
                {t.playAgain}
              </button>
              <button
                type="button"
                onClick={() => handleNextChallenger(summary.mode)}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border-b-4 border-amber-600 bg-amber-400 font-display text-sm font-extrabold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
              >
                <Users className="h-4 w-4 shrink-0" />
                <span>{t.newPlayerChallenge}</span>
              </button>
              <button
                type="button"
                onClick={() => setStatus('TITLE')}
                className="h-10 w-full rounded-xl border border-white/15 bg-blue-900/50 font-medium text-sm text-blue-100 hover:border-white/40 transition-colors cursor-pointer"
              >
                {t.mainMenu}
              </button>
            </div>
          </div>
        </div>
      )}

      <WhatsNewModal
        open={whatsNewOpen && status === 'TITLE'}
        lang={lang}
        liveNews={liveNews}
        onClose={() => {
          if (liveNews?.id) markLiveNewsSeen(liveNews.id);
          setWhatsNewOpen(false);
        }}
      />

      <OfflineIndicator lang={lang} />
    </main>
  );
}
