import { memo, useMemo } from 'react';
import { GameMode, GameStatus } from '../puzzle/types';

interface GameBackdropProps {
  mode: GameMode;
  adventureLevel: number;
  levelProgress?: number;
  status: GameStatus;
}

interface ThemePalette {
  gradientCss: string;
  orbOne: string;
  orbTwo: string;
  tileBorder: string;
}

const STATIC_STARS = [
  { top: '8%', left: '12%', size: 3 },
  { top: '14%', left: '86%', size: 4 },
  { top: '24%', left: '26%', size: 2.5 },
  { top: '28%', left: '74%', size: 3 },
  { top: '48%', left: '8%', size: 3 },
  { top: '55%', left: '91%', size: 3.5 },
  { top: '76%', left: '18%', size: 2.5 },
  { top: '82%', left: '81%', size: 3 },
];

const TITLE_FLOATING_SHAPES = [
  { left: '8%', size: 20, delay: '0s', duration: '24s' },
  { left: '28%', size: 16, delay: '-10s', duration: '26s' },
  { left: '72%', size: 18, delay: '-5s', duration: '22s' },
  { left: '90%', size: 15, delay: '-14s', duration: '25s' },
];

// Brighter, rich, eye-friendly multi-color palettes so every single level feels fresh & inviting
const LEVEL_THEMES: ThemePalette[] = [
  {
    // 1. Luminous Royal Sapphire & Sky Cyan
    gradientCss: 'linear-gradient(155deg, #2563EB 0%, #1D4ED8 52%, #172E78 100%)',
    orbOne: 'radial-gradient(circle, rgba(56,232,255,0.34) 0%, transparent 68%)',
    orbTwo: 'radial-gradient(circle, rgba(217,70,239,0.24) 0%, transparent 68%)',
    tileBorder: 'border-cyan-300/35 bg-cyan-400/15',
  },
  {
    // 2. Fresh Aurora Teal & Mint
    gradientCss: 'linear-gradient(155deg, #0D9488 0%, #0F766E 52%, #13445E 100%)',
    orbOne: 'radial-gradient(circle, rgba(110,231,183,0.34) 0%, transparent 68%)',
    orbTwo: 'radial-gradient(circle, rgba(56,189,248,0.28) 0%, transparent 68%)',
    tileBorder: 'border-emerald-300/35 bg-emerald-400/15',
  },
  {
    // 3. Twilight Amethyst & Berry Lavender
    gradientCss: 'linear-gradient(155deg, #7C3AED 0%, #5B21B6 52%, #2B1A63 100%)',
    orbOne: 'radial-gradient(circle, rgba(244,114,182,0.30) 0%, transparent 68%)',
    orbTwo: 'radial-gradient(circle, rgba(167,139,250,0.32) 0%, transparent 68%)',
    tileBorder: 'border-violet-300/35 bg-violet-400/15',
  },
  {
    // 4. Radiant Ocean Cobalt & Aqua
    gradientCss: 'linear-gradient(155deg, #0284C7 0%, #0369A1 52%, #1B3475 100%)',
    orbOne: 'radial-gradient(circle, rgba(103,232,249,0.36) 0%, transparent 68%)',
    orbTwo: 'radial-gradient(circle, rgba(52,211,153,0.26) 0%, transparent 68%)',
    tileBorder: 'border-sky-300/35 bg-sky-400/15',
  },
  {
    // 5. Golden Indigo & Warm Peach Dusk
    gradientCss: 'linear-gradient(155deg, #4338CA 0%, #4F46E5 50%, #26256B 100%)',
    orbOne: 'radial-gradient(circle, rgba(251,191,36,0.30) 0%, transparent 68%)',
    orbTwo: 'radial-gradient(circle, rgba(251,113,133,0.26) 0%, transparent 68%)',
    tileBorder: 'border-amber-300/35 bg-amber-400/15',
  },
  {
    // 6. Velvet Sunset Rose & Plum
    gradientCss: 'linear-gradient(155deg, #BE185D 0%, #7E22CE 52%, #34185E 100%)',
    orbOne: 'radial-gradient(circle, rgba(253,186,116,0.30) 0%, transparent 68%)',
    orbTwo: 'radial-gradient(circle, rgba(192,132,252,0.30) 0%, transparent 68%)',
    tileBorder: 'border-pink-300/35 bg-pink-400/15',
  },
  {
    // 7. Spring Jade & Deep Cerulean
    gradientCss: 'linear-gradient(155deg, #059669 0%, #0E7490 52%, #17346E 100%)',
    orbOne: 'radial-gradient(circle, rgba(163,230,53,0.28) 0%, transparent 68%)',
    orbTwo: 'radial-gradient(circle, rgba(56,189,248,0.32) 0%, transparent 68%)',
    tileBorder: 'border-lime-300/35 bg-lime-400/15',
  },
  {
    // 8. Cosmic Periwinkle & Coral Glow
    gradientCss: 'linear-gradient(155deg, #4F46E5 0%, #6D28D9 52%, #1D2966 100%)',
    orbOne: 'radial-gradient(circle, rgba(251,146,60,0.28) 0%, transparent 68%)',
    orbTwo: 'radial-gradient(circle, rgba(56,232,255,0.30) 0%, transparent 68%)',
    tileBorder: 'border-indigo-300/35 bg-indigo-400/15',
  },
];

