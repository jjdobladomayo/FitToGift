import {
  ArrowRight,
  Check,
  Gift,
  Lightbulb,
  Lock,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AuditConfig, PlacedWord, WordHint, WordMaskMode } from '../types/game';
import { formatDuration } from '../utils/wordSearch';

interface AuditPanelProps {
  config: AuditConfig;
  placedWords: PlacedWord[];
  foundWordIds: Set<string>;
  elapsedSeconds: number;
  hintsUsed: number;
  wordHints: Record<string, WordHint>;
  canRequestHint: boolean;
  soundEnabled: boolean;
  isPhase1Done: boolean;
  isCompleted: boolean;
  onChangeMaskMode: (mode: WordMaskMode) => void;
  onRequestHint: () => void;
  onToggleSound: () => void;
  onResetBoard: () => void;
  onProceedToPhase2: () => void;
  onOpenGiftReveal: () => void;
}

const MASK_OPTIONS: Array<{ id: WordMaskMode; label: string }> = [
  { id: 'mezclada', label: 'Mezclada' },
  { id: 'borrosa', label: 'Borrosa' },
  { id: 'oculta', label: 'Oculta' },
];

export function AuditPanel({
  config,
  placedWords,
  foundWordIds,
  elapsedSeconds,
  hintsUsed,
  wordHints,
  canRequestHint,
  soundEnabled,
  isPhase1Done,
  isCompleted,
  onChangeMaskMode,
  onRequestHint,
  onToggleSound,
  onResetBoard,
  onProceedToPhase2,
  onOpenGiftReveal,
}: AuditPanelProps) {
  const totalWords = placedWords.length;
  const foundCount = foundWordIds.size;
  const progressPct = totalWords > 0 ? Math.round((foundCount / totalWords) * 100) : 0;
  const maskMode = config.wordMaskMode ?? 'mezclada';

  const difficultyLabel =
    config.difficulty === 'facil'
      ? 'Fácil'
      : config.difficulty === 'experto'
        ? 'Experto'
        : 'Normal';

  return (
    <aside className="flex flex-col h-full justify-between gap-6">
      {/* Progress & Audit Telemetry */}
      <div>
        <div className="flex items-baseline justify-between gap-4 mb-2">
          <h2 className="text-base font-semibold text-slate-100">
            Competencias a certificar
          </h2>
          <div className="flex items-center gap-2 font-mono text-xs text-slate-400 tabular-nums">
            <span className="text-emerald-400 font-semibold">
              {foundCount}/{totalWords}
            </span>
            <span aria-hidden="true">·</span>
            <span>{formatDuration(elapsedSeconds)}</span>
          </div>
        </div>

        <div
          className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden mb-3"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progreso de la certificación"
        >
          <div
            className="h-full bg-emerald-500 transition-transform duration-200 origin-left"
            style={{ transform: `scaleX(${progressPct / 100})` }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400 mb-4">
          <span>Nivel {difficultyLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">Pistas: {hintsUsed}</span>
        </div>

        {/* Mask Mode Switcher: Mezclada | Borrosa | Oculta */}
        <div
          role="group"
          aria-label="Estilo de camuflaje de la lista"
          className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#0f172a] border border-slate-700/80 mb-4"
        >
          {MASK_OPTIONS.map((option) => {
            const isActive = maskMode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onChangeMaskMode(option.id)}
                className={`py-1.5 px-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-slate-700 text-amber-300 shadow-xs'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {/* Word Checklist */}
        <ul className="divide-y divide-slate-700/60 border-t border-b border-slate-700/60 max-h-[360px] overflow-y-auto pr-1">
          {placedWords.map((item) => {
            const isFound = foundWordIds.has(item.id);
            const hint = wordHints[item.id];
            const lockedSet = new Set(hint?.lockedIndices ?? []);
            const revealPlain = isFound || maskMode === 'visible';

            const renderWordDisplay = () => {
              if (revealPlain) {
                return (
                  <span
                    className={`text-sm font-semibold tracking-wide truncate ${
                      isFound ? 'line-through text-slate-400' : 'text-slate-100'
                    }`}
                  >
                    {item.word}
                  </span>
                );
              }

              if (maskMode === 'mezclada') {
                const chars = Array.from(hint ? hint.partialScrambled : item.scrambled);
                return (
                  <span
                    aria-label={`Palabra mezclada de ${item.normalized.length} letras`}
                    className="inline-flex items-center gap-[0.12em] font-mono text-sm font-semibold text-slate-100 select-none"
                  >
                    {chars.map((ch, idx) => {
                      const isLocked = lockedSet.has(idx);
                      return (
                        <span
                          key={idx}
                          className={
                            isLocked
                              ? 'text-amber-400 underline decoration-amber-400/70 underline-offset-4'
                              : 'text-slate-200'
                          }
                        >
                          {ch}
                        </span>
                      );
                    })}
                  </span>
                );
              }

              if (maskMode === 'borrosa') {
                const chars = Array.from(item.word.replace(/\s+/g, ''));
                return (
                  <span
                    aria-label={`Palabra borrosa de ${item.normalized.length} letras`}
                    className="inline-flex items-center gap-[0.1em] font-mono text-sm font-semibold select-none pointer-events-none"
                  >
                    {chars.map((ch, idx) => {
                      const isLocked = lockedSet.has(idx);
                      return (
                        <span
                          key={idx}
                          className={
                            isLocked
                              ? 'text-amber-400 underline decoration-amber-400/70 underline-offset-4'
                              : 'text-slate-200 blur-[5px] opacity-75'
                          }
                        >
                          {ch}
                        </span>
                      );
                    })}
                  </span>
                );
              }

              // maskMode === 'oculta'
              const chars = Array.from(item.word.replace(/\s+/g, ''));
              return (
                <span
                  aria-label={`Palabra oculta de ${item.normalized.length} letras`}
                  className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold select-none"
                >
                  {chars.map((ch, idx) => {
                    const isLocked = lockedSet.has(idx);
                    return (
                      <span
                        key={idx}
                        className={
                          isLocked
                            ? 'text-amber-400 underline decoration-amber-400/70 underline-offset-4'
                            : 'text-slate-500'
                        }
                      >
                        {isLocked ? ch : '•'}
                      </span>
                    );
                  })}
                </span>
              );
            };

            return (
              <li key={item.id} className="py-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs transition-colors ${
                        isFound
                          ? 'border-emerald-500 bg-emerald-500/20 text-emerald-400'
                          : hint
                            ? 'border-amber-400/70 text-transparent'
                            : 'border-slate-600 text-transparent'
                      }`}
                    >
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                    {renderWordDisplay()}
                  </div>
                  <span
                    className={`font-mono text-[11px] tabular-nums shrink-0 ${
                      isFound
                        ? 'text-emerald-400/80'
                        : hint
                          ? 'text-amber-400/90'
                          : 'text-slate-500'
                    }`}
                  >
                    {isFound
                      ? 'Certificada'
                      : hint
                        ? '2 ordenadas'
                        : `${item.normalized.length} letras`}
                  </span>
                </div>

                {isFound && item.note && (
                  <p className="mt-1 pl-7 text-xs text-emerald-300/85 leading-snug">
                    {item.note}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {/* Controls & Phase Progression CTA */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRequestHint}
            disabled={isCompleted || isPhase1Done || !canRequestHint}
            title={
              canRequestHint
                ? 'Ordena 2 posiciones de la siguiente palabra'
                : 'Todas las palabras pendientes ya tienen 2 posiciones ordenadas'
            }
            className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-45 disabled:cursor-not-allowed border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Lightbulb className="h-4 w-4 text-amber-400 shrink-0" />
            <span>Pista (2 letras)</span>
          </button>

          <button
            type="button"
            onClick={onResetBoard}
            title="Generar un tablero nuevo con las mismas palabras"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3.5 py-2.5 text-sm font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-4 w-4 text-slate-400" />
            <span>Mezclar</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Silenciar sonidos' : 'Activar sonidos'}
            title={soundEnabled ? 'Sonido activado' : 'Sonido silenciado'}
            className="inline-flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 h-[42px] w-[42px] text-slate-300 transition-colors cursor-pointer shrink-0"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-emerald-400" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" />
            )}
          </button>
        </div>

        {/* Phase 2 Transition / Vault CTA */}
        {isCompleted ? (
          <button
            type="button"
            onClick={onOpenGiftReveal}
            className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0f172a] font-bold px-5 py-3 text-sm transition-colors cursor-pointer shadow-lg shadow-amber-500/15"
          >
            <Gift className="h-4 w-4 shrink-0" />
            <span>Abrir certificado y regalo</span>
          </button>
        ) : isPhase1Done ? (
          <button
            type="button"
            onClick={onProceedToPhase2}
            className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0f172a] font-bold px-5 py-3 text-sm transition-colors cursor-pointer shadow-lg shadow-amber-500/20 animate-stage-in"
          >
            <span>Pasar a la Fase 2</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </button>
        ) : (
          <div className="flex items-center gap-3 rounded-xl bg-[#0f172a]/70 border border-slate-700/80 px-4 py-3 text-xs text-slate-400">
            <Lock className="h-4 w-4 text-amber-400/80 shrink-0" />
            <span className="leading-snug">
              Fase 2 bloqueada. Certifica las {totalWords - foundCount} competencias restantes para recibir el código desordenado.
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
