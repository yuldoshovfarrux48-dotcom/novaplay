import { Crown, Lightbulb } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PuzzleAudio } from '../puzzle/audio';
import { TRANSLATIONS } from '../puzzle/i18n';
import { buildAdventureLevel } from '../puzzle/levels';
import {
  canAnyPieceFit,
  canPieceFitAnywhere,
  canPlacePuzzlePiece,
  createPuzzleTray,
  findBestPuzzleMove,
  findCompletedLinesAfterPlace,
} from '../puzzle/shapes';
import {
  BlockColor,
  GameEndSummary,
  GameStatus,
  Language,
  PuzzlePiece,
} from '../puzzle/types';
import { BlockCell } from './BlockCell';
import { RewardedAdModal } from './RewardedAdModal';

const GRID_SIZE = 8;
const DRAG_THRESHOLD_PX = 6;

const SPARK_COLOR_CLASSES: Record<BlockColor, string> = {
  cyan: 'bg-sky-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]',
  amber: 'bg-yellow-300 shadow-[0_0_8px_rgba(253,224,71,0.9)]',
  emerald: 'bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.9)]',
  rose: 'bg-rose-300 shadow-[0_0_8px_rgba(253,164,175,0.9)]',
  blue: 'bg-blue-300 shadow-[0_0_8px_rgba(147,197,253,0.9)]',
  orange: 'bg-orange-300 shadow-[0_0_8px_rgba(253,186,116,0.9)]',
  violet: 'bg-purple-300 shadow-[0_0_8px_rgba(216,180,254,0.9)]',
};

interface BlockPuzzleBoardProps {
  isAdventure: boolean;
  adventureLevel: number;
  status: GameStatus;
  lang: Language;
  bestScore: number;
  audio: PuzzleAudio;
  resetSignal: number;
  onLevelComplete: (level: number, score: number, clears: number) => void;
  onGameOver: (summary: GameEndSummary) => void;
  onScoreChange: (score: number, clears: number, combo: number) => void;
}

interface ActiveDrag {
  trayIndex: number;
  piece: PuzzlePiece;
  pointerId: number;
  isTouch: boolean;
  cellPx: number;
  liftY: number;
  startX: number;
  startY: number;
}

interface PraiseCallout {
  word: string;
  combo: number;
  points: number;
  key: number;
}

interface ColorBurstCell {
  id: string;
  row: number;
  col: number;
  color: BlockColor;
}

interface HintHighlight {
  trayIndex: number;
  row: number;
  col: number;
}

interface InnerGridBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

function createEmptyGrid(): (BlockColor | null)[][] {
  return Array.from({ length: GRID_SIZE }, () =>
    Array<BlockColor | null>(GRID_SIZE).fill(null)
  );
}

function getInnerGridBox(boardEl: HTMLElement | null): InnerGridBox | null {
  if (!boardEl) return null;
  const rect = boardEl.getBoundingClientRect();
  if (rect.width <= 0) return null;
  const style = window.getComputedStyle(boardEl);
  const padLeft = parseFloat(style.paddingLeft) || 0;
  const padRight = parseFloat(style.paddingRight) || 0;
  const padTop = parseFloat(style.paddingTop) || 0;
  const padBottom = parseFloat(style.paddingBottom) || 0;
  const borderLeft = parseFloat(style.borderLeftWidth) || 0;
  const borderRight = parseFloat(style.borderRightWidth) || 0;
  const borderTop = parseFloat(style.borderTopWidth) || 0;
  const borderBottom = parseFloat(style.borderBottomWidth) || 0;

  return {
    left: rect.left + borderLeft + padLeft,
    top: rect.top + borderTop + padTop,
    width: Math.max(1, rect.width - borderLeft - borderRight - padLeft - padRight),
    height: Math.max(1, rect.height - borderTop - borderBottom - padTop - padBottom),
  };
}

function getTrayCellPx(piece: PuzzlePiece): number {
  const maxDim = Math.max(piece.matrix.length, piece.matrix[0].length);
  if (maxDim >= 5) return 12;
  if (maxDim === 4) return 14;
  return 16;
}

