import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Delete,
  Gift,
  KeyRound,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import type { PlacedWord } from '../types/game';
import { playInvalidTap, playStepTick } from '../utils/sound';

interface CodeUnscrambleStageProps {
  giftCode: string;
  recipient: string;
  unlockMessage?: string;
  certifiedWords: PlacedWord[];
  isCompleted: boolean;
  soundEnabled: boolean;
  onSolved: () => void;
  onOpenCertificate: () => void;
}

interface TileItem {
  id: string;
  char: string;
}

interface LayoutSlot {
  type: 'char' | 'separator';
  value: string;
  playableIndex: number;
}

function normalizeChar(ch: string): string {
  return ch
    .toUpperCase()
    .replace(/Ñ/g, '__ENIE__')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/__ENIE__/g, 'Ñ');
}

function isPlayableChar(ch: string): boolean {
  return /^[A-ZÑ0-9]$/.test(normalizeChar(ch));
}

function shuffleTiles(tiles: TileItem[], targetChars: string[]): TileItem[] {
  const copy = [...tiles];
  const targetStr = targetChars.join('');
  const uniqueChars = new Set(targetChars);

  for (let attempt = 0; attempt < 15; attempt += 1) {
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    if (uniqueChars.size <= 1 || copy.map((t) => t.char).join('') !== targetStr) {
      return copy;
    }
  }

  if (copy.length > 1) {
    return [...copy.slice(1), copy[0]];
  }
  return copy;
}

