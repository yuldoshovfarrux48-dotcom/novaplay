export type GameMode = 'adventure' | 'puzzle8x8' | 'classic_tetris';

export type GameStatus = 'SPLASH' | 'TITLE' | 'PLAYING' | 'PAUSED' | 'LEVEL_COMPLETE' | 'GAME_OVER';

export type Language = 'uz' | 'ru' | 'en';

export type BlockColor =
  | 'cyan'
  | 'amber'
  | 'emerald'
  | 'rose'
  | 'blue'
  | 'orange'
  | 'violet';

export type TetrominoType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

export interface PuzzlePiece {
  uid: string;
  matrix: number[][];
  color: BlockColor;
  cellCount: number;
}

export interface HighScores {
  adventure: number;
  adventureLevel: number;
  puzzle8x8: number;
  classic_tetris: number;
}

export interface GameEndSummary {
  mode: GameMode;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  linesOrClears: number;
  levelOrMaxCombo: number;
}