export function BlockPuzzleBoard({
  isAdventure,
  adventureLevel,
  status,
  lang,
  bestScore,
  audio,
  resetSignal,
  onLevelComplete,
  onGameOver,
  onScoreChange,
}: BlockPuzzleBoardProps) {
  const t = TRANSLATIONS[lang];
  const boardRef = useRef<HTMLDivElement | null>(null);
  const dragGhostRef = useRef<HTMLDivElement | null>(null);
  const innerBoxRef = useRef<InnerGridBox | null>(null);
  const activeDragRef = useRef<ActiveDrag | null>(null);
  const cleanupDragRef = useRef<(() => void) | null>(null);
  const hoverAnchorRef = useRef<{ row: number; col: number } | null>(null);
  const praiseCounterRef = useRef(0);

  const [grid, setGrid] = useState<(BlockColor | null)[][]>(createEmptyGrid);
  const [tray, setTray] = useState<(PuzzlePiece | null)[]>(() => createPuzzleTray());
  const [clearingCells, setClearingCells] = useState<Set<string>>(new Set());
  const [colorBursts, setColorBursts] = useState<ColorBurstCell[]>([]);
  const [selectedTrayIdx, setSelectedTrayIdx] = useState<number | null>(null);
  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const [hoverAnchor, setHoverAnchor] = useState<{ row: number; col: number } | null>(null);

  const [hints, setHints] = useState(3);
  const [hintHighlight, setHintHighlight] = useState<HintHighlight | null>(null);
  const [adModalOpen, setAdModalOpen] = useState(false);

  const [score, setScore] = useState(0);
  const [clears, setClears] = useState(0);
  const [targetClears, setTargetClears] = useState(0);
  const [hardBias, setHardBias] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [praise, setPraise] = useState<PraiseCallout | null>(null);
  const [isLocked, setIsLocked] = useState(false);

  const gridRef = useRef(grid);
  gridRef.current = grid;

  // Reset or load level cleanly (3 fresh hints per level)
  useEffect(() => {
    cleanupDragRef.current?.();
    cleanupDragRef.current = null;
    if (isAdventure) {
      const cfg = buildAdventureLevel(adventureLevel);
      const startGrid = cfg.grid.map((r) => [...r]);
      setGrid(startGrid);
      setTray(createPuzzleTray(startGrid, cfg.hardBias));
      setTargetClears(cfg.targetLines);
      setHardBias(cfg.hardBias);
    } else {
      const empty = createEmptyGrid();
      setGrid(empty);
      setTray(createPuzzleTray(empty, 0));
      setTargetClears(0);
      setHardBias(0);
    }
    setClearingCells(new Set());
    setColorBursts([]);
    setSelectedTrayIdx(null);
    setActiveDrag(null);
    activeDragRef.current = null;
    hoverAnchorRef.current = null;
    setHoverAnchor(null);
    setHints(3);
    setHintHighlight(null);
    setAdModalOpen(false);
    setScore(0);
    setClears(0);
    setCombo(0);
    setMaxCombo(0);
    setPraise(null);
    setIsLocked(false);
    onScoreChange(0, 0, 0);
  }, [resetSignal, isAdventure, adventureLevel, onScoreChange]);

  useEffect(() => {
    if (status !== 'PLAYING') {
      cleanupDragRef.current?.();
      cleanupDragRef.current = null;
    }
    return () => {
      cleanupDragRef.current?.();
      cleanupDragRef.current = null;
    };
  }, [status]);

  const activePiece = useMemo(() => {
    if (activeDrag) return activeDrag.piece;
    if (selectedTrayIdx !== null) return tray[selectedTrayIdx] ?? null;
    return null;
  }, [activeDrag, selectedTrayIdx, tray]);

  const computeAnchorForPoint = useCallback(
    (
      clientX: number,
      clientY: number,
      piece: PuzzlePiece,
      liftY: number,
      boxOverride?: InnerGridBox | null
    ) => {
      const box = boxOverride ?? getInnerGridBox(boardRef.current);
      if (!box || box.width <= 0) return null;
      const cellSize = box.width / GRID_SIZE;
      const targetX = clientX;
      const targetY = clientY - liftY;

      if (
        targetX < box.left - cellSize * 0.85 ||
        targetX > box.left + box.width + cellSize * 0.85 ||
        targetY < box.top - cellSize * 0.85 ||
        targetY > box.top + box.height + cellSize * 0.85
      ) {
        return null;
      }

      const pieceCols = piece.matrix[0].length;
      const pieceRows = piece.matrix.length;
      const exactCol = (targetX - box.left - (pieceCols * cellSize) / 2) / cellSize;
      const exactRow = (targetY - box.top - (pieceRows * cellSize) / 2) / cellSize;

      const baseRow = Math.round(exactRow);
      const baseCol = Math.round(exactCol);
      const currentGrid = gridRef.current;

      if (canPlacePuzzlePiece(currentGrid, piece.matrix, baseRow, baseCol)) {
        return { row: baseRow, col: baseCol };
      }

      let bestCandidate: { row: number; col: number; dist: number } | null = null;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const r = baseRow + dr;
          const c = baseCol + dc;
          const dist = Math.hypot(r - exactRow, c - exactCol);
          if (dist <= 0.72 && canPlacePuzzlePiece(currentGrid, piece.matrix, r, c)) {
            if (!bestCandidate || dist < bestCandidate.dist) {
              bestCandidate = { row: r, col: c, dist };
            }
          }
        }
      }

      return bestCandidate ? { row: bestCandidate.row, col: bestCandidate.col } : null;
    },
    []
  );

  const setHoverIfChanged = useCallback((next: { row: number; col: number } | null) => {
    const prev = hoverAnchorRef.current;
    if (prev === null && next === null) return;
    if (prev && next && prev.row === next.row && prev.col === next.col) return;
    hoverAnchorRef.current = next;
    setHoverAnchor(next);
  }, []);

  const hintCellKeys = useMemo(() => {
    const keys = new Set<string>();
    if (!hintHighlight) return keys;
    const p = tray[hintHighlight.trayIndex];
    if (!p) return keys;
    for (let r = 0; r < p.matrix.length; r++) {
      for (let c = 0; c < p.matrix[r].length; c++) {
        if (p.matrix[r][c]) {
          keys.add(`${hintHighlight.row + r}-${hintHighlight.col + c}`);
        }
      }
    }
    return keys;
  }, [hintHighlight, tray]);

  const previewInfo = useMemo(() => {
    if (!activePiece || !hoverAnchor) {
      return {
        ghostKeys: new Set<string>(),
        clearHighlightKeys: new Set<string>(),
      };
    }
    if (!canPlacePuzzlePiece(grid, activePiece.matrix, hoverAnchor.row, hoverAnchor.col)) {
      return {
        ghostKeys: new Set<string>(),
        clearHighlightKeys: new Set<string>(),
      };
    }

    const ghostKeys = new Set<string>();
    for (let r = 0; r < activePiece.matrix.length; r++) {
      for (let c = 0; c < activePiece.matrix[r].length; c++) {
        if (activePiece.matrix[r][c]) {
          ghostKeys.add(`${hoverAnchor.row + r}-${hoverAnchor.col + c}`);
        }
      }
    }

    const { fullRows, fullCols } = findCompletedLinesAfterPlace(
      grid,
      activePiece.matrix,
      hoverAnchor.row,
      hoverAnchor.col
    );
    const clearHighlightKeys = new Set<string>();
    for (const r of fullRows) {
      for (let c = 0; c < GRID_SIZE; c++) clearHighlightKeys.add(`${r}-${c}`);
    }
    for (const c of fullCols) {
      for (let r = 0; r < GRID_SIZE; r++) clearHighlightKeys.add(`${r}-${c}`);
    }

    return { ghostKeys, clearHighlightKeys };
  }, [activePiece, hoverAnchor, grid]);

  const placePieceAt = useCallback(
    (trayIdx: number, row: number, col: number) => {
      const piece = tray[trayIdx];
      if (!piece || isLocked || status !== 'PLAYING') return false;
      if (!canPlacePuzzlePiece(grid, piece.matrix, row, col)) return false;

      const nextGrid = grid.map((r) => [...r]);
      for (let r = 0; r < piece.matrix.length; r++) {
        for (let c = 0; c < piece.matrix[r].length; c++) {
          if (piece.matrix[r][c]) {
            nextGrid[row + r][col + c] = piece.color;
          }
        }
      }

      const fullRows: number[] = [];
      const fullCols: number[] = [];
      for (let r = 0; r < GRID_SIZE; r++) {
        if (nextGrid[r].every((cell) => cell !== null)) fullRows.push(r);
      }
      for (let c = 0; c < GRID_SIZE; c++) {
        let ok = true;
        for (let r = 0; r < GRID_SIZE; r++) {
          if (nextGrid[r][c] === null) {
            ok = false;
            break;
          }
        }
        if (ok) fullCols.push(c);
      }

      const linesCleared = fullRows.length + fullCols.length;
      const nextTray = [...tray];
      nextTray[trayIdx] = null;

      setSelectedTrayIdx(null);
      setHintHighlight(null);
      setHoverIfChanged(null);

      if (linesCleared > 0) {
        const nextCombo = combo + 1;
        const nextMaxCombo = Math.max(maxCombo, nextCombo);
        const lineBonus = linesCleared * linesCleared * 15 * nextCombo;
        const pointsEarned = piece.cellCount + lineBonus;
        const nextScore = score + pointsEarned;
        const nextClears = clears + linesCleared;

        const clearSet = new Set<string>();
        const bursts: ColorBurstCell[] = [];
        const stamp = Date.now();

        for (const r of fullRows) {
          for (let c = 0; c < GRID_SIZE; c++) {
            const key = `${r}-${c}`;
            if (!clearSet.has(key)) {
              clearSet.add(key);
              const cellColor = nextGrid[r][c];
              if (cellColor) {
                bursts.push({ id: `${stamp}-${key}`, row: r, col: c, color: cellColor });
              }
            }
          }
        }
        for (const c of fullCols) {
          for (let r = 0; r < GRID_SIZE; r++) {
            const key = `${r}-${c}`;
            if (!clearSet.has(key)) {
              clearSet.add(key);
              const cellColor = nextGrid[r][c];
              if (cellColor) {
                bursts.push({ id: `${stamp}-${key}`, row: r, col: c, color: cellColor });
              }
            }
          }
        }

        setGrid(nextGrid);
        setClearingCells(clearSet);
        setColorBursts(bursts);
        setIsLocked(true);
        setScore(nextScore);
        setClears(nextClears);
        setCombo(nextCombo);
        setMaxCombo(nextMaxCombo);
        audio.playClear(linesCleared + (nextCombo > 1 ? 1 : 0));

        const words = t.praiseWords;
        const wordIdx =
          linesCleared >= 2 || nextCombo >= 3
            ? Math.min(words.length - 1, 1 + ((praiseCounterRef.current + linesCleared) % (words.length - 1)))
            : praiseCounterRef.current % words.length;
        praiseCounterRef.current += 1;

        setPraise({
          word: words[wordIdx],
          combo: nextCombo,
          points: pointsEarned,
          key: stamp,
        });

        window.setTimeout(() => {
          setColorBursts([]);
        }, 440);

        window.setTimeout(() => {
          const clearedGrid = nextGrid.map((r) => [...r]);
          for (const r of fullRows) {
            for (let c = 0; c < GRID_SIZE; c++) clearedGrid[r][c] = null;
          }
          for (const c of fullCols) {
            for (let r = 0; r < GRID_SIZE; r++) clearedGrid[r][c] = null;
          }
          setGrid(clearedGrid);
          setClearingCells(new Set());

          onScoreChange(nextScore, nextClears, nextCombo);

          if (isAdventure && nextClears >= targetClears) {
            audio.playLevelUp();
            setIsLocked(false);
            onLevelComplete(adventureLevel, nextScore, nextClears);
            return;
          }

          const allUsed = nextTray.every((item) => item === null);
          const finalTray = allUsed ? createPuzzleTray(clearedGrid, hardBias) : nextTray;
          setTray(finalTray);
          setIsLocked(false);

          if (!canAnyPieceFit(clearedGrid, finalTray)) {
            audio.playGameOver();
            onGameOver({
              mode: isAdventure ? 'adventure' : 'puzzle8x8',
              score: nextScore,
              bestScore: Math.max(bestScore, nextScore),
              isNewBest: nextScore > bestScore,
              linesOrClears: nextClears,
              levelOrMaxCombo: isAdventure ? adventureLevel : nextMaxCombo,
            });
          }
        }, 220);
      } else {
        const nextScore = score + piece.cellCount;
        setGrid(nextGrid);
        setScore(nextScore);
        setCombo(0);
        onScoreChange(nextScore, clears, 0);
        audio.playPlace();

        const allUsed = nextTray.every((item) => item === null);
        const finalTray = allUsed ? createPuzzleTray(nextGrid, hardBias) : nextTray;
        setTray(finalTray);

        if (!canAnyPieceFit(nextGrid, finalTray)) {
          setIsLocked(true);
          window.setTimeout(() => {
            audio.playGameOver();
            onGameOver({
              mode: isAdventure ? 'adventure' : 'puzzle8x8',
              score: nextScore,
              bestScore: Math.max(bestScore, nextScore),
              isNewBest: nextScore > bestScore,
              linesOrClears: clears,
              levelOrMaxCombo: isAdventure ? adventureLevel : maxCombo,
            });
          }, 340);
        }
      }

      return true;
    },
    [
      tray,
      isLocked,
      status,
      grid,
      combo,
      maxCombo,
      score,
      clears,
      audio,
      t.praiseWords,
      onScoreChange,
      isAdventure,
      targetClears,
      onLevelComplete,
      adventureLevel,
      hardBias,
      bestScore,
      onGameOver,
      setHoverIfChanged,
    ]
  );

  const placePieceAtRef = useRef(placePieceAt);
  placePieceAtRef.current = placePieceAt;

  const handleUseHint = () => {
    if (isLocked || status !== 'PLAYING') return;
    if (hints <= 0) {
      setAdModalOpen(true);
      return;
    }
    const best = findBestPuzzleMove(grid, tray);
    if (!best) return;
    audio.playRotate();
    setHints((h) => Math.max(0, h - 1));
    setHintHighlight(best);
    setSelectedTrayIdx(best.trayIndex);
    setHoverIfChanged({ row: best.row, col: best.col });
  };

  const handleTrayPointerDown = (
    idx: number,
    piece: PuzzlePiece,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (isLocked || status !== 'PLAYING') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();

    cleanupDragRef.current?.();

    const innerBox = getInnerGridBox(boardRef.current);
    innerBoxRef.current = innerBox;
    const cellPx = innerBox ? innerBox.width / GRID_SIZE : 40;
    const isTouch = e.pointerType === 'touch';
    const liftY = isTouch ? Math.max(54, cellPx * 1.45) : 0;

    const dragInfo: ActiveDrag = {
      trayIndex: idx,
      piece,
      pointerId: e.pointerId,
      isTouch,
      cellPx,
      liftY,
      startX: e.clientX,
      startY: e.clientY,
    };

    let hasStartedDrag = false;
    activeDragRef.current = dragInfo;

    const finishDrag = () => {
      window.removeEventListener('pointermove', onWindowMove);
      window.removeEventListener('pointerup', onWindowUp);
      window.removeEventListener('pointercancel', onWindowCancel);
      window.removeEventListener('blur', onWindowCancel);
      cleanupDragRef.current = null;
    };

    const onWindowMove = (ev: PointerEvent) => {
      if (ev.pointerId !== dragInfo.pointerId) return;
      const dist = Math.hypot(ev.clientX - dragInfo.startX, ev.clientY - dragInfo.startY);

      if (!hasStartedDrag && dist >= DRAG_THRESHOLD_PX) {
        hasStartedDrag = true;
        setSelectedTrayIdx(idx);
        setActiveDrag({ ...dragInfo, startX: ev.clientX, startY: ev.clientY });
      }

      if (hasStartedDrag) {
        if (dragGhostRef.current) {
          dragGhostRef.current.style.transform = `translate3d(${ev.clientX}px, ${
            ev.clientY - dragInfo.liftY
          }px, 0) translate(-50%, -50%)`;
        }
        const anchor = computeAnchorForPoint(
          ev.clientX,
          ev.clientY,
          dragInfo.piece,
          dragInfo.liftY,
          innerBoxRef.current
        );
        setHoverIfChanged(anchor);
      }
    };

    const onWindowUp = (ev: PointerEvent) => {
      if (ev.pointerId !== dragInfo.pointerId) return;
      finishDrag();
      activeDragRef.current = null;

      if (hasStartedDrag) {
        const anchor = computeAnchorForPoint(
          ev.clientX,
          ev.clientY,
          dragInfo.piece,
          dragInfo.liftY,
          innerBoxRef.current
        );
        setActiveDrag(null);
        if (anchor) {
          placePieceAtRef.current(dragInfo.trayIndex, anchor.row, anchor.col);
        } else {
          setHoverIfChanged(null);
        }
      } else {
        setActiveDrag(null);
        setHoverIfChanged(null);
        setSelectedTrayIdx((prev) => (prev === idx ? null : idx));
      }
    };

    const onWindowCancel = () => {
      finishDrag();
      activeDragRef.current = null;
      setActiveDrag(null);
      setHoverIfChanged(null);
    };

    cleanupDragRef.current = finishDrag;
    window.addEventListener('pointermove', onWindowMove, { passive: true });
    window.addEventListener('pointerup', onWindowUp);
    window.addEventListener('pointercancel', onWindowCancel);
    window.addEventListener('blur', onWindowCancel);
  };

  const handleBoardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeDragRef.current || selectedTrayIdx === null || isLocked || status !== 'PLAYING') {
      return;
    }
    const piece = tray[selectedTrayIdx];
    if (!piece) return;
    const anchor = computeAnchorForPoint(e.clientX, e.clientY, piece, 0);
    setHoverIfChanged(anchor);
  };

  const handleBoardPointerLeave = () => {
    if (!activeDragRef.current) {
      setHoverIfChanged(null);
    }
  };

  const handleBoardClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (activeDragRef.current || selectedTrayIdx === null || isLocked || status !== 'PLAYING') {
      return;
    }
    const piece = tray[selectedTrayIdx];
    if (!piece) return;
    const anchor = computeAnchorForPoint(e.clientX, e.clientY, piece, 0);
    if (anchor) {
      placePieceAt(selectedTrayIdx, anchor.row, anchor.col);
    }
  };

  const levelPercent =
    isAdventure && targetClears > 0
      ? Math.min(100, Math.round((clears / targetClears) * 100))
      : 0;

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center gap-2 sm:gap-2.5 px-3 pb-safe">
      {/* Top Info + Hint Action Row */}
      <div className="flex w-[min(92vw,460px)] lg:w-[min(88vw,480px)] items-center justify-between gap-2">
        {isAdventure ? (
          <div className="flex flex-1 items-center gap-2.5 rounded-xl border border-white/15 bg-[#131E3A]/85 px-3 py-2">
            <span className="font-display text-xs sm:text-sm font-bold text-yellow-300 whitespace-nowrap">
              {t.levelLabel} {adventureLevel}
            </span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-900/80">
              <div
                className="h-full rounded-full bg-gradient-to-r from-yellow-400 to-emerald-400 transition-transform duration-200 origin-left"
                style={{ transform: `scaleX(${levelPercent / 100})` }}
              />
            </div>
            <span className="font-mono text-xs font-bold tabular-nums text-white whitespace-nowrap">
              {clears}/{targetClears}
            </span>
          </div>
        ) : (
          <p className="flex-1 text-[11px] sm:text-xs text-blue-100/80 truncate">
            {t.puzzleHint}
          </p>
        )}

        {/* Hint Button: 3 per level -> Rewarded Ad (+5) when 0 */}
        <button
          type="button"
          onClick={handleUseHint}
          className={`flex h-9 sm:h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors shrink-0 cursor-pointer ${
            hints > 0
              ? 'border-yellow-400/50 bg-[#131E3A]/90 text-yellow-300 hover:bg-yellow-400/15'
              : 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
          }`}
        >
          <Lightbulb className="h-4 w-4 shrink-0" />
          <span className="whitespace-nowrap">
            {hints > 0 ? `${t.hintLabel}: ${hints}` : t.getHintsAd}
          </span>
        </button>
      </div>

      {/* 8x8 Grid Board + Color Particle Trails + Praise Callout */}
      <div className="relative">
        <div
          ref={boardRef}
          onPointerMove={handleBoardPointerMove}
          onPointerLeave={handleBoardPointerLeave}
          onClick={handleBoardClick}
          className="relative grid grid-cols-8 grid-rows-8 gap-1 rounded-2xl border-2 border-sky-400/35 bg-[#101B38] p-2 shadow-[0_14px_40px_rgba(0,0,0,0.45)] w-[min(92vw,46dvh,420px)] sm:w-[min(86vw,50dvh,450px)] lg:w-[min(84vw,54dvh,470px)] aspect-square touch-none cursor-pointer"
        >
          {grid.map((rowArr, r) =>
            rowArr.map((cellColor, c) => {
              const key = `${r}-${c}`;
              const isGhost = previewInfo.ghostKeys.has(key);
              const isClearHighlight = previewInfo.clearHighlightKeys.has(key);
              const isClearing = clearingCells.has(key);
              const isHintCell = hintCellKeys.has(key) && cellColor === null;

              return (
                <div
                  key={key}
                  className={`relative h-full w-full ${
                    isHintCell ? 'ring-2 ring-yellow-300 rounded-[6px] animate-hint-pulse' : ''
                  }`}
                >
                  <BlockCell
                    color={cellColor}
                    ghostColor={isGhost ? activePiece?.color ?? null : null}
                    willClearHighlight={isClearHighlight}
                    clearing={isClearing}
                  />
                </div>
              );
            })
          )}

          {/* Color-matched trailing sparks when blocks clear */}
          {colorBursts.length > 0 && (
            <div className="pointer-events-none absolute inset-2 grid grid-cols-8 grid-rows-8 gap-1">
              {colorBursts.map((b) => (
                <div
                  key={b.id}
                  style={{ gridRowStart: b.row + 1, gridColumnStart: b.col + 1 }}
                  className="relative flex items-center justify-center"
                >
                  <span
                    className={`absolute h-2 w-2 rounded-full animate-spark-0 ${SPARK_COLOR_CLASSES[b.color]}`}
                  />
                  <span
                    className={`absolute h-2.5 w-2.5 rounded-sm animate-spark-1 ${SPARK_COLOR_CLASSES[b.color]}`}
                  />
                  <span
                    className={`absolute h-2 w-2 rounded-full animate-spark-2 ${SPARK_COLOR_CLASSES[b.color]}`}
                  />
                  <span
                    className={`absolute h-1.5 w-1.5 rounded-full animate-spark-3 ${SPARK_COLOR_CLASSES[b.color]}`}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Vibrant Praise Word + Combo Callout Overlay */}
        {praise && (
          <div
            key={praise.key}
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center animate-praise-pop"
          >
            {praise.combo > 1 && (
              <div className="mb-1 flex items-center gap-1.5 font-display text-lg sm:text-xl font-black tracking-wide text-yellow-300 drop-shadow-[0_3px_0_rgba(15,23,42,0.85)]">
                <Crown className="h-5 w-5 fill-yellow-400 text-yellow-200" />
                <span>
                  {t.comboWord} {praise.combo}
                </span>
              </div>
            )}
            <span className="font-display text-3xl sm:text-4xl font-black tracking-wide text-white drop-shadow-[0_4px_0_rgba(23,37,84,0.95)]">
              {praise.word}
            </span>
            <span className="mt-0.5 font-mono text-sm font-bold text-emerald-300 drop-shadow-[0_2px_0_rgba(15,23,42,0.9)]">
              +{praise.points}
            </span>
          </div>
        )}
      </div>

      {/* 3-Piece Tray */}
      <div className="grid w-[min(94vw,470px)] lg:w-[min(88vw,500px)] grid-cols-3 gap-2 sm:gap-3">
        {tray.map((piece, idx) => {
          const isBeingDragged = activeDrag?.trayIndex === idx;
          const isSelected = selectedTrayIdx === idx && !isBeingDragged;
          const isHinted = hintHighlight?.trayIndex === idx;
          const canFit = piece ? canPieceFitAnywhere(grid, piece.matrix) : false;
          const miniPx = piece ? getTrayCellPx(piece) : 14;

          return (
            <div
              key={piece ? piece.uid : `empty-${idx}`}
              className="flex h-[84px] sm:h-[102px] lg:h-[110px] items-center justify-center rounded-2xl border border-blue-400/20 bg-[#101B38]/85 p-1.5 sm:p-2 shadow-inner"
            >
              {piece && (
                <button
                  type="button"
                  onPointerDown={(e) => handleTrayPointerDown(idx, piece, e)}
                  className={`flex h-full w-full items-center justify-center rounded-xl touch-none select-none cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-yellow-300 transition-colors ${
                    isBeingDragged ? 'opacity-0 pointer-events-none' : ''
                  } ${
                    isHinted
                      ? 'bg-yellow-400/20 ring-2 ring-yellow-300 animate-hint-pulse'
                      : isSelected
                        ? 'bg-blue-700/60 ring-2 ring-yellow-300'
                        : 'hover:bg-blue-900/45'
                  } ${!canFit ? 'opacity-40' : ''}`}
                >
                  <div
                    className="grid gap-[2px] pointer-events-none"
                    style={{
                      gridTemplateColumns: `repeat(${piece.matrix[0].length}, ${miniPx}px)`,
                      gridTemplateRows: `repeat(${piece.matrix.length}, ${miniPx}px)`,
                    }}
                  >
                    {piece.matrix.map((rowArr, r) =>
                      rowArr.map((val, c) => (
                        <div
                          key={`${r}-${c}`}
                          style={{ width: `${miniPx}px`, height: `${miniPx}px` }}
                        >
                          {val ? <BlockCell color={piece.color} /> : null}
                        </div>
                      ))
                    )}
                  </div>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* GPU-Composited Floating Drag Ghost */}
      {activeDrag && (
        <div
          ref={dragGhostRef}
          className="pointer-events-none fixed left-0 top-0 z-40 will-change-transform"
          style={{
            transform: `translate3d(${activeDrag.startX}px, ${
              activeDrag.startY - activeDrag.liftY
            }px, 0) translate(-50%, -50%)`,
          }}
        >
          <div
            className="grid gap-[3px] opacity-95"
            style={{
              gridTemplateColumns: `repeat(${activeDrag.piece.matrix[0].length}, ${Math.max(
                24,
                Math.round(activeDrag.cellPx * 0.88)
              )}px)`,
              gridTemplateRows: `repeat(${activeDrag.piece.matrix.length}, ${Math.max(
                24,
                Math.round(activeDrag.cellPx * 0.88)
              )}px)`,
            }}
          >
            {activeDrag.piece.matrix.map((rowArr, r) =>
              rowArr.map((val, c) => (
                <div key={`${r}-${c}`} className="h-full w-full">
                  {val ? <BlockCell color={activeDrag.piece.color} /> : null}
                </div>
              ))
            )}
          </div>
        </div>
      )}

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
