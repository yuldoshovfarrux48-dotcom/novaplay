import { BlockColor, PuzzlePiece, TetrominoType } from './types';

export const BLOCK_COLORS: Record<
  BlockColor,
  {
    bg: string;
    glow: string;
    top: string;
    left: string;
    right: string;
    bottom: string;
    ghost: string;
    ring: string;
    rgb: string;
  }
> = {
  cyan: {
    bg: '#00C8FF',
    glow: '#7CEEFF',
    top: '#D4FAFF',
    left: '#67E8FF',
    right: '#008ED6',
    bottom: '#005FA3',
    ghost: 'rgba(0, 200, 255, 0.34)',
    ring: 'rgba(180, 248, 255, 0.92)',
    rgb: '0, 212, 255',
  },
  amber: {
    bg: '#FFC814',
    glow: '#FFF47D',
    top: '#FFFBD1',
    left: '#FFE347',
    right: '#DF8900',
    bottom: '#AD5C00',
    ghost: 'rgba(255, 200, 20, 0.36)',
    ring: 'rgba(255, 248, 175, 0.95)',
    rgb: '255, 214, 36',
  },
  emerald: {
    bg: '#24D914',
    glow: '#92FF75',
    top: '#DCFFD1',
    left: '#6AF244',
    right: '#0F9E06',
    bottom: '#086B02',
    ghost: 'rgba(36, 217, 20, 0.34)',
    ring: 'rgba(184, 255, 168, 0.92)',
    rgb: '56, 232, 32',
  },
  rose: {
    bg: '#FF2424',
    glow: '#FF7D75',
    top: '#FFC7C2',
    left: '#FF574D',
    right: '#C90C0C',
    bottom: '#8C0404',
    ghost: 'rgba(255, 36, 36, 0.34)',
    ring: 'rgba(255, 175, 170, 0.92)',
    rgb: '255, 59, 48',
  },
  blue: {
    bg: '#1E70FF',
    glow: '#7DBAFF',
    top: '#CFE6FF',
    left: '#57A3FF',
    right: '#0D46C4',
    bottom: '#062B8A',
    ghost: 'rgba(30, 112, 255, 0.34)',
    ring: 'rgba(170, 212, 255, 0.92)',
    rgb: '48, 135, 255',
  },
  orange: {
    bg: '#FF7B0F',
    glow: '#FFBF69',
    top: '#FFE4BA',
    left: '#FFA138',
    right: '#CC4800',
    bottom: '#912D00',
    ghost: 'rgba(255, 123, 15, 0.34)',
    ring: 'rgba(255, 214, 158, 0.92)',
    rgb: '255, 142, 31',
  },
  violet: {
    bg: '#B438FF',
    glow: '#E49EFF',
    top: '#F6D6FF',
    left: '#D46EFF',
    right: '#7D17C9',
    bottom: '#520991',
    ghost: 'rgba(180, 56, 255, 0.34)',
    ring: 'rgba(235, 184, 255, 0.92)',
    rgb: '198, 82, 255',
  },
};

// --- 8x8 BLOCK PUZZLE SHAPES ---
interface RawShape {
  matrix: number[][];
  weight: number;
}

