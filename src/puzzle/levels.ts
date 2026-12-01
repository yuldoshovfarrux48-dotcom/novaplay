import { BlockColor } from './types';

export interface AdventureLevel {
  level: number;
  targetLines: number;
  grid: (BlockColor | null)[][];
  hardBias: number; // 0..0.45 gentle difficulty ramp
}

const COLORS: BlockColor[] = ['amber', 'emerald', 'rose', 'cyan', 'violet', 'orange', 'blue'];

function emptyBoard(): (BlockColor | null)[][] {
  return Array.from({ length: 8 }, () => Array<BlockColor | null>(8).fill(null));
}

export function buildAdventureLevel(levelNum: number): AdventureLevel {
  const grid = emptyBoard();
  // Smooth, fair line goal ramp: Level 1=3, Level 2=4, Level 3=5 ... max 12
  const targetLines = Math.min(12, 2 + levelNum);
  const hardBias = Math.min(0.22, (levelNum - 1) * 0.025);

  if (levelNum === 1) {
    grid[3][3] = 'amber';
    grid[3][4] = 'amber';
    grid[4][3] = 'cyan';
    grid[4][4] = 'cyan';
    return { level: 1, targetLines, grid, hardBias };
  }

  if (levelNum === 2) {
    const pts = [
      [0, 0], [0, 1], [1, 0],
      [0, 6], [0, 7], [1, 7],
      [6, 0], [7, 0], [7, 1],
      [6, 7], [7, 6], [7, 7],
    ];
    pts.forEach(([r, c], i) => {
      grid[r][c] = COLORS[i % 2 === 0 ? 0 : 1];
    });
    return { level: 2, targetLines, grid, hardBias };
  }

  if (levelNum === 3) {
    for (let i = 2; i < 6; i++) {
      grid[3][i] = 'violet';
      grid[i][4] = 'emerald';
    }
    return { level: 3, targetLines, grid, hardBias };
  }

  // Endless Level 4+: clean airy geometric patterns (max ~10-12 starter blocks so big pieces always fit)
  const patternType = (levelNum - 4) % 5;
  const c1 = COLORS[levelNum % COLORS.length];
  const c2 = COLORS[(levelNum + 2) % COLORS.length];

  if (patternType === 0) {
    // Open diamond ring (8 blocks)
    const pts = [
      [1, 3], [1, 4],
      [3, 1], [3, 6],
      [4, 1], [4, 6],
      [6, 3], [6, 4],
    ];
    pts.forEach(([r, c], i) => {
      grid[r][c] = i % 2 === 0 ? c1 : c2;
    });
  } else if (patternType === 1) {
    // Twin corner arches (8 blocks)
    [
      [0, 0], [0, 1], [1, 0],
      [0, 6], [0, 7], [1, 7],
      [7, 3], [7, 4],
    ].forEach(([r, c], i) => {
      grid[r][c] = i % 2 === 0 ? c1 : c2;
    });
  } else if (patternType === 2) {
    // Stepped diagonal (8 blocks)
    for (let i = 0; i < 4; i++) {
      grid[i + 2][i + 1] = c1;
      grid[i + 2][6 - i] = c2;
    }
  } else if (patternType === 3) {
    // Side pillars (10 blocks)
    for (let r = 2; r <= 5; r++) {
      grid[r][1] = c1;
      grid[r][6] = c2;
    }
    grid[3][3] = c1;
    grid[4][4] = c2;
  } else {
    // Balanced mosaic (6-10 blocks, spaced cleanly)
    const seedCount = Math.min(10, 6 + Math.floor(levelNum / 3));
    let placed = 0;
    let attempts = 0;
    while (placed < seedCount && attempts < 180) {
      attempts++;
      const r = (placed * 3 + attempts + levelNum) % 8;
      const c = (placed * 5 + attempts * 2 + levelNum * 3) % 8;
      if (grid[r][c] !== null) continue;
      const rowFill = grid[r].filter(Boolean).length;
      const colFill = grid.reduce((acc, row) => acc + (row[c] ? 1 : 0), 0);
      if (rowFill >= 3 || colFill >= 3) continue;
      grid[r][c] = COLORS[(r + c + levelNum) % COLORS.length];
      placed++;
    }
  }

  return { level: levelNum, targetLines, grid, hardBias };
}
