import type {
  AuditConfig,
  CellCoord,
  Difficulty,
  DirectionLabel,
  PlacedWord,
  PuzzleBoard,
  WordEntry,
  WordMaskMode,
} from '../types/game';

interface DirectionVector {
  dr: number;
  dc: number;
  label: DirectionLabel;
  reversed: boolean;
}

const DIRECTIONS_EASY: DirectionVector[] = [
  { dr: 0, dc: 1, label: 'Horizontal', reversed: false },
  { dr: 1, dc: 0, label: 'Vertical', reversed: false },
];

const DIRECTIONS_NORMAL: DirectionVector[] = [
  ...DIRECTIONS_EASY,
  { dr: 1, dc: 1, label: 'Diagonal', reversed: false },
  { dr: -1, dc: 1, label: 'Diagonal', reversed: false },
];

const DIRECTIONS_EXPERT: DirectionVector[] = [
  ...DIRECTIONS_NORMAL,
  { dr: 0, dc: -1, label: 'Horizontal', reversed: true },
  { dr: -1, dc: 0, label: 'Vertical', reversed: true },
  { dr: -1, dc: -1, label: 'Diagonal', reversed: true },
  { dr: 1, dc: -1, label: 'Diagonal', reversed: true },
];

// Weighted Spanish letter frequency for natural decoy fill
const SPANISH_FILL_ALPHABET =
  'AAAAAEEEEEEEIIIIOOOOUUULLLLNNNNRRRRSSSSSTTTTDDDCCCBBMMPPGVFHQYZJÑX';

export function normalizeSpanishWord(raw: string): string {
  const upper = raw.trim().toUpperCase();
  // Preserve Ñ while stripping Spanish acute accents & diaeresis
  return upper
    .replace(/Ñ/g, '__ENIE__')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/__ENIE__/g, 'Ñ')
    .replace(/[^A-ZÑ]/g, '');
}

function getDirections(difficulty: Difficulty): DirectionVector[] {
  if (difficulty === 'facil') return DIRECTIONS_EASY;
  if (difficulty === 'experto') return DIRECTIONS_EXPERT;
  return DIRECTIONS_NORMAL;
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function scrambleWord(word: string): string {
  const chars = Array.from(word.trim().toUpperCase().replace(/\s+/g, ''));
  const uniqueChars = new Set(chars);
  if (chars.length <= 1 || uniqueChars.size <= 1) {
    return chars.join('');
  }

  const original = chars.join('');
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const candidate = shuffleArray(chars).join('');
    if (candidate !== original) {
      return candidate;
    }
  }

  // Deterministic rotation fallback guaranteeing difference
  return `${chars.slice(1).join('')}${chars[0]}`;
}

/**
 * Locks exactly 2 positions of the target word into their true ordered spots
 * and scrambles only the remaining letters into the other positions.
 */
export function applyTwoPositionHint(
  word: string,
  currentScrambled: string
): { lockedIndices: number[]; partialScrambled: string } {
  const chars = Array.from(word.trim().toUpperCase().replace(/\s+/g, ''));
  const scrambledChars = Array.from(
    currentScrambled.trim().toUpperCase().replace(/\s+/g, '')
  );
  const len = chars.length;

  if (len <= 2) {
    return {
      lockedIndices: len > 0 ? [0] : [],
      partialScrambled: currentScrambled,
    };
  }

  // Prefer indices that are currently out of place in the scrambled string
  const allIndices = Array.from({ length: len }, (_, i) => i);
  const outOfPlace = allIndices.filter((i) => scrambledChars[i] !== chars[i]);
  const pool = shuffleArray(outOfPlace.length >= 2 ? outOfPlace : allIndices);
  const lockedIndices = pool.slice(0, 2).sort((a, b) => a - b);
  const lockedSet = new Set(lockedIndices);

  const remainingIndices = allIndices.filter((i) => !lockedSet.has(i));
  const remainingChars = remainingIndices.map((i) => chars[i]);
  const remainingOriginal = remainingChars.join('');

  let shuffledRemaining = remainingChars;
  const uniqueRemaining = new Set(remainingChars);
  if (remainingChars.length > 1 && uniqueRemaining.size > 1) {
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const candidate = shuffleArray(remainingChars);
      if (candidate.join('') !== remainingOriginal) {
        shuffledRemaining = candidate;
        break;
      }
    }
    if (shuffledRemaining.join('') === remainingOriginal) {
      shuffledRemaining = [...remainingChars.slice(1), remainingChars[0]];
    }
  }

  const result = [...chars];
  remainingIndices.forEach((gridIdx, rIdx) => {
    result[gridIdx] = shuffledRemaining[rIdx];
  });

  return {
    lockedIndices,
    partialScrambled: result.join(''),
  };
}

