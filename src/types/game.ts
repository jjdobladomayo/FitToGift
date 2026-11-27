export type Difficulty = 'facil' | 'normal' | 'experto';

export type WordMaskMode = 'mezclada' | 'borrosa' | 'oculta' | 'visible';

export type GameState = 'REGISTER' | 'PHASE_1_SEARCH' | 'PHASE_2_CODE' | 'COMPLETED';

export interface WordEntry {
  id: string;
  word: string;
  note: string;
}

export interface AuditConfig {
  title: string;
  subtitle: string;
  recipient: string;
  gridSize: number;
  difficulty: Difficulty;
  wordMaskMode: WordMaskMode;
  words: WordEntry[];
  unlockMessage?: string;
  giftTitle: string;
  giftMessage: string;
  giftCode: string;
  sender: string;
}

export interface CellCoord {
  row: number;
  col: number;
}

export type DirectionLabel = 'Horizontal' | 'Vertical' | 'Diagonal';

export interface PlacedWord {
  id: string;
  word: string;
  normalized: string;
  scrambled: string;
  note: string;
  start: CellCoord;
  end: CellCoord;
  cells: CellCoord[];
  directionLabel: DirectionLabel;
  reversed: boolean;
}

export interface PuzzleBoard {
  size: number;
  grid: string[][];
  placedWords: PlacedWord[];
}

export interface WordHint {
  wordId: string;
  lockedIndices: number[];
  partialScrambled: string;
}
