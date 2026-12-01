import { Crown, Flame, Lightbulb, RefreshCw, Sparkles, Star } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PuzzleAudio } from '../puzzle/audio';
import { TRANSLATIONS } from '../puzzle/i18n';
import { buildAdventureLevel } from '../puzzle/levels';
import {
  BLOCK_COLORS,
  canAnyPieceFit,
  canPieceFitAnywhere,
  canPlacePuzzlePiece,
  createPuzzleTray,
  findBestPuzzleMove,
  findCompletedLinesAfterPlace,
  rescueStuckTray,
} from '../puzzle/shapes';
import {
  BlockColor,
  GameEndSummary,
  GameStatus,
  Language,
  PuzzlePiece,
} from '../puzzle/types';
import { BlockCell, WhiteOutlineEdges } from './BlockCell';
import { RewardedAdModal } from './RewardedAdModal';

const GRID_SIZE = 8;
const DRAG_THRESHOLD_PX = 6;

interface BlockPuzzleBoardProps {
  isAdventure: boolean;
  adventureLevel: number;
  status: GameStatus;
  lang: Language;
  bestScore: number;
  bonusStartingHints?: number;
  audio: PuzzleAudio;
  resetSignal: number;
  onLevelComplete: (level: number, score: number, clears: number, maxCombo?: number) => void;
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
  bonusLabel?: string;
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
  bonusStartingHints = 0,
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
  const [clearingLines, setClearingLines] = useState<{
    rows: Array<{ index: number; gradient: string }>;
    cols: Array<{ index: number; gradient: string }>;
  }>({
    rows: [],
    cols: [],
  });
  const [colorBursts, setColorBursts] = useState<ColorBurstCell[]>([]);
  const [placedOutlines, setPlacedOutlines] = useState<Map<string, WhiteOutlineEdges>>(
    () => new Map()
  );
  const [placedStarKey, setPlacedStarKey] = useState<string | null>(null);
  const [placedAuraCells, setPlacedAuraCells] = useState<
    Array<{ id: string; row: number; col: number; color: BlockColor }>
  >([]);
  const placedFlashTimerRef = useRef<number | null>(null);
  const [selectedTrayIdx, setSelectedTrayIdx] = useState<number | null>(null);
  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const [hoverAnchor, setHoverAnchor] = useState<{ row: number; col: number } | null>(null);

