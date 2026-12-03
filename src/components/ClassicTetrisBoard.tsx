import {
  ArrowDown,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Lightbulb,
  RotateCw,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PuzzleAudio } from '../puzzle/audio';
import { TRANSLATIONS } from '../puzzle/i18n';
import {
  BLOCK_COLORS,
  createSevenBag,
  findBestTetrisMove,
  getGhostRow,
  isValidTetrisPos,
  rotateMatrixCW,
  TETROMINOES,
} from '../puzzle/shapes';
import {
  BlockColor,
  GameEndSummary,
  GameStatus,
  Language,
  TetrominoType,
} from '../puzzle/types';
import { BlockCell } from './BlockCell';
import { RewardedAdModal } from './RewardedAdModal';

const ROWS = 20;
const COLS = 10;

interface ActivePiece {
  type: TetrominoType;
  matrix: number[][];
  color: BlockColor;
  row: number;
  col: number;
}

interface CanvasParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface ClassicTetrisBoardProps {
  status: GameStatus;
  lang: Language;
  bestScore: number;
  bonusStartingHints?: number;
  audio: PuzzleAudio;
  resetSignal: number;
  onGameOver: (summary: GameEndSummary) => void;
  onScoreChange: (score: number, lines: number, level: number) => void;
}

function createEmptyBoard(): (BlockColor | null)[][] {
  return Array.from({ length: ROWS }, () => Array<BlockColor | null>(COLS).fill(null));
}

function spawnPieceFromType(type: TetrominoType): ActivePiece {
  const def = TETROMINOES[type];
  const matrix = def.matrix.map((r) => [...r]);
  const col = Math.floor((COLS - matrix[0].length) / 2);
  return {
    type,
    matrix,
    color: def.color,
    row: -1,
    col,
  };
}

function MiniTetromino({ type }: { type: TetrominoType | null }) {
  if (!type) return <div className="h-8 w-10" />;
  const def = TETROMINOES[type];
  return (
    <div
      className="grid gap-[2px]"
      style={{
        gridTemplateColumns: `repeat(${def.matrix[0].length}, 11px)`,
        gridTemplateRows: `repeat(${def.matrix.length}, 11px)`,
      }}
    >
      {def.matrix.map((rowArr, r) =>
        rowArr.map((v, c) => (
          <div key={`${r}-${c}`} className="h-[11px] w-[11px]">
            {v ? <BlockCell color={def.color} compact /> : null}
          </div>
        ))
      )}
    </div>
  );
}

