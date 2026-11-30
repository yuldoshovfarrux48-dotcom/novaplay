import { BlockColor } from './types';

export interface AdventureLevel {
  level: number;
  targetLines: number;
  grid: (BlockColor | null)[][];
  hardBias: number; // 0..1 difficulty ramp for piece generation
}

const COLORS: BlockColor[] = ['amber', 'emerald', 'rose', 'cyan', 'violet', 'orange', 'blue'];

function emptyBoard(): (BlockColor | null)[][] {
  return Array.from({ length: 8 }, () => Array<BlockColor | null>(8).fill(null));
}

export function buildAdventureLevel(levelNum: number): AdventureLevel {
  const grid = emptyBoard();
  const targetLines = Math.min(18, 3 + (levelNum - 1) * 2);
  const hardBias = Math.min(0.85, (levelNum - 1) * 0.12);

  if (levelNum === 1) {
    // Gentle warm-up with 4 corner starter gems so first clear is super satisfying
    grid[3][3] = 'amber';
    grid[3][4] = 'amber';
    grid[4][3] = 'cyan';
    grid[4][4] = 'cyan';
    return { level: 1, targetLines, grid, hardBias };
  }

  if (levelNum === 2) {
    // Corner clusters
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
    // Center cross frame
    for (let i = 1; i < 7; i++) {
      if (i !== 3 && i !== 4) {
        grid[3][i] = 'violet';
        grid[i][4] = 'emerald';
      }
    }
    return { level: 3, targetLines, grid, hardBias };
  }

  // Level 4+: Procedural balanced mosaic islands that increase in density cleanly
  // Never completely fills any row or column at start
  const seedCount = Math.min(24, 10 + levelNum * 2);
  let placed = 0;
  let attempts = 0;
  while (placed < seedCount && attempts < 200) {
    attempts++;
    const r = (placed * 3 + attempts + levelNum) % 8;
    const c = (placed * 5 + attempts * 2 + levelNum * 3) % 8;
    if (grid[r][c] !== null) continue;
    const rowFill = grid[r].filter(Boolean).length;
    const colFill = grid.reduce((acc, row) => acc + (row[c] ? 1 : 0), 0);
    if (rowFill >= 5 || colFill >= 5) continue;
    grid[r][c] = COLORS[(r + c + levelNum) % COLORS.length];
    placed++;
  }

  return { level: levelNum, targetLines, grid, hardBias };
}