export function CodeUnscrambleStage({
  giftCode,
  recipient,
  unlockMessage,
  certifiedWords,
  isCompleted,
  soundEnabled,
  onSolved,
  onOpenCertificate,
}: CodeUnscrambleStageProps) {
  const [showNotesReview, setShowNotesReview] = useState(false);
  const { layoutSlots, targetChars } = useMemo(() => {
    const rawChars = Array.from(giftCode.trim().toUpperCase());
    const slots: LayoutSlot[] = [];
    const playable: string[] = [];

    rawChars.forEach((ch) => {
      if (isPlayableChar(ch)) {
        const clean = normalizeChar(ch);
        slots.push({
          type: 'char',
          value: clean,
          playableIndex: playable.length,
        });
        playable.push(clean);
      } else if (ch === '-' || ch === ' ' || ch === '_') {
        slots.push({
          type: 'separator',
          value: ch,
          playableIndex: -1,
        });
      }
    });

    return { layoutSlots: slots, targetChars: playable };
  }, [giftCode]);

  const initialTiles = useMemo<TileItem[]>(() => {
    const base = targetChars.map((char, idx) => ({
      id: `tile-${idx}-${char}`,
      char,
    }));
    return shuffleTiles(base, targetChars);
  }, [targetChars]);

  const [bankOrder, setBankOrder] = useState<TileItem[]>(() => initialTiles);
  const [placed, setPlaced] = useState<Array<TileItem | null>>(() =>
    Array.from({ length: targetChars.length }, () => null)
  );
  const [errorMsg, setErrorMsg] = useState('');
  const [shake, setShake] = useState(false);

  useEffect(() => {
    setBankOrder(initialTiles);
    setPlaced(Array.from({ length: targetChars.length }, () => null));
    setErrorMsg('');
  }, [initialTiles, targetChars.length]);

  const placedIds = useMemo(() => {
    const set = new Set<string>();
    placed.forEach((tile) => {
      if (tile) set.add(tile.id);
    });
    return set;
  }, [placed]);

  const validateAttempt = useCallback(
    (nextPlaced: Array<TileItem | null>) => {
      if (nextPlaced.some((t) => t === null)) return;

      const attempt = nextPlaced.map((t) => t?.char ?? '').join('');
      const expected = targetChars.join('');

      if (attempt === expected) {
        setErrorMsg('');
        onSolved();
      } else {
        playInvalidTap(soundEnabled);
        setShake(true);
        setErrorMsg(
          'El orden no coincide todavía. Toca cualquier casilla para corregirla.'
        );
        window.setTimeout(() => setShake(false), 220);
      }
    },
    [onSolved, soundEnabled, targetChars]
  );

  const handleSelectBankTile = useCallback(
    (tile: TileItem) => {
      if (isCompleted || placedIds.has(tile.id)) return;

      const nextEmpty = placed.findIndex((slot) => slot === null);
      if (nextEmpty === -1) return;

      const nextPlaced = [...placed];
      nextPlaced[nextEmpty] = tile;
      setPlaced(nextPlaced);
      setErrorMsg('');
      playStepTick(soundEnabled);

      if (nextPlaced.every((slot) => slot !== null)) {
        validateAttempt(nextPlaced);
      }
    },
    [isCompleted, placed, placedIds, soundEnabled, validateAttempt]
  );

  const handleRemoveSlot = useCallback(
    (playableIndex: number) => {
      if (isCompleted || !placed[playableIndex]) return;

      const nextPlaced = [...placed];
      nextPlaced[playableIndex] = null;
      setPlaced(nextPlaced);
      setErrorMsg('');
      playStepTick(soundEnabled);
    },
    [isCompleted, placed, soundEnabled]
  );

  const handleBackspace = useCallback(() => {
    if (isCompleted) return;
    for (let i = placed.length - 1; i >= 0; i -= 1) {
      if (placed[i] !== null) {
        const nextPlaced = [...placed];
        nextPlaced[i] = null;
        setPlaced(nextPlaced);
        setErrorMsg('');
        playStepTick(soundEnabled);
        return;
      }
    }
  }, [isCompleted, placed, soundEnabled]);

  const handleClearAll = () => {
    if (isCompleted) return;
    setPlaced(Array.from({ length: targetChars.length }, () => null));
    setErrorMsg('');
  };

  const handleReshuffleBank = () => {
    if (isCompleted) return;
    setBankOrder((prev) => shuffleTiles(prev, targetChars));
    playStepTick(soundEnabled);
  };

  useEffect(() => {
    if (isCompleted) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
        return;
      }

      if (e.key.length === 1 && isPlayableChar(e.key)) {
        const keyChar = normalizeChar(e.key);
        const match = bankOrder.find(
          (t) => t.char === keyChar && !placedIds.has(t.id)
        );
        if (match) {
          e.preventDefault();
          handleSelectBankTile(match);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bankOrder, handleBackspace, handleSelectBankTile, isCompleted, placedIds]);

  return (
    <section
      aria-labelledby="phase-2-title"
      className="py-2 sm:py-4 max-w-2xl mx-auto animate-stage-in"
    >
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-400 mb-2">
          <Check className="h-3.5 w-3.5 stroke-[3]" />
          <span>Parte teórica superada ({certifiedWords.length} competencias certificadas)</span>
        </div>

        <h2
          id="phase-2-title"
          className="font-display text-2xl sm:text-3xl font-semibold text-slate-50 text-balance"
        >
          {isCompleted
            ? 'Credencial oficial verificada'
            : 'Fase 2: Valida tu credencial final'}
        </h2>

        <p className="mt-2 text-sm text-slate-300 max-w-lg mx-auto leading-relaxed">
          {isCompleted
            ? unlockMessage?.trim() ||
              `¡Enhorabuena, ${recipient}! Has validado tu credencial y tu diploma ya está desbloqueado.`
            : 'Teoría superada (con o sin cobertura en el campo). Ordena las fichas sin pistas ni Copilot para validar tu certificado y liberar el regalo.'}
        </p>
      </div>

      {/* Answer Slots */}
      <div
        className={`rounded-xl bg-[#0f172a] border p-4 sm:p-6 mb-6 ${
          isCompleted
            ? 'border-emerald-500/50'
            : errorMsg
              ? 'border-amber-500/50'
              : 'border-slate-700/80'
        } ${shake ? 'animate-grid-shake' : ''}`}
      >
        <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-4">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-300">
            <KeyRound className="h-3.5 w-3.5 text-amber-400" />
            <span>Código secreto</span>
          </span>
          <span className="font-mono tabular-nums">
            {placed.filter(Boolean).length}/{targetChars.length} fichas
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
          {layoutSlots.map((slot, idx) => {
            if (slot.type === 'separator') {
              return (
                <span
                  key={`sep-${idx}`}
                  aria-hidden="true"
                  className="px-1 font-mono text-lg font-bold text-slate-500 select-none"
                >
                  {slot.value === ' ' ? '\u00A0\u00A0' : slot.value}
                </span>
              );
            }

            const pIdx = slot.playableIndex;
            const tile = placed[pIdx];

            let slotClass =
              'bg-slate-800/70 border-slate-700 text-slate-500 border-dashed';
            if (isCompleted) {
              slotClass =
                'bg-[#059669] border-emerald-400/50 text-slate-50 border-solid';
            } else if (tile) {
              slotClass =
                'bg-amber-500 border-amber-400 text-[#0f172a] border-solid hover:bg-amber-400 cursor-pointer';
            }

            return (
              <button
                key={`slot-${pIdx}`}
                type="button"
                disabled={!tile || isCompleted}
                onClick={() => handleRemoveSlot(pIdx)}
                aria-label={
                  tile
                    ? `Posición ${pIdx + 1}: ${tile.char}, pulsar para quitar`
                    : `Posición ${pIdx + 1} vacía`
                }
                className={`h-11 w-10 sm:h-12 sm:w-11 rounded-lg border font-mono text-base sm:text-lg font-bold flex items-center justify-center transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${slotClass}`}
              >
                {isCompleted ? slot.value : tile ? tile.char : ''}
              </button>
            );
          })}
        </div>

        {/* Inline error feedback */}
        <div
          aria-live="polite"
          className="mt-4 min-h-[20px] text-center text-xs text-amber-400"
        >
          {errorMsg}
        </div>
      </div>

      {/* Scrambled Tile Bank (No hints in Phase 2) */}
      {!isCompleted ? (
        <>
          <div className="mb-6">
            <p className="text-xs text-slate-400 text-center mb-3">
              Toca las fichas (o escribe con el teclado) para formar el código:
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {bankOrder.map((tile) => {
                const isUsed = placedIds.has(tile.id);
                return (
                  <button
                    key={tile.id}
                    type="button"
                    disabled={isUsed}
                    onClick={() => handleSelectBankTile(tile)}
                    aria-label={`Ficha ${tile.char}${isUsed ? ', ya colocada' : ''}`}
                    className={`h-11 min-w-[42px] px-3 rounded-lg font-mono text-base font-bold border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      isUsed
                        ? 'bg-slate-800/40 border-slate-800 text-slate-600 opacity-35 cursor-not-allowed scale-95'
                        : 'bg-[#334155] border-slate-600 text-slate-50 hover:border-amber-400 hover:bg-slate-600 cursor-pointer active:scale-95'
                    }`}
                  >
                    {tile.char}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleBackspace}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3.5 py-2.5 text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Delete className="h-4 w-4 text-slate-400" />
              <span>Borrar</span>
            </button>

            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3.5 py-2.5 text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
              <span>Limpiar</span>
            </button>

            <button
              type="button"
              onClick={handleReshuffleBank}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3.5 py-2.5 text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Shuffle className="h-3.5 w-3.5 text-slate-400" />
              <span>Mezclar fichas</span>
            </button>
          </div>
        </>
      ) : (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onOpenCertificate}
            className="inline-flex items-center gap-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0f172a] font-bold px-6 py-3 text-sm transition-colors cursor-pointer shadow-lg shadow-amber-500/15"
          >
            <Gift className="h-4 w-4" />
            <span>Abrir certificado y regalo</span>
          </button>
        </div>
      )}

      {/* Collapsible review of Phase 1 certified words & jokes */}
      {certifiedWords.length > 0 && (
        <div className="mt-8 pt-5 border-t border-slate-700/70">
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setShowNotesReview((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
            >
              <span>
                {showNotesReview
                  ? 'Ocultar competencias certificadas'
                  : `Ver las ${certifiedWords.length} competencias y sus notas`}
              </span>
              {showNotesReview ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {showNotesReview && (
            <ul className="mt-4 divide-y divide-slate-800 rounded-xl bg-[#0f172a]/75 border border-slate-700/70 px-4 py-1 animate-stage-in">
              {certifiedWords.map((item) => (
                <li key={item.id} className="py-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0 stroke-[3]" />
                    <span className="font-mono font-semibold text-slate-100">
                      {item.word}
                    </span>
                  </div>
                  {item.note && (
                    <p className="mt-0.5 pl-5.5 text-slate-400 leading-snug">
                      {item.note}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
