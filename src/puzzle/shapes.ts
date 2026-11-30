import { BlockColor, PuzzlePiece, TetrominoType } from './types';

export const BLOCK_COLORS: Record<
  BlockColor,
  { bg: string; top: string; bottom: string; ghost: string; ring: string }
> = {
  cyan: {
    bg: '#06B6D4',
    top: '#67E8F9',
    bottom: '#0E7490',
    ghost: 'rgba(6, 182, 212, 0.26)',
    ring: 'rgba(103, 232, 249, 0.65)',
  },
  amber: {
    bg: '#F59E0B',
    top: '#FDE68A',
    bottom: '#B45309',
    ghost: 'rgba(245, 158, 11, 0.26)',
    ring: 'rgba(253, 230, 138, 0.65)',
  },
  emerald: {
    bg: '#10B981',
    top: '#6EE7B7',
    bottom: '#047857',
    ghost: 'rgba(16, 185, 129, 0.26)',
    ring: 'rgba(110, 231, 183, 0.65)',
  },
  rose: {
    bg: '#F43F5E',
    top: '#FDA4AF',
    bottom: '#BE123C',
    ghost: 'rgba(244, 63, 94, 0.26)',
    ring: 'rgba(253, 164, 175, 0.65)',
  },
  blue: {
    bg: '#3B82F6',
    top: '#93C5FD',
    bottom: '#1D4ED8',
    ghost: 'rgba(59, 130, 246, 0.26)',
    ring: 'rgba(147, 197, 253, 0.65)',
  },
  orange: {
    bg: '#FB923C',
    top: '#FED7AA',
    bottom: '#C2410C',
    ghost: 'rgba(251, 146, 60, 0.26)',
    ring: 'rgba(254, 215, 170, 0.65)',
  },
  violet: {
    bg: '#8B5CF6',
    top: '#C4B5FD',
    bottom: '#6D28D9',
    ghost: 'rgba(139, 92, 246, 0.26)',
    ring: 'rgba(196, 181, 253, 0.65)',
  },
};

// --- 8x8 BLOCK PUZZLE SHAPES ---
interface RawShape {
  matrix: number[][];
  weight: number;
}