const PUZZLE_SHAPES: RawShape[] = [
  // Single & Lines (high versatility)
  { matrix: [[1]], weight: 7 },
  { matrix: [[1, 1]], weight: 12 },
  { matrix: [[1], [1]], weight: 12 },
  { matrix: [[1, 1, 1]], weight: 14 },
  { matrix: [[1], [1], [1]], weight: 14 },
  { matrix: [[1, 1, 1, 1]], weight: 6 },
  { matrix: [[1], [1], [1], [1]], weight: 6 },
  { matrix: [[1, 1, 1, 1, 1]], weight: 1.5 },
  { matrix: [[1], [1], [1], [1], [1]], weight: 1.5 },

  // Squares
  {
    matrix: [
      [1, 1],
      [1, 1],
    ],
    weight: 14,
  },
  {
    matrix: [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1],
    ],
    weight: 1.8,
  },
  {
    matrix: [
      [1, 1, 1],
      [1, 1, 1],
    ],
    weight: 2,
  },
  {
    matrix: [
      [1, 1],
      [1, 1],
      [1, 1],
    ],
    weight: 2,
  },

  // Small corners (2x2 L - great for fitting gaps)
  {
    matrix: [
      [1, 0],
      [1, 1],
    ],
    weight: 10,
  },
  {
    matrix: [
      [0, 1],
      [1, 1],
    ],
    weight: 10,
  },
  {
    matrix: [
      [1, 1],
      [1, 0],
    ],
    weight: 10,
  },
  {
    matrix: [
      [1, 1],
      [0, 1],
    ],
    weight: 10,
  },

  // Classic Tetrominoes (T, L, J, S, Z)
  {
    matrix: [
      [1, 1, 1],
      [0, 1, 0],
    ],
    weight: 6,
  },
  {
    matrix: [
      [0, 1, 0],
      [1, 1, 1],
    ],
    weight: 6,
  },
  {
    matrix: [
      [1, 0],
      [1, 1],
      [1, 0],
    ],
    weight: 5,
  },
  {
    matrix: [
      [0, 1],
      [1, 1],
      [0, 1],
    ],
    weight: 5,
  },
  {
    matrix: [
      [1, 0],
      [1, 0],
      [1, 1],
    ],
    weight: 5,
  },
  {
    matrix: [
      [0, 1],
      [0, 1],
      [1, 1],
    ],
    weight: 5,
  },
  {
    matrix: [
      [1, 1, 0],
      [0, 1, 1],
    ],
    weight: 2.5,
  },
  {
    matrix: [
      [0, 1, 1],
      [1, 1, 0],
    ],
    weight: 2.5,
  },
  // 3x3 L-corners (rare special pieces)
  {
    matrix: [
      [1, 0, 0],
      [1, 0, 0],
      [1, 1, 1],
    ],
    weight: 1.5,
  },
  {
    matrix: [
      [0, 0, 1],
      [0, 0, 1],
      [1, 1, 1],
    ],
    weight: 1.5,
  },
  {
    matrix: [
      [1, 1, 1],
      [1, 0, 0],
      [1, 0, 0],
    ],
    weight: 1.5,
  },
  {
    matrix: [
      [1, 1, 1],
      [0, 0, 1],
      [0, 0, 1],
    ],
    weight: 1.5,
  },
];

const COLOR_LIST: BlockColor[] = [
  'cyan',
  'amber',
  'emerald',
  'rose',
  'blue',
  'orange',
  'violet',
];

let pieceCounter = 1;

function countCellUnits(matrix: number[][]): number {
  let count = 0;
  for (const row of matrix) {
    for (const v of row) {
      if (v) count++;
    }
  }
  return count;
}

function makePuzzlePiece(matrix: number[][], color?: BlockColor): PuzzlePiece {
  return {
    uid: `p-${pieceCounter++}`,
    matrix,
    color: color ?? COLOR_LIST[Math.floor(Math.random() * COLOR_LIST.length)],
    cellCount: countCellUnits(matrix),
  };
}

function getBoardFillRatio(grid: (BlockColor | null)[][]): number {
  const rows = grid.length;
  const cols = grid[0].length;
  let filled = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== null) filled++;
    }
  }
  return filled / (rows * cols);
}

function applyMoveAndClear(
  grid: (BlockColor | null)[][],
  matrix: number[][],
  startRow: number,
  startCol: number,
  color: BlockColor = 'cyan'
): { nextGrid: (BlockColor | null)[][]; clearedLines: number } {
  const size = grid.length;
  const nextGrid = grid.map((row) => [...row]);
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c]) {
        nextGrid[startRow + r][startCol + c] = color;
      }
    }
  }

  const fullRows: number[] = [];
  const fullCols: number[] = [];
  for (let r = 0; r < size; r++) {
    if (nextGrid[r].every((cell) => cell !== null)) fullRows.push(r);
  }
  for (let c = 0; c < size; c++) {
    let ok = true;
    for (let r = 0; r < size; r++) {
      if (nextGrid[r][c] === null) {
        ok = false;
        break;
      }
    }
    if (ok) fullCols.push(c);
  }

  for (const r of fullRows) {
    for (let c = 0; c < size; c++) nextGrid[r][c] = null;
  }
  for (const c of fullCols) {
    for (let r = 0; r < size; r++) nextGrid[r][c] = null;
  }

  return { nextGrid, clearedLines: fullRows.length + fullCols.length };
}

