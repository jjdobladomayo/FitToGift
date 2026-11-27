import React, { useCallback, useMemo, useRef, useState } from 'react';
import type { CellCoord, PlacedWord, PuzzleBoard } from '../types/game';
import { coordKey, getLineCells } from '../utils/wordSearch';
import { playStepTick } from '../utils/sound';

interface WordGridProps {
  board: PuzzleBoard;
  foundWordIds: Set<string>;
  recentlyFoundCells: Set<string>;
  soundEnabled: boolean;
  onAttemptWord: (cells: CellCoord[]) => 'found' | 'already' | 'invalid';
}

export function WordGrid({
  board,
  foundWordIds,
  recentlyFoundCells,
  soundEnabled,
  onAttemptWord,
}: WordGridProps) {
  const [dragStart, setDragStart] = useState<CellCoord | null>(null);
  const [dragCurrent, setDragCurrent] = useState<CellCoord | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [tapAnchor, setTapAnchor] = useState<CellCoord | null>(null);
  const [shakeBoard, setShakeBoard] = useState(false);

  const lastSteppedKeyRef = useRef<string | null>(null);
  const movedDuringDragRef = useRef(false);

  const foundWords = useMemo(
    () => board.placedWords.filter((pw: PlacedWord) => foundWordIds.has(pw.id)),
    [board.placedWords, foundWordIds]
  );

  const foundCellsSet = useMemo(() => {
    const set = new Set<string>();
    foundWords.forEach((pw) => {
      pw.cells.forEach((c) => set.add(coordKey(c)));
    });
    return set;
  }, [foundWords]);

  const activeCells = useMemo(() => {
    if (dragStart && dragCurrent) {
      return getLineCells(dragStart, dragCurrent);
    }
    if (tapAnchor) {
      return [tapAnchor];
    }
    return [];
  }, [dragStart, dragCurrent, tapAnchor]);

  const activeCellsSet = useMemo(
    () => new Set(activeCells.map(coordKey)),
    [activeCells]
  );

  const previewLetters = useMemo(() => {
    if (activeCells.length === 0) return '';
    return activeCells
      .map(({ row, col }) => board.grid[row]?.[col] ?? '')
      .join('');
  }, [activeCells, board.grid]);

  const triggerShake = useCallback(() => {
    setShakeBoard(true);
    window.setTimeout(() => setShakeBoard(false), 200);
  }, []);

  const readCellFromPoint = (clientX: number, clientY: number): CellCoord | null => {
    const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
    if (!el) return null;
    const cellEl = el.closest<HTMLElement>('[data-cell-row]');
    if (!cellEl) return null;
    const row = Number(cellEl.dataset.cellRow);
    const col = Number(cellEl.dataset.cellCol);
    if (Number.isNaN(row) || Number.isNaN(col)) return null;
    return { row, col };
  };

  const handlePointerDown = (row: number, col: number, e: React.PointerEvent) => {
    e.preventDefault();
    const coord = { row, col };

    // Resolve two-tap selection cleanly
    if (tapAnchor && (tapAnchor.row !== row || tapAnchor.col !== col)) {
      const cells = getLineCells(tapAnchor, coord);
      const outcome = onAttemptWord(cells);
      if (outcome === 'invalid') {
        triggerShake();
      }
      setTapAnchor(null);
      setDragStart(null);
      setDragCurrent(null);
      setIsDragging(false);
      return;
    }

    setIsDragging(true);
    setDragStart(coord);
    setDragCurrent(coord);
    movedDuringDragRef.current = false;
    lastSteppedKeyRef.current = coordKey(coord);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !dragStart) return;
    const hovered = readCellFromPoint(e.clientX, e.clientY);
    if (!hovered) return;

    const nextKey = coordKey(hovered);
    if (nextKey !== lastSteppedKeyRef.current) {
      lastSteppedKeyRef.current = nextKey;
      movedDuringDragRef.current = true;
      setDragCurrent(hovered);
      playStepTick(soundEnabled);
    }
  };

  const finishSelection = () => {
    if (!isDragging || !dragStart || !dragCurrent) return;

    const isSingleCell =
      dragStart.row === dragCurrent.row && dragStart.col === dragCurrent.col;

    if (isSingleCell && !movedDuringDragRef.current) {
      if (tapAnchor && tapAnchor.row === dragStart.row && tapAnchor.col === dragStart.col) {
        setTapAnchor(null);
      } else {
        setTapAnchor(dragStart);
      }
    } else {
      const cells = getLineCells(dragStart, dragCurrent);
      if (cells.length >= 2) {
        const outcome = onAttemptWord(cells);
        if (outcome === 'invalid') {
          triggerShake();
        }
      }
      setTapAnchor(null);
    }

    setIsDragging(false);
    setDragStart(null);
    setDragCurrent(null);
    lastSteppedKeyRef.current = null;
  };

  const letterFontClass =
    board.size >= 14
      ? 'text-[0.75rem] sm:text-sm'
      : board.size >= 12
        ? 'text-[0.82rem] sm:text-[0.95rem]'
        : 'text-sm sm:text-base';

  const activeLineStart = activeCells.length > 0 ? activeCells[0] : null;
  const activeLineEnd =
    activeCells.length > 0 ? activeCells[activeCells.length - 1] : null;
  const svgDim = board.size * 100;

  return (
    <section aria-label="Tablero de sopa de letras" className="w-full">
      {/* Compact live selection strip — fixed height prevents any layout shift */}
      <div className="mb-2.5 flex items-center justify-between gap-3 min-h-[26px] px-0.5">
        <div className="text-xs text-slate-400">
          {tapAnchor
            ? 'Toca la última letra para cerrar la palabra'
            : 'Arrastra o toca inicio y fin para marcar'}
        </div>

        <div className="font-mono text-sm font-semibold tracking-widest text-amber-400 tabular-nums min-w-[84px] text-right">
          {previewLetters || '· · ·'}
        </div>
      </div>

      <div
        onPointerMove={handlePointerMove}
        onPointerUp={finishSelection}
        onPointerCancel={finishSelection}
        onPointerLeave={() => {
          if (isDragging) finishSelection();
        }}
        className={`relative w-full rounded-xl bg-[#0f172a] p-1.5 sm:p-2.5 border border-slate-700/80 select-none touch-none ${
          shakeBoard ? 'animate-grid-shake' : ''
        }`}
      >
        <div className="relative">
          {/* Interactive Letter Cells */}
          <div
            className="grid gap-[2px] sm:gap-1"
            style={{
              gridTemplateColumns: `repeat(${board.size}, minmax(0, 1fr))`,
            }}
            role="grid"
            aria-label={`Cuadrícula de ${board.size} por ${board.size} letras`}
          >
            {board.grid.map((rowArr, rIdx) =>
              rowArr.map((letter, cIdx) => {
                const key = `${rIdx}-${cIdx}`;
                const isSelected = activeCellsSet.has(key);
                const isFound = foundCellsSet.has(key);
                const isJustFound = recentlyFoundCells.has(key);

                let cellStyle =
                  'bg-[#334155] text-[#f8fafc] hover:bg-slate-600/90';

                if (isSelected) {
                  cellStyle =
                    'bg-[#f59e0b] text-[#0f172a] scale-[1.03] z-10';
                } else if (isFound) {
                  cellStyle =
                    'bg-[#059669]/90 text-[#f8fafc] ring-1 ring-emerald-400/30';
                }

                return (
                  <button
                    key={key}
                    type="button"
                    data-cell-row={rIdx}
                    data-cell-col={cIdx}
                    onPointerDown={(e) => handlePointerDown(rIdx, cIdx, e)}
                    aria-label={`Fila ${rIdx + 1}, columna ${cIdx + 1}, letra ${letter}${
                      isFound ? ', certificada' : ''
                    }`}
                    className={`relative aspect-square w-full flex items-center justify-center rounded-[4px] sm:rounded-md font-bold leading-none cursor-pointer transition-transform duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${letterFontClass} ${cellStyle} ${
                      isJustFound ? 'animate-cell-pop' : ''
                    }`}
                  >
                    {letter}
                  </button>
                );
              })
            )}
          </div>

          {/* Smooth Tactile Highlighter Capsules Overlay (SVG) */}
          <svg
            viewBox={`0 0 ${svgDim} ${svgDim}`}
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full z-20"
          >
            {/* Distinct soft emerald capsules for every found word */}
            {foundWords.map((pw) => (
              <line
                key={`cap-${pw.id}`}
                x1={pw.start.col * 100 + 50}
                y1={pw.start.row * 100 + 50}
                x2={pw.end.col * 100 + 50}
                y2={pw.end.row * 100 + 50}
                stroke="#34d399"
                strokeOpacity="0.22"
                strokeWidth="66"
                strokeLinecap="round"
              />
            ))}

            {/* Warm amber live drag capsule */}
            {activeLineStart && activeLineEnd && (
              <line
                x1={activeLineStart.col * 100 + 50}
                y1={activeLineStart.row * 100 + 50}
                x2={activeLineEnd.col * 100 + 50}
                y2={activeLineEnd.row * 100 + 50}
                stroke="#fbbf24"
                strokeOpacity="0.32"
                strokeWidth="70"
                strokeLinecap="round"
              />
            )}
          </svg>
        </div>
      </div>
    </section>
  );
}