  const [hints, setHints] = useState(() => 3 + bonusStartingHints);
  const [hintHighlight, setHintHighlight] = useState<HintHighlight | null>(null);
  const [adModalOpen, setAdModalOpen] = useState(false);
  const [adContext, setAdContext] = useState<'hints' | 'revive'>('hints');
  const [secondChanceOpen, setSecondChanceOpen] = useState(false);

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
    setClearingLines({ rows: [], cols: [] });
    setColorBursts([]);
    if (placedFlashTimerRef.current !== null) {
      window.clearTimeout(placedFlashTimerRef.current);
      placedFlashTimerRef.current = null;
    }
    setPlacedOutlines(new Map());
    setPlacedStarKey(null);
    setPlacedAuraCells([]);
    setSelectedTrayIdx(null);
    setActiveDrag(null);
    activeDragRef.current = null;
    hoverAnchorRef.current = null;
    setHoverAnchor(null);
    setHints(3 + bonusStartingHints);
    setHintHighlight(null);
    setAdModalOpen(false);
    setAdContext('hints');
    setSecondChanceOpen(false);
    setScore(0);
    setClears(0);
    setCombo(0);
    setMaxCombo(0);
    setPraise(null);
    setIsLocked(false);
    onScoreChange(0, 0, 0);
  }, [resetSignal, isAdventure, adventureLevel, bonusStartingHints, onScoreChange]);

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

      // Compute white outer silhouette, top-right starburst cell & top-edge piece-colored aura cells
      const m = piece.matrix;
      const outlineMap = new Map<string, WhiteOutlineEdges>();
      const auraCells: Array<{ id: string; row: number; col: number; color: BlockColor }> = [];
      const flashStamp = Date.now();
      let starKey: string | null = null;
      for (let r = 0; r < m.length; r++) {
        for (let c = 0; c < m[r].length; c++) {
          if (!m[r][c]) continue;
          const gr = row + r;
          const gc = col + c;
          const k = `${gr}-${gc}`;
          const isTop = r === 0 || !m[r - 1][c];
          outlineMap.set(k, {
            top: isTop,
            bottom: r === m.length - 1 || !m[r + 1][c],
            left: c === 0 || !m[r][c - 1],
            right: c === m[r].length - 1 || !m[r][c + 1],
          });
          if (isTop) {
            auraCells.push({ id: `${flashStamp}-${k}`, row: gr, col: gc, color: piece.color });
          }
          if (!starKey && isTop) {
            // Pick rightmost cell in the highest occupied row
            let isRightmostInRow = true;
            for (let cc = c + 1; cc < m[r].length; cc++) {
              if (m[r][cc]) {
                isRightmostInRow = false;
                break;
              }
            }
            if (isRightmostInRow) starKey = k;
          }
        }
      }
      if (placedFlashTimerRef.current !== null) {
        window.clearTimeout(placedFlashTimerRef.current);
      }
      setPlacedOutlines(outlineMap);
      setPlacedStarKey(starKey);
      setPlacedAuraCells(auraCells);
      placedFlashTimerRef.current = window.setTimeout(() => {
        setPlacedOutlines(new Map());
        setPlacedStarKey(null);
        setPlacedAuraCells([]);
        placedFlashTimerRef.current = null;
      }, 320);

      if (linesCleared > 0) {
        const nextCombo = combo + 1;
        const nextMaxCombo = Math.max(maxCombo, nextCombo);
        const lineBonus = linesCleared * linesCleared * 15 * nextCombo;
        const feverBonus = nextCombo >= 3 ? Math.round(lineBonus * 0.5) : 0;

        // Check if clearing these rows & cols leaves the entire 8x8 board empty (ALL CLEAR jackpot)
        const fullRowSet = new Set(fullRows);
        const fullColSet = new Set(fullCols);
        let willBeAllClear = true;
        for (let r = 0; r < GRID_SIZE && willBeAllClear; r++) {
          if (fullRowSet.has(r)) continue;
          for (let c = 0; c < GRID_SIZE; c++) {
            if (!fullColSet.has(c) && nextGrid[r][c] !== null) {
              willBeAllClear = false;
              break;
            }
          }
        }

        const allClearBonus = willBeAllClear ? 300 : 0;
        const earnedHintFromCombo = nextCombo >= 3 && nextCombo % 3 === 0 ? 1 : 0;
        const earnedHintFromAllClear = willBeAllClear ? 1 : 0;
        const totalHintsEarned = earnedHintFromCombo + earnedHintFromAllClear;

        const pointsEarned = piece.cellCount + lineBonus + feverBonus + allClearBonus;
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

        const rowBeams = fullRows.map((r) => {
          const stops = Array.from({ length: GRID_SIZE }, (_, c) => {
            const colKey = nextGrid[r][c] ?? piece.color;
            const pct = Math.round((c / (GRID_SIZE - 1)) * 100);
            return `rgba(${BLOCK_COLORS[colKey].rgb}, 0.92) ${pct}%`;
          });
          return {
            index: r,
            gradient: `linear-gradient(90deg, ${stops.join(', ')})`,
          };
        });

        const colBeams = fullCols.map((c) => {
          const stops = Array.from({ length: GRID_SIZE }, (_, r) => {
            const colKey = nextGrid[r][c] ?? piece.color;
            const pct = Math.round((r / (GRID_SIZE - 1)) * 100);
            return `rgba(${BLOCK_COLORS[colKey].rgb}, 0.92) ${pct}%`;
          });
          return {
            index: c,
            gradient: `linear-gradient(180deg, ${stops.join(', ')})`,
          };
        });

        setGrid(nextGrid);
        setClearingCells(clearSet);
        setClearingLines({ rows: rowBeams, cols: colBeams });
        setColorBursts(bursts);
        setIsLocked(true);
        setScore(nextScore);
        setClears(nextClears);
        setCombo(nextCombo);
        setMaxCombo(nextMaxCombo);
        if (totalHintsEarned > 0) {
          setHints((h) => h + totalHintsEarned);
        }
        if (willBeAllClear) {
          audio.playLevelUp();
        } else {
          audio.playClear(linesCleared, nextCombo);
        }

        const words = t.praiseWords;
        const wordIdx =
          linesCleared >= 2 || nextCombo >= 2
            ? (praiseCounterRef.current + linesCleared + nextCombo) % words.length
            : praiseCounterRef.current % words.length;
        praiseCounterRef.current += 1;

        const bonusLabel = willBeAllClear
          ? `${t.allClearTitle} +300 · ${t.bonusHintEarned}`
          : totalHintsEarned > 0
            ? t.bonusHintEarned
            : nextCombo >= 3
              ? `${t.feverBadge} +50%`
              : undefined;

        setPraise({
          word: willBeAllClear ? t.allClearTitle : words[wordIdx],
          combo: nextCombo,
          points: pointsEarned,
          bonusLabel,
          key: stamp,
        });

        window.setTimeout(() => {
          setColorBursts([]);
        }, 500);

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
          setClearingLines({ rows: [], cols: [] });

          onScoreChange(nextScore, nextClears, nextCombo);

          if (isAdventure && nextClears >= targetClears) {
            audio.playLevelUp();
            setIsLocked(false);
            onLevelComplete(adventureLevel, nextScore, nextClears, nextMaxCombo);
            return;
          }

          const allUsed = nextTray.every((item) => item === null);
          const finalTray = allUsed ? createPuzzleTray(clearedGrid, hardBias) : nextTray;
          setTray(finalTray);

          if (!canAnyPieceFit(clearedGrid, finalTray)) {
            setIsLocked(true);
            setSecondChanceOpen(true);
          } else {
            setIsLocked(false);
          }
        }, 250);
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
            setSecondChanceOpen(true);
          }, 260);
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
      setAdContext('hints');
      setAdModalOpen(true);
      return;
    }
    const best = findBestPuzzleMove(grid, tray);
    if (best) {
      audio.playRotate();
      setHints((h) => Math.max(0, h - 1));
      setHintHighlight(best);
      setSelectedTrayIdx(best.trayIndex);
      setHoverIfChanged({ row: best.row, col: best.col });
      return;
    }

    // If current tray has 0 valid placements, rescue with fresh fitting pieces
    const rescued = rescueStuckTray(grid, tray);
    if (canAnyPieceFit(grid, rescued)) {
      audio.playLevelUp();
      setHints((h) => Math.max(0, h - 1));
      setTray(rescued);
      const nextBest = findBestPuzzleMove(grid, rescued);
      if (nextBest) {
        setHintHighlight(nextBest);
        setSelectedTrayIdx(nextBest.trayIndex);
        setHoverIfChanged({ row: nextBest.row, col: nextBest.col });
      }
    }
  };

  const handleUseHintRevive = () => {
    if (hints <= 0) {
      setAdContext('revive');
      setAdModalOpen(true);
      return;
    }
    const rescued = rescueStuckTray(grid, tray);
    if (!canAnyPieceFit(grid, rescued)) {
      handleConfirmEndGame();
      return;
    }
    audio.playLevelUp();
    setHints((h) => Math.max(0, h - 1));
    setTray(rescued);
    setSecondChanceOpen(false);
    setIsLocked(false);
    const nextBest = findBestPuzzleMove(grid, rescued);
    if (nextBest) {
      setHintHighlight(nextBest);
      setSelectedTrayIdx(nextBest.trayIndex);
      setHoverIfChanged({ row: nextBest.row, col: nextBest.col });
    }
  };

  const handleWatchAdRevive = () => {
    setAdContext('revive');
    setAdModalOpen(true);
  };

  const handleConfirmEndGame = () => {
    setSecondChanceOpen(false);
    setIsLocked(false);
    audio.playGameOver();
    onGameOver({
      mode: isAdventure ? 'adventure' : 'puzzle8x8',
      score,
      bestScore: Math.max(bestScore, score),
      isNewBest: score > bestScore,
      linesOrClears: clears,
      levelOrMaxCombo: isAdventure ? adventureLevel : maxCombo,
    });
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
      {/* Top Info + Live Combo Fever Streak + Hint Action Row */}
      <div className="flex w-[min(92vw,460px)] lg:w-[min(88vw,480px)] items-center justify-between gap-2">
        {isAdventure ? (
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-white/20 bg-[#131E3A]/85 px-3 py-2">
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
            {combo >= 2 && (
              <span className="inline-flex items-center gap-0.5 rounded-md bg-gradient-to-r from-amber-400 to-orange-500 px-1.5 py-0.5 font-mono text-[10px] font-black text-slate-950 shrink-0">
                <Flame className="h-3 w-3 fill-slate-950" />
                {combo}×
              </span>
            )}
          </div>
        ) : combo >= 1 ? (
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-amber-400/35 bg-[#131E3A]/85 px-3 py-2">
            <Flame className="h-4 w-4 fill-amber-400 text-orange-400 shrink-0" />
            <span className="font-display text-xs sm:text-sm font-extrabold text-amber-200 whitespace-nowrap">
              {t.comboWord} {combo}×
            </span>
            {combo >= 3 && (
              <span className="rounded-md bg-gradient-to-r from-amber-400 to-orange-500 px-1.5 py-0.5 text-[10px] font-black text-slate-950">
                {t.feverBadge} +50%
              </span>
            )}
          </div>
        ) : (
          <p className="flex-1 text-[11px] sm:text-xs text-blue-100/85 truncate">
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
              const outline = placedOutlines.get(key) ?? null;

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
                    whiteOutline={outline}
                    starburst={placedStarKey === key}
                  />
                </div>
              );
            })
          )}

          {/* Color-matched Row & Column Glowing Light Beam Sweep on Line Clear */}
          {(clearingLines.rows.length > 0 || clearingLines.cols.length > 0) && (
            <div className="pointer-events-none absolute inset-2 grid grid-cols-8 grid-rows-8 gap-1">
              {clearingLines.rows.map((rowBeam) => (
                <div
                  key={`beam-r-${rowBeam.index}`}
                  style={{
                    gridRow: `${rowBeam.index + 1} / span 1`,
                    gridColumn: '1 / span 8',
                    background: rowBeam.gradient,
                    boxShadow: '0 0 18px rgba(255,255,255,0.65)',
                  }}
                  className="relative rounded-lg animate-line-beam"
                >
                  <span className="absolute inset-x-1 top-1/2 -translate-y-1/2 h-[35%] rounded-full bg-white/75" />
                </div>
              ))}
              {clearingLines.cols.map((colBeam) => (
                <div
                  key={`beam-c-${colBeam.index}`}
                  style={{
                    gridRow: '1 / span 8',
                    gridColumn: `${colBeam.index + 1} / span 1`,
                    background: colBeam.gradient,
                    boxShadow: '0 0 18px rgba(255,255,255,0.65)',
                  }}
                  className="relative rounded-lg animate-line-beam"
                >
                  <span className="absolute inset-y-1 left-1/2 -translate-x-1/2 w-[35%] rounded-full bg-white/75" />
                </div>
              ))}
            </div>
          )}

          {/* Rising piece-colored energy trails & 4-point stars on placed piece landing */}
          {placedAuraCells.length > 0 && (
            <div className="pointer-events-none absolute inset-2 grid grid-cols-8 grid-rows-8 gap-1">
              {placedAuraCells.map((cell) => {
                const auraColor = BLOCK_COLORS[cell.color];
                return (
                  <div
                    key={cell.id}
                    style={{ gridRowStart: cell.row + 1, gridColumnStart: cell.col + 1 }}
                    className="relative"
                  >
                    <span
                      className="pointer-events-none absolute -top-9 inset-x-0.5 h-9 animate-place-flash"
                      style={{
                        background: `linear-gradient(to top, rgba(${auraColor.rgb},0.88) 0%, rgba(${auraColor.rgb},0.38) 55%, rgba(${auraColor.rgb},0) 100%)`,
                      }}
                    />
                    <span
                      className="pointer-events-none absolute -top-6 left-[20%] text-[10px] leading-none text-white animate-place-flash"
                      style={{ filter: `drop-shadow(0 0 6px ${auraColor.bg})` }}
                    >
                      ✦
                    </span>
                    <span
                      className="pointer-events-none absolute -top-8 right-[16%] text-[8px] leading-none text-white animate-place-flash"
                      style={{ filter: `drop-shadow(0 0 6px ${auraColor.glow})` }}
                    >
                      ✦
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Color-matched flying crystal shards & light stars when blocks vanish */}
          {colorBursts.length > 0 && (
            <div className="pointer-events-none absolute inset-2 grid grid-cols-8 grid-rows-8 gap-1">
              {colorBursts.map((b) => {
                const bc = BLOCK_COLORS[b.color];
                return (
                  <div
                    key={b.id}
                    style={{ gridRowStart: b.row + 1, gridColumnStart: b.col + 1 }}
                    className="relative flex items-center justify-center"
                  >
                    <span
                      className="absolute h-3 w-3 rounded-[3px] border border-white/90 animate-spark-0"
                      style={{
                        backgroundColor: bc.glow,
                        boxShadow: `0 0 10px ${bc.bg}`,
                      }}
                    />
                    <span
                      className="absolute h-3 w-3 rounded-[3px] border border-white/90 animate-spark-1"
                      style={{
                        backgroundColor: bc.bg,
                        boxShadow: `0 0 10px ${bc.glow}`,
                      }}
                    />
                    <span
                      className="absolute text-sm leading-none text-white animate-spark-2"
                      style={{ filter: `drop-shadow(0 0 6px ${bc.bg})` }}
                    >
                      ✦
                    </span>
                    <span
                      className="absolute text-xs leading-none text-white animate-spark-3"
                      style={{ filter: `drop-shadow(0 0 6px ${bc.glow})` }}
                    >
                      ✦
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Arcade Combo & Long-Readable Motivational Banner matching screenshot */}
        {praise && (
          <div
            key={praise.key}
            className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 flex flex-col items-center justify-center animate-praise-pop px-2"
          >
            <div className="relative flex flex-col items-center rounded-3xl border-2 border-cyan-300/60 bg-gradient-to-r from-blue-600/85 via-sky-500/90 to-blue-600/85 px-6 py-2.5 shadow-[0_10px_28px_rgba(0,0,0,0.5)]">
              <Star className="absolute -top-3 -left-3 h-6 w-6 fill-yellow-300 text-amber-500 rotate-[-15deg]" />
              <Star className="absolute -bottom-2.5 -right-3 h-5 w-5 fill-cyan-300 text-white rotate-[18deg]" />

              {praise.combo > 1 && (
                <div className="mb-0.5 flex items-center gap-2">
                  <span className="font-display text-xl sm:text-2xl font-black italic tracking-wide text-white drop-shadow-[0_3px_0_rgba(15,23,42,0.85)]">
                    {t.comboWord}
                  </span>
                  <div className="relative flex items-center">
                    <Crown className="absolute -top-3.5 left-1/2 -translate-x-1/2 h-4 w-4 fill-yellow-300 text-amber-500 rotate-[10deg]" />
                    <span className="font-display text-2xl sm:text-3xl font-black text-pink-200 drop-shadow-[0_3px_0_rgba(157,23,77,0.9)]">
                      {praise.combo}
                    </span>
                  </div>
                </div>
              )}

              <span className="font-display text-2xl sm:text-4xl font-black uppercase tracking-wide text-yellow-200 drop-shadow-[0_3px_0_rgba(15,23,42,0.95)]">
                {praise.word}
              </span>

              <span className="mt-0.5 font-mono text-xs sm:text-sm font-black text-emerald-200 drop-shadow-[0_2px_0_rgba(15,23,42,0.9)]">
                +{praise.points}
              </span>

              {praise.bonusLabel && (
                <span className="mt-1 rounded-full bg-amber-300 px-2.5 py-0.5 font-display text-[11px] sm:text-xs font-black text-slate-950 shadow">
                  {praise.bonusLabel}
                </span>
              )}
            </div>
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
                          {val ? <BlockCell color={piece.color} compact={miniPx <= 22} /> : null}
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

      {/* GPU-Composited Floating Drag Ghost with White Outline, Blue Energy Beam & Stars */}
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
            className="grid gap-[3px]"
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
              rowArr.map((val, c) => {
                if (!val) return <div key={`${r}-${c}`} className="h-full w-full" />;
                const mat = activeDrag.piece.matrix;
                const isTopEdge = r === 0 || !mat[r - 1][c];
                const outline: WhiteOutlineEdges = {
                  top: isTopEdge,
                  bottom: r === mat.length - 1 || !mat[r + 1][c],
                  left: c === 0 || !mat[r][c - 1],
                  right: c === mat[r].length - 1 || !mat[r][c + 1],
                };
                // Put the 4-point starburst flare on the top-rightmost filled cell
                let isTopRightCorner = false;
                if (isTopEdge) {
                  let hasFilledAboveElsewhere = false;
                  for (let rr = 0; rr < r; rr++) {
                    if (mat[rr].some(Boolean)) {
                      hasFilledAboveElsewhere = true;
                      break;
                    }
                  }
                  if (!hasFilledAboveElsewhere) {
                    let isRightmost = true;
                    for (let cc = c + 1; cc < mat[r].length; cc++) {
                      if (mat[r][cc]) {
                        isRightmost = false;
                        break;
                      }
                    }
                    isTopRightCorner = isRightmost;
                  }
                }

                const dragAura = BLOCK_COLORS[activeDrag.piece.color];
                return (
                  <div key={`${r}-${c}`} className="relative h-full w-full">
                    {isTopEdge && (
                      <>
                        <span
                          className="pointer-events-none absolute -top-9 inset-x-0.5 h-9 animate-aura-beam"
                          style={{
                            background: `linear-gradient(to top, rgba(${dragAura.rgb},0.86) 0%, rgba(${dragAura.rgb},0.36) 55%, rgba(${dragAura.rgb},0) 100%)`,
                          }}
                        />
                        <span
                          className="pointer-events-none absolute -top-6 left-[18%] text-[10px] leading-none text-white animate-star-float"
                          style={{ filter: `drop-shadow(0 0 6px ${dragAura.bg})` }}
                        >
                          ✦
                        </span>
                        <span
                          className="pointer-events-none absolute -top-8 right-[15%] text-[8px] leading-none text-white animate-star-float"
                          style={{
                            animationDelay: '0.45s',
                            filter: `drop-shadow(0 0 6px ${dragAura.glow})`,
                          }}
                        >
                          ✦
                        </span>
                      </>
                    )}
                    <BlockCell
                      color={activeDrag.piece.color}
                      whiteOutline={outline}
                      starburst={isTopRightCorner}
                    />
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Second Chance / Revive Modal before Game Over */}
      {secondChanceOpen && !adModalOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 px-4">
          <div className="w-full max-w-sm rounded-3xl border border-sky-400/35 bg-[#101C3B] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/15 border border-amber-400/40">
              <RefreshCw className="h-6 w-6 text-amber-300" />
            </div>
            <h3 className="font-display text-xl font-extrabold text-white">
              {t.secondChanceTitle}
            </h3>
            {isAdventure && targetClears - clears > 0 && targetClears - clears <= 2 ? (
              <p className="mt-2 rounded-xl bg-amber-400/15 border border-amber-400/35 px-3 py-1.5 text-xs font-bold text-amber-200">
                {t.nearLevelNudge.replace('{n}', String(targetClears - clears))}
              </p>
            ) : bestScore > 0 && bestScore - score > 0 && bestScore - score <= 150 ? (
              <p className="mt-2 rounded-xl bg-amber-400/15 border border-amber-400/35 px-3 py-1.5 text-xs font-bold text-amber-200">
                {t.nearRecordNudge.replace('{n}', String(bestScore - score))}
              </p>
            ) : null}
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-blue-100/80">
              {t.secondChanceDesc}
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              {hints > 0 && (
                <button
                  type="button"
                  onClick={handleUseHintRevive}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-amber-400 to-amber-500 font-display text-sm font-extrabold text-slate-950 shadow-[0_4px_0_#B45309] active:translate-y-0.5 cursor-pointer"
                >
                  <Lightbulb className="h-4 w-4 shrink-0" />
                  <span>{t.useHintRevive}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleWatchAdRevive}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-500 font-display text-sm font-extrabold text-slate-950 shadow-[0_4px_0_#047857] active:translate-y-0.5 cursor-pointer"
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>{t.watchAdRevive}</span>
              </button>

              <button
                type="button"
                onClick={handleConfirmEndGame}
                className="mt-1 flex h-10 w-full items-center justify-center rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-blue-200 hover:bg-white/10 cursor-pointer"
              >
                {t.endGameBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rewarded Ad Modal for +5 Hints & Tray Rescue */}
      <RewardedAdModal
        open={adModalOpen}
        lang={lang}
        onRewardEarned={(amount) => {
          audio.playLevelUp();
          setHints((h) => h + amount);
          setAdModalOpen(false);
          if (adContext === 'revive' || !canAnyPieceFit(grid, tray)) {
            const rescued = rescueStuckTray(grid, tray);
            setTray(rescued);
            setSecondChanceOpen(false);
            setIsLocked(false);
            const nextBest = findBestPuzzleMove(grid, rescued);
            if (nextBest) {
              setHintHighlight(nextBest);
              setSelectedTrayIdx(nextBest.trayIndex);
              setHoverIfChanged({ row: nextBest.row, col: nextBest.col });
            }
          }
        }}
        onClose={() => setAdModalOpen(false)}
      />
    </div>
  );
}