function tryBuildBoard(
  size: number,
  entries: Array<WordEntry & { normalized: string }>,
  directions: DirectionVector[]
): PuzzleBoard | null {
  const grid: string[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => '')
  );
  const placedWords: PlacedWord[] = [];

  // Place longest words first to maximize success and natural overlaps
  const sortedEntries = [...entries].sort(
    (a, b) => b.normalized.length - a.normalized.length
  );

  for (const entry of sortedEntries) {
    const word = entry.normalized;
    const candidates: Array<{
      row: number;
      col: number;
      dir: DirectionVector;
      overlaps: number;
    }> = [];

    for (const dir of directions) {
      for (let r = 0; r < size; r += 1) {
        const endR = r + dir.dr * (word.length - 1);
        if (endR < 0 || endR >= size) continue;

        for (let c = 0; c < size; c += 1) {
          const endC = c + dir.dc * (word.length - 1);
          if (endC < 0 || endC >= size) continue;

          let valid = true;
          let overlaps = 0;

          for (let i = 0; i < word.length; i += 1) {
            const nr = r + dir.dr * i;
            const nc = c + dir.dc * i;
            const existing = grid[nr][nc];
            if (existing !== '' && existing !== word[i]) {
              valid = false;
              break;
            }
            if (existing === word[i]) {
              overlaps += 1;
            }
          }

          if (valid) {
            candidates.push({ row: r, col: c, dir, overlaps });
          }
        }
      }
    }

    if (candidates.length === 0) {
      return null;
    }

    // Prefer placements with overlaps occasionally so words weave cleanly
    const withOverlap = candidates.filter((c) => c.overlaps > 0);
    const pool =
      withOverlap.length > 0 && Math.random() < 0.72
        ? shuffleArray(withOverlap)
        : shuffleArray(candidates);

    const chosen = pool[0];
    const cells: CellCoord[] = [];

    for (let i = 0; i < word.length; i += 1) {
      const nr = chosen.row + chosen.dir.dr * i;
      const nc = chosen.col + chosen.dir.dc * i;
      grid[nr][nc] = word[i];
      cells.push({ row: nr, col: nc });
    }

    const displayWord = entry.word.trim().toUpperCase();
    placedWords.push({
      id: entry.id,
      word: displayWord,
      normalized: word,
      scrambled: scrambleWord(displayWord),
      note: entry.note,
      start: cells[0],
      end: cells[cells.length - 1],
      cells,
      directionLabel: chosen.dir.label,
      reversed: chosen.dir.reversed,
    });
  }

  // Fill empty cells with realistic Spanish letters
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (grid[r][c] === '') {
        const idx = Math.floor(Math.random() * SPANISH_FILL_ALPHABET.length);
        grid[r][c] = SPANISH_FILL_ALPHABET[idx];
      }
    }
  }

  // Preserve original word order for checklist display
  const orderMap = new Map(entries.map((e, i) => [e.id, i]));
  placedWords.sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));

  return { size, grid, placedWords };
}

export function generatePuzzleBoard(config: AuditConfig): PuzzleBoard {
  const cleanedEntries = config.words
    .map((entry) => ({
      ...entry,
      normalized: normalizeSpanishWord(entry.word),
    }))
    .filter((entry) => entry.normalized.length >= 2);

  const longest = cleanedEntries.reduce(
    (max, item) => Math.max(max, item.normalized.length),
    6
  );
  let targetSize = Math.max(config.gridSize, longest, 8);
  if (targetSize > 15) targetSize = 15;

  const directions = getDirections(config.difficulty);

  // Try up to 40 attempts at targetSize, then gently expand if packed tightly
  for (let extra = 0; extra <= 3; extra += 1) {
    const size = Math.min(15, targetSize + extra);
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const board = tryBuildBoard(size, cleanedEntries, directions);
      if (board) {
        return board;
      }
    }
  }

  // Guaranteed fallback with all directions
  const fallbackSize = Math.min(15, Math.max(targetSize, longest + 2));
  const fallback = tryBuildBoard(fallbackSize, cleanedEntries, DIRECTIONS_EXPERT);
  if (fallback) return fallback;

  return {
    size: fallbackSize,
    grid: Array.from({ length: fallbackSize }, () =>
      Array.from({ length: fallbackSize }, () => 'A')
    ),
    placedWords: [],
  };
}

/**
 * Computes the cells along a snapped 8-way straight line from start to target.
 * Allows effortless diagonal and orthogonal dragging on touch and desktop.
 */