function findStrongestPlacement(
  grid: (BlockColor | null)[][],
  matrix: number[][]
): { row: number; col: number; clearedLines: number; score: number } | null {
  const size = grid.length;
  const pRows = matrix.length;
  const pCols = matrix[0].length;
  let best: { row: number; col: number; clearedLines: number; score: number } | null = null;

  for (let r = 0; r <= size - pRows; r++) {
    for (let c = 0; c <= size - pCols; c++) {
      if (!canPlacePuzzlePiece(grid, matrix, r, c)) continue;
      const { fullRows, fullCols } = findCompletedLinesAfterPlace(grid, matrix, r, c);
      const clearedLines = fullRows.length + fullCols.length;
      let score = clearedLines * 200;
      if (r === 0 || r + pRows === size) score += 3;
      if (c === 0 || c + pCols === size) score += 3;
      for (let pr = 0; pr < pRows; pr++) {
        for (let pc = 0; pc < pCols; pc++) {
          if (!matrix[pr][pc]) continue;
          const gr = r + pr;
          const gc = c + pc;
          if (gr > 0 && grid[gr - 1][gc]) score += 2;
          if (gr < size - 1 && grid[gr + 1][gc]) score += 2;
          if (gc > 0 && grid[gr][gc - 1]) score += 2;
          if (gc < size - 1 && grid[gr][gc + 1]) score += 2;
        }
      }
      if (!best || score > best.score) {
        best = { row: r, col: c, clearedLines, score };
      }
    }
  }
  return best;
}

function pickWeightedShape(
  hardBias: number = 0,
  fillRatio: number = 0,
  maxCells: number = 9
): number[][] {
  const adjusted = PUZZLE_SHAPES.filter((s) => countCellUnits(s.matrix) <= maxCells).map((s) => {
    const cells = countCellUnits(s.matrix);
    let modifier = 1;

    if (fillRatio >= 0.45) {
      modifier = cells >= 5 ? 0.08 : cells <= 3 ? 2.1 : 0.85;
    } else if (fillRatio >= 0.28) {
      modifier = cells >= 5 ? 0.35 : cells <= 3 ? 1.45 : 1.0;
    } else {
      modifier = cells >= 5 ? 0.85 + hardBias * 0.25 : 1;
    }

    return { matrix: s.matrix, w: Math.max(0.15, s.weight * modifier) };
  });

  const pool = adjusted.length > 0 ? adjusted : PUZZLE_SHAPES.map((s) => ({ matrix: s.matrix, w: s.weight }));
  const total = pool.reduce((acc, s) => acc + s.w, 0);
  let r = Math.random() * total;
  for (const s of pool) {
    r -= s.w;
    if (r <= 0) return s.matrix;
  }
  return PUZZLE_SHAPES[0].matrix;
}