export function ClassicTetrisBoard({
  status,
  lang,
  bestScore,
  bonusStartingHints = 0,
  audio,
  resetSignal,
  onGameOver,
  onScoreChange,
}: ClassicTetrisBoardProps) {
  const t = TRANSLATIONS[lang];
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const praiseCounterRef = useRef(0);

  const [holdType, setHoldType] = useState<TetrominoType | null>(null);
  const [nextQueue, setNextQueue] = useState<TetrominoType[]>([]);
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [level, setLevel] = useState(1);
  const [hints, setHints] = useState(() => 3 + bonusStartingHints);
  const [adModalOpen, setAdModalOpen] = useState(false);
  const adModalOpenRef = useRef(false);
  adModalOpenRef.current = adModalOpen;
  const [praiseWord, setPraiseWord] = useState<{ text: string; sub?: string; key: number } | null>(
    null
  );

  const stateRef = useRef({
    board: createEmptyBoard(),
    bag: createSevenBag(),
    active: null as ActivePiece | null,
    holdType: null as TetrominoType | null,
    canHold: true,
    score: 0,
    lines: 0,
    level: 1,
    streak: 0,
    clearingRows: [] as number[],
    clearAnimTimer: 0,
    dropAccumulator: 0,
    particles: [] as CanvasParticle[],
    hintGhost: null as { matrix: number[][]; row: number; col: number } | null,
    dirty: true,
  });

  const touchStartRef = useRef<{
    x: number;
    y: number;
    originY: number;
    lastDropY: number;
    time: number;
    movedCols: number;
    didSwipeDown: boolean;
  } | null>(null);
  const holdTimeoutRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);

  const pullNextType = useCallback((currentBag: TetrominoType[]) => {
    const nextBag = [...currentBag];
    if (nextBag.length < 7) {
      nextBag.push(...createSevenBag());
    }
    const type = nextBag.shift()!;
    return { type, nextBag };
  }, []);

  const syncSidebarUi = useCallback(() => {
    const s = stateRef.current;
    setHoldType(s.holdType);
    setNextQueue(s.bag.slice(0, 3));
    setScore(s.score);
    setLines(s.lines);
    setLevel(s.level);
  }, []);

  useEffect(() => {
    const empty = createEmptyBoard();
    const initialBag = [...createSevenBag(), ...createSevenBag()];
    const first = initialBag.shift()!;
    const firstPiece = spawnPieceFromType(first);

    stateRef.current = {
      board: empty,
      bag: initialBag,
      active: firstPiece,
      holdType: null,
      canHold: true,
      score: 0,
      lines: 0,
      level: 1,
      streak: 0,
      clearingRows: [],
      clearAnimTimer: 0,
      dropAccumulator: 0,
      particles: [],
      hintGhost: null,
      dirty: true,
    };

    setHints(3 + bonusStartingHints);
    setAdModalOpen(false);
    setPraiseWord(null);
    syncSidebarUi();
    onScoreChange(0, 0, 1);
  }, [resetSignal, bonusStartingHints, onScoreChange, syncSidebarUi]);

  const triggerGameOver = useCallback(() => {
    const s = stateRef.current;
    s.active = null;
    s.hintGhost = null;
    s.dirty = true;
    syncSidebarUi();
    audio.playGameOver();
    onGameOver({
      mode: 'classic_tetris',
      score: s.score,
      bestScore: Math.max(bestScore, s.score),
      isNewBest: s.score > bestScore,
      linesOrClears: s.lines,
      levelOrMaxCombo: s.level,
    });
  }, [audio, bestScore, onGameOver, syncSidebarUi]);

  const lockActivePiece = useCallback(() => {
    const s = stateRef.current;
    if (!s.active || s.clearingRows.length > 0) return;

    s.hintGhost = null;
    let toppedOut = false;
    for (let r = 0; r < s.active.matrix.length; r++) {
      for (let c = 0; c < s.active.matrix[r].length; c++) {
        if (!s.active.matrix[r][c]) continue;
        const nr = s.active.row + r;
        const nc = s.active.col + c;
        if (nr < 0) {
          toppedOut = true;
        } else {
          s.board[nr][nc] = s.active.color;
        }
      }
    }

    if (toppedOut) {
      triggerGameOver();
      return;
    }

    const fullRows: number[] = [];
    for (let r = 0; r < ROWS; r++) {
      if (s.board[r].every((cell) => cell !== null)) {
        fullRows.push(r);
      }
    }

    s.canHold = true;
    s.dirty = true;

    if (fullRows.length > 0) {
      // Spawn color-matched canvas particles from every cleared block
      const canvas = canvasRef.current;
      const cw = canvas ? canvas.width : 300;
      const ch = canvas ? canvas.height : 600;
      const cellW = cw / COLS;
      const cellH = ch / ROWS;

      for (const r of fullRows) {
        for (let c = 0; c < COLS; c++) {
          const colKey = s.board[r][c];
          if (!colKey) continue;
          const palette = BLOCK_COLORS[colKey];
          const cx = (c + 0.5) * cellW;
          const cy = (r + 0.5) * cellH;
          for (let k = 0; k < 4; k++) {
            const angle = (Math.PI * 2 * k) / 4 + Math.random() * 0.7;
            const speed = 60 + Math.random() * 140;
            s.particles.push({
              x: cx,
              y: cy,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed - 40,
              size: Math.max(3, cellW * (0.18 + Math.random() * 0.14)),
              color: k % 2 === 0 ? palette.top : palette.bg,
              life: 0.45,
              maxLife: 0.45,
            });
          }
        }
      }

      const lineScores = [0, 100, 300, 500, 800];
      s.streak += 1;
      const streakBonus = s.streak >= 2 ? 50 * s.streak * s.level : 0;
      const gained = (lineScores[fullRows.length] || 800) * s.level + streakBonus;
      const nextLines = s.lines + fullRows.length;
      const nextLevel = Math.floor(nextLines / 10) + 1;
      const earnedHint = fullRows.length >= 4 || (s.streak >= 3 && s.streak % 3 === 0);

      s.score += gained;
      if (earnedHint) {
        setHints((h) => h + 1);
      }
      if (nextLevel > s.level) {
        audio.playLevelUp();
      } else {
        audio.playClear(fullRows.length, s.streak);
      }
      s.lines = nextLines;
      s.level = nextLevel;
      s.clearingRows = fullRows;
      s.clearAnimTimer = 0.18;
      s.active = null;

      const words = t.praiseWords;
      const w = words[(praiseCounterRef.current + fullRows.length - 1) % words.length];
      praiseCounterRef.current += 1;
      setPraiseWord({
        text: `${w} +${gained}`,
        sub: earnedHint ? t.bonusHintEarned : s.streak >= 2 ? `${t.comboWord} ${s.streak}×` : undefined,
        key: Date.now(),
      });

      syncSidebarUi();
      onScoreChange(s.score, s.lines, s.level);
    } else {
      s.streak = 0;
      audio.playPlace();
      const { type, nextBag } = pullNextType(s.bag);
      s.bag = nextBag;
      const spawned = spawnPieceFromType(type);
      if (!isValidTetrisPos(s.board, spawned.matrix, spawned.row, spawned.col)) {
        triggerGameOver();
        return;
      }
      s.active = spawned;
      syncSidebarUi();
      onScoreChange(s.score, s.lines, s.level);
    }
  }, [audio, onScoreChange, pullNextType, syncSidebarUi, t.praiseWords, triggerGameOver]);

  const moveHorizontal = useCallback(
    (deltaCol: number) => {
      const s = stateRef.current;
      if (status !== 'PLAYING' || !s.active || s.clearingRows.length > 0) return false;
      if (isValidTetrisPos(s.board, s.active.matrix, s.active.row, s.active.col + deltaCol)) {
        s.active.col += deltaCol;
        s.dirty = true;
        audio.playMove();
        return true;
      }
      return false;
    },
    [audio, status]
  );

  const rotatePiece = useCallback(() => {
    const s = stateRef.current;
    if (status !== 'PLAYING' || !s.active || s.clearingRows.length > 0) return;
    if (s.active.type === 'O') return;

    const rotated = rotateMatrixCW(s.active.matrix);
    const kicks = [0, -1, 1, -2, 2];
    for (const kickCol of kicks) {
      if (isValidTetrisPos(s.board, rotated, s.active.row, s.active.col + kickCol)) {
        s.active.matrix = rotated;
        s.active.col += kickCol;
        s.dirty = true;
        audio.playRotate();
        return;
      }
    }
  }, [audio, status]);

  const softDrop = useCallback(() => {
    const s = stateRef.current;
    if (status !== 'PLAYING' || !s.active || s.clearingRows.length > 0) return;
    if (isValidTetrisPos(s.board, s.active.matrix, s.active.row + 1, s.active.col)) {
      s.active.row += 1;
      s.dropAccumulator = 0;
      s.dirty = true;
    } else {
      lockActivePiece();
    }
  }, [lockActivePiece, status]);

  const hardDrop = useCallback(() => {
    const s = stateRef.current;
    if (status !== 'PLAYING' || !s.active || s.clearingRows.length > 0) return;
    const ghostRow = getGhostRow(s.board, s.active.matrix, s.active.row, s.active.col);
    s.active.row = ghostRow;
    s.dropAccumulator = 0;
    lockActivePiece();
  }, [lockActivePiece, status]);

  const holdActivePiece = useCallback(() => {
    const s = stateRef.current;
    if (status !== 'PLAYING' || !s.active || !s.canHold || s.clearingRows.length > 0) return;
    s.hintGhost = null;
    const currentType = s.active.type;
    if (s.holdType === null) {
      s.holdType = currentType;
      const { type, nextBag } = pullNextType(s.bag);
      s.bag = nextBag;
      s.active = spawnPieceFromType(type);
    } else {
      const swapType = s.holdType;
      s.holdType = currentType;
      s.active = spawnPieceFromType(swapType);
    }
    s.canHold = false;
    s.dropAccumulator = 0;
    s.dirty = true;
    audio.playRotate();
    syncSidebarUi();
  }, [audio, pullNextType, status, syncSidebarUi]);

  const handleUseHint = () => {
    const s = stateRef.current;
    if (status !== 'PLAYING' || !s.active || s.clearingRows.length > 0) return;
    if (hints <= 0) {
      setAdModalOpen(true);
      return;
    }
    const best = findBestTetrisMove(s.board, s.active.matrix, s.active.row);
    if (!best) return;
    audio.playRotate();
    setHints((h) => Math.max(0, h - 1));
    s.hintGhost = best;
    if (isValidTetrisPos(s.board, best.matrix, s.active.row, best.col)) {
      s.active.matrix = best.matrix;
      s.active.col = best.col;
    }
    s.dirty = true;
  };

  // 60fps Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        stateRef.current.dirty = true;
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    let rafId = 0;
    let lastTime = performance.now();

    const drawBlock = (
      x: number,
      y: number,
      size: number,
      colorKey: BlockColor,
      isGhost: boolean,
      isClearing: boolean
    ) => {
      const pad = 1.2;
      const bx = x + pad;
      const by = y + pad;
      const bs = size - pad * 2;
      const rad = Math.max(1.5, bs * 0.12);

      const c = BLOCK_COLORS[colorKey];
      if (isClearing) {
        const flashGrad = ctx.createRadialGradient(
          bx + bs * 0.5,
          by + bs * 0.5,
          bs * 0.08,
          bx + bs * 0.5,
          by + bs * 0.5,
          bs * 0.72
        );
        flashGrad.addColorStop(0, '#FFFFFF');
        flashGrad.addColorStop(0.42, c.glow);
        flashGrad.addColorStop(1, c.bg);
        ctx.fillStyle = flashGrad;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = Math.max(1.5, bs * 0.08);
        ctx.beginPath();
        ctx.roundRect(bx, by, bs, bs, rad);
        ctx.fill();
        ctx.stroke();
        return;
      }

      if (isGhost) {
        ctx.fillStyle = `rgba(${c.rgb}, 0.22)`;
        ctx.strokeStyle = c.glow;
        ctx.lineWidth = Math.max(1.8, bs * 0.09);
        ctx.beginPath();
        ctx.roundRect(bx + 0.5, by + 0.5, bs - 1, bs - 1, rad);
        ctx.fill();
        ctx.stroke();
        return;
      }

      const bevel = Math.max(2.5, bs * 0.16);
      const ix = bx + bevel;
      const iy = by + bevel;
      const is = bs - bevel * 2;

      // Clip outer crisp jewel shape
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(bx, by, bs, bs, rad);
      ctx.clip();

      // 4 mitered 3D bevel trapezoids
      ctx.fillStyle = c.top;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + bs, by);
      ctx.lineTo(ix + is, iy);
      ctx.lineTo(ix, iy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = c.left;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(ix, iy);
      ctx.lineTo(ix, iy + is);
      ctx.lineTo(bx, by + bs);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = c.right;
      ctx.beginPath();
      ctx.moveTo(bx + bs, by);
      ctx.lineTo(bx + bs, by + bs);
      ctx.lineTo(ix + is, iy + is);
      ctx.lineTo(ix + is, iy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = c.bottom;
      ctx.beginPath();
      ctx.moveTo(bx, by + bs);
      ctx.lineTo(ix, iy + is);
      ctx.lineTo(ix + is, iy + is);
      ctx.lineTo(bx + bs, by + bs);
      ctx.closePath();
      ctx.fill();

      // Luminous inner crystal face
      const faceGrad = ctx.createLinearGradient(ix, iy, ix + is, iy + is);
      faceGrad.addColorStop(0, c.glow);
      faceGrad.addColorStop(0.45, c.bg);
      faceGrad.addColorStop(1, c.right);
      ctx.fillStyle = faceGrad;
      ctx.fillRect(ix, iy, is, is);

      // Diagonal crystal sheen + upper-left sparkle dot
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.beginPath();
      ctx.moveTo(ix, iy);
      ctx.lineTo(ix + is * 0.85, iy);
      ctx.lineTo(ix, iy + is * 0.85);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath();
      ctx.arc(ix + Math.max(2, is * 0.16), iy + Math.max(2, is * 0.16), Math.max(1.4, bs * 0.07), 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const renderFrame = () => {
      const cw = canvas.width;
      const ch = canvas.height;
      const cellW = cw / COLS;
      const cellH = ch / ROWS;
      const s = stateRef.current;

      ctx.fillStyle = '#101B38';
      ctx.fillRect(0, 0, cw, ch);

      ctx.fillStyle = '#18274F';
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          ctx.fillRect(c * cellW + 1.2, r * cellH + 1.2, cellW - 2.4, cellH - 2.4);
        }
      }

      const clearingSet = new Set(s.clearingRows);
      for (let r = 0; r < ROWS; r++) {
        const isClearing = clearingSet.has(r);
        for (let c = 0; c < COLS; c++) {
          const col = s.board[r][c];
          if (col) {
            drawBlock(c * cellW, r * cellH, cellW, col, false, isClearing);
          }
        }
        if (isClearing) {
          ctx.save();
          const beam = ctx.createLinearGradient(0, r * cellH, cw, r * cellH);
          for (let c = 0; c < COLS; c++) {
            const colKey = s.board[r][c];
            if (colKey) {
              beam.addColorStop(c / (COLS - 1), `rgba(${BLOCK_COLORS[colKey].rgb}, 0.85)`);
            }
          }
          ctx.fillStyle = beam;
          ctx.fillRect(0, r * cellH + 1, cw, cellH - 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
          ctx.fillRect(0, r * cellH + cellH * 0.34, cw, cellH * 0.32);
          ctx.restore();
        }
      }

      // Draw Hint Golden Outline if active
      if (s.hintGhost) {
        ctx.save();
        ctx.strokeStyle = '#FACC15';
        ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
        ctx.lineWidth = Math.max(2, cellW * 0.09);
        for (let r = 0; r < s.hintGhost.matrix.length; r++) {
          for (let c = 0; c < s.hintGhost.matrix[r].length; c++) {
            if (!s.hintGhost.matrix[r][c]) continue;
            const hr = s.hintGhost.row + r;
            const hc = s.hintGhost.col + c;
            if (hr >= 0 && hr < ROWS && hc >= 0 && hc < COLS) {
              ctx.beginPath();
              ctx.roundRect(hc * cellW + 2, hr * cellH + 2, cellW - 4, cellH - 4, 4);
              ctx.fill();
              ctx.stroke();
            }
          }
        }
        ctx.restore();
      }

      if (s.active) {
        const nowSec = performance.now() * 0.001;
        const mat = s.active.matrix;
        const ghostR = getGhostRow(s.board, mat, s.active.row, s.active.col);
        for (let r = 0; r < mat.length; r++) {
          for (let c = 0; c < mat[r].length; c++) {
            if (!mat[r][c]) continue;
            const gr = ghostR + r;
            const gc = s.active.col + c;
            if (gr >= 0 && gr < ROWS && gc >= 0 && gc < COLS) {
              drawBlock(gc * cellW, gr * cellH, cellW, s.active.color, true, false);
            }
          }
        }

        // Upward piece-colored glowing aura beams & twinkling 4-point stars above active falling blocks
        const activePalette = BLOCK_COLORS[s.active.color];
        ctx.save();
        for (let r = 0; r < mat.length; r++) {
          for (let c = 0; c < mat[r].length; c++) {
            if (!mat[r][c]) continue;
            const isTopEdge = r === 0 || !mat[r - 1][c];
            if (!isTopEdge) continue;
            const ar = s.active.row + r;
            const ac = s.active.col + c;
            if (ar < 0 || ac < 0 || ac >= COLS) continue;

            const bx = ac * cellW + 2;
            const by = ar * cellH;
            const bw = cellW - 4;
            const beamH = cellH * 1.45;

            const beamGrad = ctx.createLinearGradient(bx, by, bx, by - beamH);
            beamGrad.addColorStop(0, `rgba(${activePalette.rgb}, 0.82)`);
            beamGrad.addColorStop(0.5, `rgba(${activePalette.rgb}, 0.34)`);
            beamGrad.addColorStop(1, `rgba(${activePalette.rgb}, 0)`);
            ctx.fillStyle = beamGrad;
            ctx.fillRect(bx, by - beamH, bw, beamH);

            // Twinkling 4-point stars floating inside the piece-colored beam
            const phase = (nowSec * 1.5 + c * 0.37) % 1;
            const starX = bx + bw * (0.28 + ((c * 0.31) % 0.45));
            const starY = by - beamH * (0.25 + phase * 0.65);
            const starSize = Math.max(2.5, cellW * 0.14);
            ctx.globalAlpha = Math.sin(phase * Math.PI);
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.moveTo(starX, starY - starSize);
            ctx.lineTo(starX + starSize * 0.28, starY - starSize * 0.28);
            ctx.lineTo(starX + starSize, starY);
            ctx.lineTo(starX + starSize * 0.28, starY + starSize * 0.28);
            ctx.lineTo(starX, starY + starSize);
            ctx.lineTo(starX - starSize * 0.28, starY + starSize * 0.28);
            ctx.lineTo(starX - starSize, starY);
            ctx.lineTo(starX - starSize * 0.28, starY - starSize * 0.28);
            ctx.closePath();
            ctx.fill();
            ctx.globalAlpha = 1;
          }
        }
        ctx.restore();

        let topRightCell: { x: number; y: number } | null = null;
        for (let r = 0; r < mat.length; r++) {
          for (let c = 0; c < mat[r].length; c++) {
            if (!mat[r][c]) continue;
            const ar = s.active.row + r;
            const ac = s.active.col + c;
            if (ar >= 0 && ar < ROWS && ac >= 0 && ac < COLS) {
              drawBlock(ac * cellW, ar * cellH, cellW, s.active.color, false, false);
              if (!topRightCell) {
                let rightmost = true;
                for (let cc = c + 1; cc < mat[r].length; cc++) {
                  if (mat[r][cc]) {
                    rightmost = false;
                    break;
                  }
                }
                if (rightmost) {
                  topRightCell = { x: (ac + 1) * cellW - 2, y: ar * cellH + 2 };
                }
              }
            }
          }
        }

        // Crisp white outer silhouette around exposed perimeter edges + corner starburst
        ctx.save();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = Math.max(2, cellW * 0.085);
        ctx.lineCap = 'round';
        for (let r = 0; r < mat.length; r++) {
          for (let c = 0; c < mat[r].length; c++) {
            if (!mat[r][c]) continue;
            const ar = s.active.row + r;
            const ac = s.active.col + c;
            if (ar < 0 || ar >= ROWS || ac < 0 || ac >= COLS) continue;

            const x0 = ac * cellW + 1;
            const y0 = ar * cellH + 1;
            const x1 = (ac + 1) * cellW - 1;
            const y1 = (ar + 1) * cellH - 1;

            ctx.beginPath();
            if (r === 0 || !mat[r - 1][c]) {
              ctx.moveTo(x0, y0);
              ctx.lineTo(x1, y0);
            }
            if (r === mat.length - 1 || !mat[r + 1][c]) {
              ctx.moveTo(x0, y1);
              ctx.lineTo(x1, y1);
            }
            if (c === 0 || !mat[r][c - 1]) {
              ctx.moveTo(x0, y0);
              ctx.lineTo(x0, y1);
            }
            if (c === mat[r].length - 1 || !mat[r][c + 1]) {
              ctx.moveTo(x1, y0);
              ctx.lineTo(x1, y1);
            }
            ctx.stroke();
          }
        }

        if (topRightCell) {
          const flSize = Math.max(5, cellW * 0.28);
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.moveTo(topRightCell.x, topRightCell.y - flSize);
          ctx.lineTo(topRightCell.x + flSize * 0.2, topRightCell.y - flSize * 0.2);
          ctx.lineTo(topRightCell.x + flSize, topRightCell.y);
          ctx.lineTo(topRightCell.x + flSize * 0.2, topRightCell.y + flSize * 0.2);
          ctx.lineTo(topRightCell.x, topRightCell.y + flSize);
          ctx.lineTo(topRightCell.x - flSize * 0.2, topRightCell.y + flSize * 0.2);
          ctx.lineTo(topRightCell.x - flSize, topRightCell.y);
          ctx.lineTo(topRightCell.x - flSize * 0.2, topRightCell.y - flSize * 0.2);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw color-matched flying crystal shards
      if (s.particles.length > 0) {
        ctx.save();
        for (const p of s.particles) {
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
        }
        ctx.restore();
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const s = stateRef.current;

      if (s.particles.length > 0) {
        for (let i = s.particles.length - 1; i >= 0; i--) {
          const p = s.particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 260 * dt;
          p.life -= dt;
          if (p.life <= 0) {
            s.particles.splice(i, 1);
          }
        }
        s.dirty = true;
      }

      if (status === 'PLAYING' && !adModalOpenRef.current) {
        if (s.clearingRows.length > 0) {
          s.clearAnimTimer -= dt;
          if (s.clearAnimTimer <= 0) {
            const removeSet = new Set(s.clearingRows);
            const filtered = s.board.filter((_, idx) => !removeSet.has(idx));
            while (filtered.length < ROWS) {
              filtered.unshift(Array<BlockColor | null>(COLS).fill(null));
            }
            s.board = filtered;
            s.clearingRows = [];
            const { type, nextBag } = pullNextType(s.bag);
            s.bag = nextBag;
            const spawned = spawnPieceFromType(type);
            if (!isValidTetrisPos(s.board, spawned.matrix, spawned.row, spawned.col)) {
              triggerGameOver();
            } else {
              s.active = spawned;
              s.dirty = true;
              syncSidebarUi();
            }
          }
        } else if (s.active) {
          const dropInterval = Math.max(0.09, 0.78 - (s.level - 1) * 0.065);
          s.dropAccumulator += dt;
          if (s.dropAccumulator >= dropInterval) {
            s.dropAccumulator -= dropInterval;
            if (isValidTetrisPos(s.board, s.active.matrix, s.active.row + 1, s.active.col)) {
              s.active.row += 1;
              s.dirty = true;
            } else {
              lockActivePiece();
            }
          } else {
            // Smooth ~24fps star twinkle above active falling piece without extra layout overhead
            s.dirty = Math.floor((now - dt * 1000) / 42) !== Math.floor(now / 42) || s.dirty;
          }
        }
      }

      if (s.dirty) {
        s.dirty = false;
        renderFrame();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [status, lockActivePiece, pullNextType, syncSidebarUi, triggerGameOver]);

  // Desktop keyboard controls
  useEffect(() => {
    if (status !== 'PLAYING') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') moveHorizontal(-1);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') moveHorizontal(1);
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') softDrop();
      else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'KeyX') rotatePiece();
      else if (e.code === 'Space') hardDrop();
      else if (e.code === 'KeyC') holdActivePiece();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [status, moveHorizontal, softDrop, rotatePiece, hardDrop, holdActivePiece]);

  const stopButtonHold = useCallback(() => {
    if (holdTimeoutRef.current !== null) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (holdIntervalRef.current !== null) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (status !== 'PLAYING') {
      stopButtonHold();
    }
    return () => stopButtonHold();
  }, [status, stopButtonHold]);

  const startButtonHold = useCallback(
    (action: () => void, initialDelayMs: number, repeatMs: number) => {
      stopButtonHold();
      action();
      holdTimeoutRef.current = window.setTimeout(() => {
        holdIntervalRef.current = window.setInterval(action, repeatMs);
      }, initialDelayMs);
    },
    [stopButtonHold]
  );

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (status !== 'PLAYING') return;
    if (e.pointerType === 'mouse') {
      if (e.button === 0) rotatePiece();
      else if (e.button === 2) hardDrop();
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    touchStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      originY: e.clientY,
      lastDropY: e.clientY,
      time: performance.now(),
      movedCols: 0,
      didSwipeDown: false,
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (status !== 'PLAYING') return;

    if (e.pointerType === 'mouse') {
      const s = stateRef.current;
      const canvas = canvasRef.current;
      if (!s.active || s.clearingRows.length > 0 || !canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0) return;
      const relX = e.clientX - rect.left;
      const hoveredCol = Math.floor((relX / rect.width) * COLS);
      const pieceCenterOffset = Math.floor(s.active.matrix[0].length / 2);
      const targetCol = hoveredCol - pieceCenterOffset;
      let guard = COLS;
      while (s.active && s.active.col !== targetCol && guard-- > 0) {
        const step = targetCol > s.active.col ? 1 : -1;
        if (!moveHorizontal(step)) break;
      }
      return;
    }

    const start = touchStartRef.current;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dyTotal = e.clientY - start.originY;
    const stepPx = 24;
    const targetCols = Math.trunc(dx / stepPx);
    if (targetCols !== start.movedCols) {
      const diff = targetCols - start.movedCols;
      const dir = diff > 0 ? 1 : -1;
      for (let i = 0; i < Math.abs(diff); i++) moveHorizontal(dir);
      start.movedCols = targetCols;
    }

    const dySinceDrop = e.clientY - start.lastDropY;
    const dropStepPx = 15;
    if (dySinceDrop >= dropStepPx && dyTotal > Math.abs(dx) * 1.1) {
      const steps = Math.min(4, Math.floor(dySinceDrop / dropStepPx));
      for (let i = 0; i < steps; i++) {
        softDrop();
      }
      start.lastDropY += steps * dropStepPx;
      start.didSwipeDown = true;
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || status !== 'PLAYING') return;
    const dx = e.clientX - start.x;
    const dyTotal = e.clientY - start.originY;
    const dt = performance.now() - start.time;
    if (Math.hypot(dx, dyTotal) < 12 && dt < 260) {
      rotatePiece();
    } else if (dyTotal > 68 && dt < 240 && Math.abs(dx) < 55) {
      hardDrop();
    }
  };

  const handleCanvasWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (status !== 'PLAYING') return;
    if (e.deltaY > 10) softDrop();
  };

  return (
    <div className="flex h-full w-full flex-col items-center justify-between gap-2 px-3 pb-safe overflow-hidden">
      {/* Main Responsive Play Stage */}
      <div className="flex min-h-0 flex-1 w-full max-w-4xl items-center justify-center gap-3 sm:gap-6">
        {/* Desktop Left Column: Hold + Stats + Hint */}
        <div className="hidden md:flex w-40 flex-col gap-3">
          <button
            type="button"
            onClick={holdActivePiece}
            className="rounded-2xl border border-blue-400/20 bg-[#131E3A]/90 p-4 text-left hover:border-yellow-300/60 transition-colors cursor-pointer"
          >
            <p className="text-xs font-medium text-blue-200">{t.holdLabel} (C)</p>
            <div className="mt-3 flex h-12 items-center justify-center">
              <MiniTetromino type={holdType} />
            </div>
          </button>

          <div className="rounded-2xl border border-blue-400/20 bg-[#131E3A]/90 p-4 space-y-3">
            <div>
              <p className="text-xs text-blue-200">{t.scoreLabel}</p>
              <p className="font-mono text-xl font-bold tabular-nums text-white">
                {score.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-blue-200">{t.linesLabel}</p>
              <p className="font-mono text-lg font-semibold tabular-nums text-sky-300">
                {lines}
              </p>
            </div>
            <div>
              <p className="text-xs text-blue-200">{t.levelLabel}</p>
              <p className="font-mono text-lg font-semibold tabular-nums text-yellow-300">
                {level}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleUseHint}
            className={`flex h-11 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
              hints > 0
                ? 'border-yellow-400/50 bg-[#131E3A]/90 text-yellow-300 hover:bg-yellow-400/15'
                : 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
            }`}
          >
            <Lightbulb className="h-4 w-4 shrink-0" />
            <span>{hints > 0 ? `${t.hintLabel}: ${hints}` : t.getHintsAd}</span>
          </button>
        </div>

        {/* Mobile Compact Hold + Next + Hint Strip */}
        <div className="flex md:hidden flex-col gap-2 self-start pt-1">
          <button
            type="button"
            onClick={holdActivePiece}
            className="flex h-16 w-14 flex-col items-center justify-center rounded-xl border border-blue-400/20 bg-[#131E3A]/90 p-1.5"
          >
            <span className="text-[10px] font-medium text-blue-200 mb-1">{t.holdLabel}</span>
            <MiniTetromino type={holdType} />
          </button>
          <div className="flex flex-col items-center rounded-xl border border-blue-400/20 bg-[#131E3A]/90 py-2 px-1.5 gap-2">
            <span className="text-[10px] font-medium text-blue-200">{t.nextLabel}</span>
            {nextQueue.slice(0, 2).map((nt, i) => (
              <div key={`${nt}-${i}`} className="flex h-8 items-center justify-center">
                <MiniTetromino type={nt} />
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={handleUseHint}
            className={`flex h-11 w-14 flex-col items-center justify-center rounded-xl border text-[10px] font-bold ${
              hints > 0
                ? 'border-yellow-400/50 bg-[#131E3A]/90 text-yellow-300'
                : 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
            }`}
          >
            <Lightbulb className="h-3.5 w-3.5" />
            <span>{hints > 0 ? hints : '+5'}</span>
          </button>
        </div>

        {/* Isolated 60fps Canvas 10x20 Playfield + Praise Pop */}
        <div className="relative flex h-full max-h-[min(70dvh,600px)] md:max-h-[min(78dvh,640px)] max-w-[calc(100vw-92px)] md:max-w-none aspect-[1/2] items-center justify-center rounded-2xl border-2 border-sky-400/35 bg-[#101B38] p-1.5 sm:p-2 shadow-[0_14px_40px_rgba(0,0,0,0.45)]">
          <canvas
            ref={canvasRef}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerCancel={() => {
              touchStartRef.current = null;
            }}
            onWheel={handleCanvasWheel}
            onContextMenu={(e) => e.preventDefault()}
            className="block h-full w-full rounded-xl touch-none cursor-pointer"
          />

          {praiseWord && (
            <div
              key={praiseWord.key}
              className="pointer-events-none absolute inset-x-0 top-1/3 flex flex-col items-center justify-center animate-praise-pop"
            >
              <span className="font-display text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-white to-sky-200 drop-shadow-[0_3px_0_rgba(15,23,42,0.95)]">
                {praiseWord.text}
              </span>
              {praiseWord.sub && (
                <span className="mt-0.5 rounded-full bg-amber-400/90 px-2.5 py-0.5 font-display text-xs font-extrabold text-slate-950 shadow">
                  {praiseWord.sub}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Desktop Right Column: Next 3 + Mouse Action Buttons */}
        <div className="hidden md:flex w-44 flex-col gap-3">
          <div className="rounded-2xl border border-blue-400/20 bg-[#131E3A]/90 p-4">
            <p className="text-xs font-medium text-blue-200">{t.nextLabel}</p>
            <div className="mt-3 flex flex-col items-center gap-4">
              {nextQueue.map((nt, i) => (
                <div key={`${nt}-${i}`} className="flex h-11 items-center justify-center">
                  <MiniTetromino type={nt} />
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={rotatePiece}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-sky-400 text-xs font-bold text-[#0F172A] hover:bg-sky-300 cursor-pointer"
            >
              <RotateCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={hardDrop}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-yellow-400 text-xs font-bold text-[#0F172A] hover:bg-yellow-300 cursor-pointer"
            >
              <ArrowDownToLine className="h-4 w-4" />
            </button>
          </div>

          <p className="px-1 text-[11px] leading-relaxed text-blue-100/75">
            {t.tetrisHintDesktop}
          </p>
        </div>
      </div>

      {/* Responsive Bottom Thumb Controls */}
      <div className="flex w-full max-w-md items-center justify-between gap-2 md:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Left"
            onPointerDown={(e) => {
              e.preventDefault();
              startButtonHold(() => moveHorizontal(-1), 140, 55);
            }}
            onPointerUp={stopButtonHold}
            onPointerCancel={stopButtonHold}
            onPointerLeave={stopButtonHold}
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-blue-400/25 bg-[#131E3A] text-white active:bg-blue-800 touch-none select-none cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Down"
            onPointerDown={(e) => {
              e.preventDefault();
              startButtonHold(softDrop, 65, 42);
            }}
            onPointerUp={stopButtonHold}
            onPointerCancel={stopButtonHold}
            onPointerLeave={stopButtonHold}
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-blue-400/25 bg-[#131E3A] text-white active:bg-blue-800 touch-none select-none cursor-pointer"
          >
            <ArrowDown className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Right"
            onPointerDown={(e) => {
              e.preventDefault();
              startButtonHold(() => moveHorizontal(1), 140, 55);
            }}
            onPointerUp={stopButtonHold}
            onPointerCancel={stopButtonHold}
            onPointerLeave={stopButtonHold}
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-blue-400/25 bg-[#131E3A] text-white active:bg-blue-800 touch-none select-none cursor-pointer"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Hold"
            onClick={holdActivePiece}
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-blue-400/25 bg-[#131E3A] text-yellow-300 active:bg-blue-800 cursor-pointer"
          >
            <Bookmark className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Hard Drop"
            onClick={hardDrop}
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-yellow-400/40 bg-yellow-400/20 text-yellow-300 active:bg-yellow-400/35 cursor-pointer"
          >
            <ArrowDownToLine className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Rotate"
            onClick={rotatePiece}
            className="flex h-12 w-14 items-center justify-center rounded-xl bg-sky-400 text-[#0F172A] active:bg-sky-300 cursor-pointer"
          >
            <RotateCw className="h-5 w-5" />
          </button>
        </div>
      </div>

      <p className="hidden md:block text-xs text-blue-100/65">{t.tetrisHintTouch}</p>

      {/* Rewarded Ad Modal for +5 Hints */}
      <RewardedAdModal
        open={adModalOpen}
        lang={lang}
        onRewardEarned={(amount) => {
          audio.playLevelUp();
          setHints((h) => h + amount);
          setAdModalOpen(false);
        }}
        onClose={() => setAdModalOpen(false)}
      />
    </div>
  );
}