export function getLineCells(start: CellCoord, current: CellCoord): CellCoord[] {
  const dRow = current.row - start.row;
  const dCol = current.col - start.col;

  if (dRow === 0 && dCol === 0) {
    return [start];
  }

  const absR = Math.abs(dRow);
  const absC = Math.abs(dCol);

  let stepR = 0;
  let stepC = 0;
  let steps = 0;

  // Snap to nearest 45-degree axis
  const angle = Math.atan2(dRow, dCol);
  const octant = Math.round(angle / (Math.PI / 4));
  const normalizedOctant = ((octant % 8) + 8) % 8;

  switch (normalizedOctant) {
    case 0: // East
      stepR = 0;
      stepC = 1;
      steps = absC;
      break;
    case 1: // South-East
      stepR = 1;
      stepC = 1;
      steps = Math.max(absR, absC);
      break;
    case 2: // South
      stepR = 1;
      stepC = 0;
      steps = absR;
      break;
    case 3: // South-West
      stepR = 1;
      stepC = -1;
      steps = Math.max(absR, absC);
      break;
    case 4: // West
      stepR = 0;
      stepC = -1;
      steps = absC;
      break;
    case 5: // North-West
      stepR = -1;
      stepC = -1;
      steps = Math.max(absR, absC);
      break;
    case 6: // North
      stepR = -1;
      stepC = 0;
      steps = absR;
      break;
    case 7: // North-East
      stepR = -1;
      stepC = 1;
      steps = Math.max(absR, absC);
      break;
    default:
      return [start];
  }

  const cells: CellCoord[] = [];
  for (let i = 0; i <= steps; i += 1) {
    cells.push({
      row: start.row + stepR * i,
      col: start.col + stepC * i,
    });
  }
  return cells;
}

export function coordKey(coord: CellCoord): string {
  return `${coord.row}-${coord.col}`;
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * UTF-8 safe URL hash encoder/decoder so users can share custom Fit-to-Gift puzzles.
 */
export function encodeConfigToHash(config: AuditConfig): string {
  try {
    const json = JSON.stringify(config);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    const base64 = btoa(binary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    return `#cfg=${base64}`;
  } catch {
    return '';
  }
}

export function decodeConfigFromHash(hash: string): AuditConfig | null {
  if (!hash || !hash.startsWith('#cfg=')) return null;
  try {
    const raw = hash.slice(5).replace(/-/g, '+').replace(/_/g, '/');
    const pad = raw.length % 4 === 0 ? '' : '='.repeat(4 - (raw.length % 4));
    const binary = atob(raw + pad);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<AuditConfig>;

    if (
      !parsed ||
      typeof parsed.title !== 'string' ||
      !Array.isArray(parsed.words) ||
      parsed.words.length === 0
    ) {
      return null;
    }

    const validWords: WordEntry[] = parsed.words
      .filter((w) => w && typeof w.word === 'string' && normalizeSpanishWord(w.word).length >= 2)
      .slice(0, 16)
      .map((w, idx) => ({
        id: typeof w.id === 'string' ? w.id : `cw-${idx}`,
        word: w.word.trim().slice(0, 14),
        note: typeof w.note === 'string' ? w.note.slice(0, 120) : '',
      }));

    if (validWords.length === 0) return null;

    const gridSize =
      typeof parsed.gridSize === 'number' && parsed.gridSize >= 8 && parsed.gridSize <= 15
        ? parsed.gridSize
        : 12;

    const difficulty: Difficulty =
      parsed.difficulty === 'facil' ||
      parsed.difficulty === 'normal' ||
      parsed.difficulty === 'experto'
        ? parsed.difficulty
        : 'normal';

    const wordMaskMode: WordMaskMode =
      parsed.wordMaskMode === 'mezclada' ||
      parsed.wordMaskMode === 'borrosa' ||
      parsed.wordMaskMode === 'oculta' ||
      parsed.wordMaskMode === 'visible'
        ? parsed.wordMaskMode
        : 'mezclada';

    return {
      title: parsed.title.slice(0, 80),
      subtitle:
        typeof parsed.subtitle === 'string'
          ? parsed.subtitle.slice(0, 180)
          : 'Completa la inspección navideña para desbloquear tu regalo.',
      recipient:
        typeof parsed.recipient === 'string' ? parsed.recipient.slice(0, 60) : 'Afortunado/a',
      gridSize,
      difficulty,
      wordMaskMode,
      words: validWords,
      unlockMessage:
        typeof parsed.unlockMessage === 'string'
          ? parsed.unlockMessage.slice(0, 320)
          : undefined,
      giftTitle:
        typeof parsed.giftTitle === 'string'
          ? parsed.giftTitle.slice(0, 100)
          : 'Regalo Especial de Navidad 2026',
      giftMessage:
        typeof parsed.giftMessage === 'string'
          ? parsed.giftMessage.slice(0, 360)
          : 'Has completado la auditoría con éxito.',
      giftCode:
        typeof parsed.giftCode === 'string' ? parsed.giftCode.slice(0, 36) : 'FTG-2026',
      sender:
        typeof parsed.sender === 'string' ? parsed.sender.slice(0, 60) : 'Fit-to-Gift',
    };
  } catch {
    return null;
  }
}