function shufflePieces(pieces: PuzzlePiece[]): PuzzlePiece[] {
  const copy = [...pieces];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function createPuzzleTray(
  grid?: (BlockColor | null)[][],
  hardBias: number = 0
): PuzzlePiece[] {
  if (!grid) {
    return shufflePieces([
      makePuzzlePiece(pickWeightedShape(hardBias, 0, 3)),
      makePuzzlePiece(pickWeightedShape(hardBias, 0)),
      makePuzzlePiece(pickWeightedShape(hardBias, 0, 4)),
    ]);
  }

  let simGrid = grid.map((row) => [...row]);
  const selected: PuzzlePiece[] = [];
  let largeCount = 0;
  let compactCount = 0;

  // Build 3 pieces sequentially so there is always a smooth, valid placement sequence
  for (let slot = 0; slot < 3; slot++) {
    const fillRatio = getBoardFillRatio(simGrid);
    const mustPickCompact = slot === 2 && compactCount === 0;
    const slotMaxCells = mustPickCompact
      ? 3
      : fillRatio >= 0.35 || largeCount >= 1
      ? 4
      : fillRatio >= 0.25
      ? 5
      : 9;

    let chosenMatrix: number[][] | null = null;
    let chosenPlacement: { row: number; col: number; clearedLines: number; score: number } | null = null;

    // Sample weighted candidates and favor ones that fit (and clear lines when board starts filling)
    for (let attempt = 0; attempt < 18; attempt++) {
      const candidate = pickWeightedShape(hardBias, fillRatio, slotMaxCells);
      const cells = countCellUnits(candidate);
      if (cells >= 5 && (largeCount >= 1 || fillRatio >= 0.35)) continue;
      if (cells >= 6 && fillRatio >= 0.25) continue;

      const placement = findStrongestPlacement(simGrid, candidate);
      if (!placement) continue;

      if (fillRatio >= 0.28 && placement.clearedLines === 0 && attempt < 10) {
        if (!chosenMatrix) {
          chosenMatrix = candidate;
          chosenPlacement = placement;
        }
        continue;
      }

      chosenMatrix = candidate;
      chosenPlacement = placement;
      break;
    }

    // Fallback: pick any fitting piece sorted from smallest/most flexible to largest
    if (!chosenMatrix) {
      const sortedFallbacks = [...PUZZLE_SHAPES].sort(
        (a, b) => countCellUnits(a.matrix) - countCellUnits(b.matrix)
      );
      for (const s of sortedFallbacks) {
        const placement = findStrongestPlacement(simGrid, s.matrix);
        if (placement) {
          chosenMatrix = s.matrix;
          chosenPlacement = placement;
          break;
        }
      }
    }

    if (chosenMatrix && chosenPlacement) {
      const chosenCells = countCellUnits(chosenMatrix);
      if (chosenCells >= 5) largeCount++;
      if (chosenCells <= 3) compactCount++;
      const piece = makePuzzlePiece(chosenMatrix);
      selected.push(piece);
      simGrid = applyMoveAndClear(
        simGrid,
        chosenMatrix,
        chosenPlacement.row,
        chosenPlacement.col,
        piece.color
      ).nextGrid;
    } else {
      compactCount++;
      selected.push(makePuzzlePiece([[1]]));
    }
  }

  return shufflePieces(selected);
}

export function rescueStuckTray(
  grid: (BlockColor | null)[][],
  currentTray: (PuzzlePiece | null)[]
): (PuzzlePiece | null)[] {
  let simGrid = grid.map((row) => [...row]);
  const nextTray: (PuzzlePiece | null)[] = currentTray.map((slot) => slot);
  const activeIndices: number[] = [];
  for (let i = 0; i < currentTray.length; i++) {
    if (currentTray[i] !== null) activeIndices.push(i);
  }
  if (activeIndices.length === 0) return nextTray;

  // Prefer line-clearing and versatile compact shapes so the player can recover smoothly
  const rankedShapes = [...PUZZLE_SHAPES].filter((s) => countCellUnits(s.matrix) <= 4);

  for (const idx of activeIndices) {
    let bestMatrix: number[][] | null = null;
    let bestPlacement: { row: number; col: number; clearedLines: number; score: number } | null = null;

    // Shuffle ranked candidates slightly for variety
    const pool = [...rankedShapes].sort(() => Math.random() - 0.5);
    for (const s of pool) {
      const placement = findStrongestPlacement(simGrid, s.matrix);
      if (!placement) continue;
      if (
        !bestPlacement ||
        placement.clearedLines > bestPlacement.clearedLines ||
        (placement.clearedLines === bestPlacement.clearedLines &&
          countCellUnits(s.matrix) > countCellUnits(bestMatrix!))
      ) {
        bestMatrix = s.matrix;
        bestPlacement = placement;
        if (placement.clearedLines > 0 && countCellUnits(s.matrix) >= 2) break;
      }
    }

    if (!bestMatrix) {
      const tiny = [[[1]], [[1, 1]], [[1], [1]]];
      for (const m of tiny) {
        const placement = findStrongestPlacement(simGrid, m);
        if (placement) {
          bestMatrix = m;
          bestPlacement = placement;
          break;
        }
      }
    }

    if (bestMatrix && bestPlacement) {
      const rescued = makePuzzlePiece(bestMatrix);
      nextTray[idx] = rescued;
      simGrid = applyMoveAndClear(
        simGrid,
        bestMatrix,
        bestPlacement.row,
        bestPlacement.col,
        rescued.color
      ).nextGrid;
    }
  }

  return nextTray;
}

export function canPlacePuzzlePiece(
  grid: (BlockColor | null)[][],
  matrix: number[][],
  startRow: number,
  startCol: number
): boolean {
  const rows = grid.length;
  const cols = grid[0].length;
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (!matrix[r][c]) continue;
      const nr = startRow + r;
      const nc = startCol + c;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) return false;
      if (grid[nr][nc] !== null) return false;
    }
  }
  return true;
}

export function canPieceFitAnywhere(
  grid: (BlockColor | null)[][],
  matrix: number[][]
): boolean {
  const rows = grid.length;
  const cols = grid[0].length;
  for (let r = 0; r <= rows - matrix.length; r++) {
    for (let c = 0; c <= cols - matrix[0].length; c++) {
      if (canPlacePuzzlePiece(grid, matrix, r, c)) return true;
    }
  }
  return false;
}