function getBackdropPalette(
  mode: GameMode,
  adventureLevel: number,
  levelProgress: number,
  status: GameStatus
): ThemePalette {
  if (status === 'TITLE') {
    return LEVEL_THEMES[0];
  }

  const stage =
    mode === 'adventure'
      ? Math.max(1, adventureLevel)
      : Math.max(1, levelProgress);

  const offset = mode === 'classic_tetris' ? 2 : mode === 'puzzle8x8' ? 3 : 0;
  return LEVEL_THEMES[(stage - 1 + offset) % LEVEL_THEMES.length];
}

export const GameBackdrop = memo(function GameBackdrop({
  mode,
  adventureLevel,
  levelProgress = 1,
  status,
}: GameBackdropProps) {
  const palette = useMemo(
    () => getBackdropPalette(mode, adventureLevel, levelProgress, status),
    [mode, adventureLevel, levelProgress, status]
  );

  // Pause background motion during active gameplay so 100% of mobile GPU goes to 60fps block interaction
  const isPlaying = status === 'PLAYING';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{
        background: palette.gradientCss,
        transition: 'background 850ms ease',
      }}
    >
      {/* Lightweight architectural grid pattern */}
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.45) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
      />

      {/* Zero-blur multi-color radial glow orbs (fast on all mobile GPUs) */}
      <div
        className="absolute -top-28 -left-24 h-[440px] w-[440px] rounded-full"
        style={{ background: palette.orbOne }}
      />
      <div
        className="absolute -bottom-28 -right-24 h-[460px] w-[460px] rounded-full"
        style={{ background: palette.orbTwo }}
      />

      {/* Crisp static starlight accents */}
      {STATIC_STARS.map((s, idx) => (
        <span
          key={idx}
          className="absolute rounded-full bg-white/60"
          style={{
            top: s.top,
            left: s.left,
            width: `${s.size}px`,
            height: `${s.size}px`,
          }}
        />
      ))}

      {/* Gentle floating tiles only on Title/Menu screens to keep gameplay 60fps */}
      {!isPlaying &&
        TITLE_FLOATING_SHAPES.map((item, idx) => (
          <div
            key={idx}
            className="absolute bottom-[-50px] animate-float-tile"
            style={{
              left: item.left,
              animationDuration: item.duration,
              animationDelay: item.delay,
            }}
          >
            <div
              className={`rounded-md border ${palette.tileBorder}`}
              style={{ width: `${item.size}px`, height: `${item.size}px` }}
            />
          </div>
        ))}

      {/* Gentle edge vignette keeping the center bright & restful on the eyes */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 46%, transparent 48%, rgba(8, 13, 36, 0.34) 100%)',
        }}
      />
    </div>
  );
});