const PUZZLE_SHAPES: RawShape[] = [
  // Single & Lines
  { matrix: [[1]], weight: 4 },
  { matrix: [[1, 1]], weight: 8 },
  { matrix: [[1], [1]], weight: 8 },
  { matrix: [[1, 1, 1]], weight: 10 },
  { matrix: [[1], [1], [1]], weight: 10 },
  { matrix: [[1, 1, 1, 1]], weight: 7 },
  { matrix: [[1], [1], [1], [1]], weight: 7 },
  { matrix: [[1, 1, 1, 1, 1]], weight: 3 },
  { matrix: [[1], [1], [1], [1], [1]], weight: 3 },

  // Squares
  {
    matrix: [
      [1, 1],
      [1, 1],
    ],
    weight: 12,
  },
  {
    matrix: [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1],
    ],
    weight: 4,
  },
  {
    matrix: [
      [1, 1, 1],
      [1, 1, 1],
    ],
    weight: 4,
  },
  {
    matrix: [
      [1, 1],
      [1, 1],
      [1, 1],
    ],
    weight: 4,
  },

  // Small corners (2x2 L)
  {
    matrix: [
      [1, 0],
      [1, 1],
    ],
    weight: 8,
  },
  {
    matrix: [
      [0, 1],
      [1, 1],
    ],
    weight: 8,
  },
  {
    matrix: [
      [1, 1],
      [1, 0],
    ],
    weight: 8,
  },
  {
    matrix: [
      [1, 1],
      [0, 1],
    ],
    weight: 8,
  },

  // Classic Tetrominoes (T, L, J, S, Z)
  {
    matrix: [
      [1, 1, 1],
      [0, 1, 0],
    ],
    weight: 7,
  },
  {
    matrix: [
      [0, 1, 0],
      [1, 1, 1],
    ],
    weight: 7,
  },
  {
    matrix: [
      [1, 0],
      [1, 1],
      [1, 0],
    ],
    weight: 6,
  },
  {
    matrix: [
      [0, 1],
      [1, 1],
      [0, 1],
    ],
    weight: 6,
  },
  {
    matrix: [
      [1, 0],
      [1, 0],
      [1, 1],
    ],
    weight: 6,
  },
  {
    matrix: [
      [0, 1],
      [0, 1],
      [1, 1],
    ],
    weight: 6,
  },
  {
    matrix: [
      [1, 1, 0],
      [0, 1, 1],
    ],
    weight: 5,
  },
  {
    matrix: [
      [0, 1, 1],
      [1, 1, 0],
    ],
    weight: 5,
  },
  // 3x3 L-corners
  {
    matrix: [
      [1, 0, 0],
      [1, 0, 0],
      [1, 1, 1],
    ],
    weight: 4,
  },
  {
    matrix: [
      [0, 0, 1],
      [0, 0, 1],
      [1, 1, 1],
    ],
    weight: 4,
  },
  {
    matrix: [
      [1, 1, 1],
      [1, 0, 0],
      [1, 0, 0],
    ],
    weight: 4,
  },
  {
    matrix: [
      [1, 1, 1],
      [0, 0, 1],
      [0, 0, 1],
    ],
    weight: 4,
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

function pickWeightedShape(hardBias: number = 0): number[][] {
  const adjusted = PUZZLE_SHAPES.map((s) => {
    const cells = s.matrix.flat().filter(Boolean).length;
    const bonus = cells >= 5 ? 1 + hardBias * 1.4 : 1;
    return { matrix: s.matrix, w: s.weight * bonus };
  });
  const total = adjusted.reduce((acc, s) => acc + s.w, 0);
  let r = Math.random() * total;
  for (const s of adjusted) {
    r -= s.w;
    if (r <= 0) return s.matrix;
  }
  return PUZZLE_SHAPES[0].matrix;
}

export function createPuzzleTray(
  grid?: (BlockColor | null)[][],
  hardBias: number = 0
): PuzzlePiece[] {
  const pieces: PuzzlePiece[] = [];
  for (let i = 0; i < 3; i++) {
    const matrix = pickWeightedShape(hardBias);
    const color = COLOR_LIST[Math.floor(Math.random() * COLOR_LIST.length)];
    let cellCount = 0;
    for (const row of matrix) {
      for (const v of row) {
        if (v) cellCount++;
      }
    }
    pieces.push({
      uid: `p-${pieceCounter++}`,
      matrix,
      color,
      cellCount,
    });
  }

  // Ensure at least 1 piece in a fresh tray can fit if the grid isn't completely doomed
  if (grid && !canAnyPieceFit(grid, pieces)) {
    const smallFallbacks = [
      [[1]],
      [[1, 1]],
      [[1], [1]],
      [
        [1, 0],
        [1, 1],
      ],
    ];
    for (const candidate of smallFallbacks) {
      const testPiece: PuzzlePiece = {
        uid: pieces[0].uid,
        matrix: candidate,
        color: pieces[0].color,
        cellCount: candidate.flat().filter(Boolean).length,
      };
      if (canPieceFitAnywhere(grid, testPiece.matrix)) {
        pieces[0] = testPiece;
        break;
      }
    }
  }

  return pieces;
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
  const temp = grid.map((row) => [...row]);
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c]) {
        temp[startRow + r][startCol + c] = 'cyan';
      }
    }
  }

  const fullRows: number[] = [];
  const fullCols: number[] = [];

  for (let r = 0; r < size; r++) {
    if (temp[r].every((cell) => cell !== null)) fullRows.push(r);
  }
  for (let c = 0; c < size; c++) {
    let allFilled = true;
    for (let r = 0; r < size; r++) {
      if (temp[r][c] === null) {
        allFilled = false;
        break;
      }
    }
    if (allFilled) fullCols.push(c);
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

    for (let r = 0; r <= size - pRows; r++) {
      for (let c = 0; c <= size - pCols; c++) {
        if (!canPlacePuzzlePiece(grid, piece.matrix, r, c)) continue;

        const { fullRows, fullCols } = findCompletedLinesAfterPlace(grid, piece.matrix, r, c);
        const lines = fullRows.length + fullCols.length;
        // Prefer clearing lines, filling edges/clusters, and larger pieces
        let evalScore = lines * 120 + piece.cellCount * 3;
        if (r === 0 || r + pRows === size) evalScore += 4;
        if (c === 0 || c + pCols === size) evalScore += 4;

        // Bonus for touching existing filled neighbors (keeps board compact)
        for (let pr = 0; pr < pRows; pr++) {
          for (let pc = 0; pc < pCols; pc++) {
            if (!piece.matrix[pr][pc]) continue;
            const gr = r + pr;
            const gc = c + pc;
            if (gr > 0 && grid[gr - 1][gc]) evalScore += 2;
            if (gr < size - 1 && grid[gr + 1][gc]) evalScore += 2;
            if (gc > 0 && grid[gr][gc - 1]) evalScore += 2;
            if (gc < size - 1 && grid[gr][gc + 1]) evalScore += 2;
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