export function canAnyPieceFit(
  grid: (BlockColor | null)[][],
  pieces: (PuzzlePiece | null)[]
): boolean {
  for (const p of pieces) {
    if (p && canPieceFitAnywhere(grid, p.matrix)) return true;
  }
  return false;
}

export function findCompletedLinesAfterPlace(
  grid: (BlockColor | null)[][],
  matrix: number[][],
  startRow: number,
  startCol: number
): { fullRows: number[]; fullCols: number[] } {
  const size = grid.length;
  const pRows = matrix.length;
  const pCols = matrix[0].length;
  const fullRows: number[] = [];
  const fullCols: number[] = [];

  for (let r = 0; r < size; r++) {
    let rowFull = true;
    const pr = r - startRow;
    const inPieceRow = pr >= 0 && pr < pRows;
    for (let c = 0; c < size; c++) {
      if (grid[r][c] !== null) continue;
      const pc = c - startCol;
      if (inPieceRow && pc >= 0 && pc < pCols && matrix[pr][pc]) continue;
      rowFull = false;
      break;
    }
    if (rowFull) fullRows.push(r);
  }

  for (let c = 0; c < size; c++) {
    let colFull = true;
    const pc = c - startCol;
    const inPieceCol = pc >= 0 && pc < pCols;
    for (let r = 0; r < size; r++) {
      if (grid[r][c] !== null) continue;
      const pr = r - startRow;
      if (inPieceCol && pr >= 0 && pr < pRows && matrix[pr][pc]) continue;
      colFull = false;
      break;
    }
    if (colFull) fullCols.push(c);
  }

  return { fullRows, fullCols };
}

// --- CLASSIC TETRIS 10x20 ---
export const TETROMINOES: Record<
  TetrominoType,
  { matrix: number[][]; color: BlockColor }
> = {
  I: {
    matrix: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    color: 'cyan',
  },
  O: {
    matrix: [
      [1, 1],
      [1, 1],
    ],
    color: 'amber',
  },
  T: {
    matrix: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: 'violet',
  },
  S: {
    matrix: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
    color: 'emerald',
  },
  Z: {
    matrix: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0],
    ],
    color: 'rose',
  },
  J: {
    matrix: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: 'blue',
  },
  L: {
    matrix: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: 'orange',
  },
};

export function createSevenBag(): TetrominoType[] {
  const bag: TetrominoType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = bag[i];
    bag[i] = bag[j];
    bag[j] = tmp;
  }
  return bag;
}

export function rotateMatrixCW(matrix: number[][]): number[][] {
  const n = matrix.length;
  const result = Array.from({ length: n }, () => Array(n).fill(0));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      result[c][n - 1 - r] = matrix[r][c];
    }
  }
  return result;
}

export function isValidTetrisPos(
  board: (BlockColor | null)[][],
  matrix: number[][],
  row: number,
  col: number
): boolean {
  const rows = board.length;
  const cols = board[0].length;
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (!matrix[r][c]) continue;
      const nr = row + r;
      const nc = col + c;
      if (nc < 0 || nc >= cols || nr >= rows) return false;
      if (nr >= 0 && board[nr][nc] !== null) return false;
    }
  }
  return true;
}

export function getGhostRow(
  board: (BlockColor | null)[][],
  matrix: number[][],
  row: number,
  col: number
): number {
  let ghost = row;
  while (isValidTetrisPos(board, matrix, ghost + 1, col)) {
    ghost++;
  }
  return ghost;
}

function canFinishTwoPieces(
  grid: (BlockColor | null)[][],
  p1: PuzzlePiece,
  p2: PuzzlePiece
): boolean {
  const size = grid.length;
  const pairs: [PuzzlePiece, PuzzlePiece][] = [
    [p1, p2],
    [p2, p1],
  ];

  for (const [first, second] of pairs) {
    const fRows = first.matrix.length;
    const fCols = first.matrix[0].length;
    for (let r = 0; r <= size - fRows; r++) {
      for (let c = 0; c <= size - fCols; c++) {
        if (!canPlacePuzzlePiece(grid, first.matrix, r, c)) continue;
        const { nextGrid } = applyMoveAndClear(grid, first.matrix, r, c, first.color);
        if (canPieceFitAnywhere(nextGrid, second.matrix)) {
          return true;
        }
      }
    }
  }
  return false;
}

export function findBestPuzzleMove(
  grid: (BlockColor | null)[][],
  tray: (PuzzlePiece | null)[]
): { trayIndex: number; row: number; col: number } | null {
  const size = grid.length;
  let best: { trayIndex: number; row: number; col: number; score: number } | null = null;

  for (let idx = 0; idx < tray.length; idx++) {
    const piece = tray[idx];
    if (!piece) continue;
    const pRows = piece.matrix.length;
    const pCols = piece.matrix[0].length;
    const remaining = tray.filter((p, i): p is PuzzlePiece => p !== null && i !== idx);

    for (let r = 0; r <= size - pRows; r++) {
      for (let c = 0; c <= size - pCols; c++) {
        if (!canPlacePuzzlePiece(grid, piece.matrix, r, c)) continue;

        const { nextGrid, clearedLines } = applyMoveAndClear(grid, piece.matrix, r, c, piece.color);

        // Check whether remaining tray pieces survive after this move!
        let remainingSolvable = true;
        let partialSurvives = true;
        if (remaining.length === 1) {
          remainingSolvable = canPieceFitAnywhere(nextGrid, remaining[0].matrix);
          partialSurvives = remainingSolvable;
        } else if (remaining.length === 2) {
          partialSurvives =
            canPieceFitAnywhere(nextGrid, remaining[0].matrix) ||
            canPieceFitAnywhere(nextGrid, remaining[1].matrix);
          remainingSolvable = partialSurvives
            ? canFinishTwoPieces(nextGrid, remaining[0], remaining[1])
            : false;
        }

        let evalScore =
          (remainingSolvable ? 2500 : partialSurvives ? 350 : -1500) +
          clearedLines * 260 +
          piece.cellCount * 4;

        if (r === 0 || r + pRows === size) evalScore += 4;
        if (c === 0 || c + pCols === size) evalScore += 4;

        // Bonus for touching existing filled neighbors (keeps board compact & avoids isolated pockets)
        for (let pr = 0; pr < pRows; pr++) {
          for (let pc = 0; pc < pCols; pc++) {
            if (!piece.matrix[pr][pc]) continue;
            const gr = r + pr;
            const gc = c + pc;
            if (gr > 0 && grid[gr - 1][gc]) evalScore += 3;
            if (gr < size - 1 && grid[gr + 1][gc]) evalScore += 3;
            if (gc > 0 && grid[gr][gc - 1]) evalScore += 3;
            if (gc < size - 1 && grid[gr][gc + 1]) evalScore += 3;
          }
        }

        if (!best || evalScore > best.score) {
          best = { trayIndex: idx, row: r, col: c, score: evalScore };
        }
      }
    }
  }

  return best ? { trayIndex: best.trayIndex, row: best.row, col: best.col } : null;
}

export function findBestTetrisMove(
  board: (BlockColor | null)[][],
  activeMatrix: number[][],
  startRow: number
): { matrix: number[][]; row: number; col: number } | null {
  const rows = board.length;
  const cols = board[0].length;
  let best: { matrix: number[][]; row: number; col: number; score: number } | null = null;
  let mat = activeMatrix.map((r) => [...r]);

  for (let rot = 0; rot < 4; rot++) {
    for (let c = -2; c < cols; c++) {
      const checkRow = Math.max(0, startRow);
      if (!isValidTetrisPos(board, mat, checkRow, c)) continue;
      const landRow = getGhostRow(board, mat, checkRow, c);
      if (landRow < 0) continue;

      const temp = board.map((r) => [...r]);
      let valid = true;
      for (let pr = 0; pr < mat.length; pr++) {
        for (let pc = 0; pc < mat[pr].length; pc++) {
          if (!mat[pr][pc]) continue;
          const nr = landRow + pr;
          const nc = c + pc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) {
            valid = false;
            break;
          }
          temp[nr][nc] = 'cyan';
        }
        if (!valid) break;
      }
      if (!valid) continue;

      let lines = 0;
      for (let r = 0; r < rows; r++) {
        if (temp[r].every((cell) => cell !== null)) lines++;
      }

      // Count buried holes
      let holes = 0;
      for (let x = 0; x < cols; x++) {
        let seenBlock = false;
        for (let y = 0; y < rows; y++) {
          if (temp[y][x] !== null) seenBlock = true;
          else if (seenBlock) holes++;
        }
      }

      const evalScore = lines * 120 + landRow * 4 - holes * 25;
      if (!best || evalScore > best.score) {
        best = { matrix: mat.map((r) => [...r]), row: landRow, col: c, score: evalScore };
      }
    }
    mat = rotateMatrixCW(mat);
  }

  return best ? { matrix: best.matrix, row: best.row, col: best.col } : null;
}

