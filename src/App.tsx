import { useCallback, useEffect, useState } from 'react';
import { Check, Pencil } from 'lucide-react';
import { AuditPanel } from './components/AuditPanel';
import { CodeUnscrambleStage } from './components/CodeUnscrambleStage';
import { ConfigModal } from './components/ConfigModal';
import { GiftRevealModal } from './components/GiftRevealModal';
import { WordGrid } from './components/WordGrid';
import { DEFAULT_CONFIG } from './data/presets';
import type {
  AuditConfig,
  CellCoord,
  GameState,
  PuzzleBoard,
  WordHint,
  WordMaskMode,
} from './types/game';
import {
  playInvalidTap,
  playStepTick,
  playVictoryFanfare,
  playWordFoundChime,
} from './utils/sound';
import {
  applyTwoPositionHint,
  coordKey,
  decodeConfigFromHash,
  generatePuzzleBoard,
} from './utils/wordSearch';

const STORAGE_CONFIG_KEY = 'fit-to-gift-config-v1';
const STORAGE_STANDARD_TEMPLATE_KEY = 'fit-to-gift-standard-template-v1';

function migrateDefaultCopy(cfg: AuditConfig): AuditConfig {
  return {
    ...DEFAULT_CONFIG,
    ...cfg,
    wordMaskMode: cfg.wordMaskMode ?? 'mezclada',
    title:
      cfg.title === 'Auditoría Navideña 2026'
        ? DEFAULT_CONFIG.title
        : cfg.title,
    subtitle:
      cfg.subtitle ===
      'Completa la inspección navideña para desbloquear tu certificado y el regalo.'
        ? DEFAULT_CONFIG.subtitle
        : cfg.subtitle,
    unlockMessage:
      !cfg.unlockMessage ||
      cfg.unlockMessage ===
        '¡Lo conseguiste! Has superado las dos fases de la auditoría con nota y te has ganado oficialmente tu sorpresa.'
        ? DEFAULT_CONFIG.unlockMessage
        : cfg.unlockMessage,
    sender:
      cfg.sender === 'Comité Fit-to-Gift'
        ? DEFAULT_CONFIG.sender
        : cfg.sender,
  };
}

function loadSavedStandardTemplate(): AuditConfig | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_STANDARD_TEMPLATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuditConfig;
    if (
      parsed &&
      typeof parsed.title === 'string' &&
      Array.isArray(parsed.words) &&
      parsed.words.length >= 3
    ) {
      return migrateDefaultCopy(parsed);
    }
  } catch {
    // Ignore storage read issues
  }
  return null;
}

function loadInitialConfig(): AuditConfig {
  if (typeof window === 'undefined') return DEFAULT_CONFIG;

  const fromHash = decodeConfigFromHash(window.location.hash);
  if (fromHash) return migrateDefaultCopy(fromHash);

  try {
    const saved = window.localStorage.getItem(STORAGE_CONFIG_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as AuditConfig;
      if (parsed && typeof parsed.title === 'string' && Array.isArray(parsed.words) && parsed.words.length >= 3) {
        return migrateDefaultCopy(parsed);
      }
    }
  } catch {
    // Ignore storage read issues
  }

  const customStandard = loadSavedStandardTemplate();
  if (customStandard) return customStandard;

  return DEFAULT_CONFIG;
}

function detectEditorMode(): boolean {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash;

  // Shared gift links (#cfg=...) are always strictly player-only (main#tablero only)
  if (decodeConfigFromHash(hash)) return false;

  const params = new URLSearchParams(window.location.search);
  if (params.get('admin') === '1' || hash === '#admin') return true;
  if (params.get('play') === '1') return false;

  // Keep editor visible in local dev and AI Studio editor preview
  const host = window.location.hostname;
  if (
    import.meta.env.DEV ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.startsWith('ais-dev-')
  ) {
    return true;
  }

  // On public production deployments (e.g. www.mybloom.es/fittogift), visitors only see main#tablero
  return false;
}

export default function App() {
  const [isEditorMode, setIsEditorMode] = useState<boolean>(() =>
    detectEditorMode()
  );
  const isPlayerOnlyView = !isEditorMode;
  const [customStandardTemplate, setCustomStandardTemplate] =
    useState<AuditConfig | null>(() => loadSavedStandardTemplate());
  const [config, setConfig] = useState<AuditConfig>(() => loadInitialConfig());
  const [board, setBoard] = useState<PuzzleBoard>(() =>
    generatePuzzleBoard(loadInitialConfig())
  );
  const [foundWordIds, setFoundWordIds] = useState<Set<string>>(() => new Set());
  const [recentlyFoundCells, setRecentlyFoundCells] = useState<Set<string>>(
    () => new Set()
  );
  const [gameState, setGameState] = useState<GameState>('PHASE_1_SEARCH');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [wordHints, setWordHints] = useState<Record<string, WordHint>>({});
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [lastFoundBanner, setLastFoundBanner] = useState<{
    word: string;
    note: string;
  } | null>(null);

  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [isGiftModalOpen, setIsGiftModalOpen] = useState(false);

  // Elapsed timer runs cleanly while playing Phase 1 or Phase 2
  useEffect(() => {
    if (gameState === 'COMPLETED' || isConfigOpen) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [gameState, isConfigOpen]);

  // Listen to hash changes if someone pastes a shared Fit-to-Gift link or toggles #admin
  useEffect(() => {
    const onHashChange = () => {
      const next = decodeConfigFromHash(window.location.hash);
      setIsEditorMode(detectEditorMode());
      if (next) {
        setIsConfigOpen(false);
        setConfig(next);
        setBoard(generatePuzzleBoard(next));
        setFoundWordIds(new Set());
        setRecentlyFoundCells(new Set());
        setGameState('PHASE_1_SEARCH');
        setElapsedSeconds(0);
        setHintsUsed(0);
        setWordHints({});
        setLastFoundBanner(null);
        setIsGiftModalOpen(false);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const resetBoardWithConfig = useCallback((targetConfig: AuditConfig) => {
    setBoard(generatePuzzleBoard(targetConfig));
    setFoundWordIds(new Set());
    setRecentlyFoundCells(new Set());
    setGameState('PHASE_1_SEARCH');
    setElapsedSeconds(0);
    setHintsUsed(0);
    setWordHints({});
    setLastFoundBanner(null);
    setIsGiftModalOpen(false);
  }, []);

  const handleApplyConfig = useCallback(
    (nextConfig: AuditConfig) => {
      setConfig(nextConfig);
      try {
        window.localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(nextConfig));
      } catch {
        // Ignore storage quota errors
      }
      if (window.location.hash.startsWith('#cfg=')) {
        window.history.replaceState(null, '', window.location.pathname);
      }
      resetBoardWithConfig(nextConfig);
    },
    [resetBoardWithConfig]
  );

  const handleAttemptWord = useCallback(
    (cells: CellCoord[]): 'found' | 'already' | 'invalid' => {
      if (cells.length < 2) return 'invalid';

      const selectedText = cells
        .map(({ row, col }) => board.grid[row]?.[col] ?? '')
        .join('');
      const reversedText = selectedText.split('').reverse().join('');

      const match = board.placedWords.find(
        (pw) =>
          pw.normalized === selectedText || pw.normalized === reversedText
      );

      if (!match) {
        playInvalidTap(soundEnabled);
        return 'invalid';
      }

      if (foundWordIds.has(match.id)) {
        return 'already';
      }

      const nextFound = new Set(foundWordIds);
      nextFound.add(match.id);
      setFoundWordIds(nextFound);

      // Animate newly discovered cells briefly
      const highlightSet = new Set(match.cells.map(coordKey));
      setRecentlyFoundCells(highlightSet);
      window.setTimeout(() => {
        setRecentlyFoundCells(new Set());
      }, 280);

      setLastFoundBanner({
        word: match.word,
        note: match.note || 'Palabra verificada en el tablero.',
      });

      const completedPhase1 = nextFound.size === board.placedWords.length;
      if (completedPhase1) {
        const hasPlayableCode =
          (config.giftCode || '').replace(/[^a-zA-ZñÑ0-9]/g, '').length >= 2;
        if (hasPlayableCode) {
          playWordFoundChime(soundEnabled);
          window.setTimeout(() => {
            setGameState('PHASE_2_CODE');
          }, 360);
        } else {
          setGameState('COMPLETED');
          playVictoryFanfare(soundEnabled);
          window.setTimeout(() => {
            setIsGiftModalOpen(true);
          }, 420);
        }
      } else {
        playWordFoundChime(soundEnabled);
      }

      return 'found';
    },
    [board, config.giftCode, foundWordIds, soundEnabled]
  );

  const handlePhase2Solved = useCallback(() => {
    setGameState('COMPLETED');
    playVictoryFanfare(soundEnabled);
    window.setTimeout(() => {
      setIsGiftModalOpen(true);
    }, 380);
  }, [soundEnabled]);

  const canRequestHint = board.placedWords.some(
    (pw) => !foundWordIds.has(pw.id) && !wordHints[pw.id]
  );

  const handleRequestHint = useCallback(() => {
    if (gameState === 'COMPLETED') return;

    const target = board.placedWords.find(
      (pw) => !foundWordIds.has(pw.id) && !wordHints[pw.id]
    );
    if (!target) return;

    const { lockedIndices, partialScrambled } = applyTwoPositionHint(
      target.word,
      target.scrambled
    );

    setWordHints((prev) => ({
      ...prev,
      [target.id]: {
        wordId: target.id,
        lockedIndices,
        partialScrambled,
      },
    }));
    setHintsUsed((prev) => prev + 1);
    playStepTick(soundEnabled);
  }, [board.placedWords, foundWordIds, gameState, soundEnabled, wordHints]);

  const handlePlayAgain = useCallback(() => {
    resetBoardWithConfig(config);
  }, [config, resetBoardWithConfig]);

  const handleChangeMaskMode = useCallback(
    (mode: WordMaskMode) => {
      setConfig((prev) => {
        const next = { ...prev, wordMaskMode: mode };
        if (!isPlayerOnlyView) {
          try {
            window.localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(next));
          } catch {
            // Ignore storage errors
          }
        }
        return next;
      });
    },
    [isPlayerOnlyView]
  );

  const handleSaveAsStandard = useCallback((template: AuditConfig) => {
    setCustomStandardTemplate(template);
    try {
      window.localStorage.setItem(
        STORAGE_STANDARD_TEMPLATE_KEY,
        JSON.stringify(template)
      );
      window.localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(template));
    } catch {
      // Ignore storage errors
    }
  }, []);

  return (
    <div
      className={`min-h-screen bg-[#0f172a] text-[#f8fafc] flex flex-col ${
        isPlayerOnlyView ? 'justify-center' : ''
      }`}
    >
      {/* Top Bar Contract: visible only in owner/editor mode */}
      {!isPlayerOnlyView && (
        <header className="border-b border-slate-800/90 bg-[#0f172a]/95 sticky top-0 z-30 backdrop-blur-xs">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Single text element wordmark */}
            <a
              href="#tablero"
              className="font-display text-xl font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0"
            >
              Fit-to-Gift
            </a>

            {/* Zone 2: Concise single-line navigation links */}
            <nav
              aria-label="Navegación principal"
              className="hidden sm:flex items-center gap-6 text-sm font-medium text-slate-400"
            >
              <a
                href="#tablero"
                className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                Tablero
              </a>
              <a
                href="#como-jugar"
                className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                Cómo jugar
              </a>
              <button
                type="button"
                onClick={() => setIsConfigOpen(true)}
                className="hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Plantillas
              </button>
            </nav>

            {/* Zone 3: Single primary action (honors .config-toggle customization) */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => setIsConfigOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0f172a] font-bold text-xs px-4 py-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Pencil className="h-3.5 w-3.5 shrink-0" />
                <span>Editar</span>
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main
        id="tablero"
        className={`max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 ${
          isPlayerOnlyView ? '' : 'flex-1'
        }`}
      >
        {/* Clean Editorial Header (zero pill clutter) */}
        <div className="mb-7 max-w-2xl">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-amber-400 mb-2">
            <span>Fit-to-Gift</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-slate-400">Convocatoria Navideña 2026</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-slate-400">
              Cuadrícula {board.size}×{board.size}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-50 tracking-tight text-balance">
            {config.title}
          </h1>

          <p className="mt-2 text-sm sm:text-base text-slate-400 leading-relaxed">
            {config.subtitle}
          </p>
        </div>

        {/* Single-Elevation Workspace Card */}
        <div className="rounded-2xl bg-[#1e293b] border border-slate-700/80 shadow-xl shadow-slate-950/40 p-4 sm:p-6 lg:p-8">
          {/* Two-Phase Strip & Live Feedback Line */}
          <div
            aria-live="polite"
            className="mb-6 pb-4 border-b border-slate-700/70 flex flex-wrap items-center justify-between gap-3 min-h-[36px]"
          >
            <div className="flex items-center gap-3 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  gameState === 'PHASE_1_SEARCH'
                    ? 'text-amber-400'
                    : 'text-emerald-400'
                }`}
              >
                {gameState !== 'PHASE_1_SEARCH' && (
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                )}
                <span>Fase 1 · Parte teórica</span>
              </span>

              <span aria-hidden="true" className="text-slate-600">
                /
              </span>

              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  gameState === 'PHASE_2_CODE'
                    ? 'text-amber-400'
                    : gameState === 'COMPLETED'
                      ? 'text-emerald-400'
                      : 'text-slate-500'
                }`}
              >
                {gameState === 'COMPLETED' && (
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                )}
                <span>Fase 2 · Clave de certificación</span>
              </span>
            </div>

            {gameState === 'PHASE_1_SEARCH' && (
              <p className="text-xs text-slate-300">
                {lastFoundBanner ? (
                  <>
                    <span className="font-semibold text-emerald-400">
                      {lastFoundBanner.word}:
                    </span>{' '}
                    <span>{lastFoundBanner.note}</span>
                  </>
                ) : (
                  <span className="text-slate-400">
                    Desliza o toca inicio y fin para marcar cada palabra.
                  </span>
                )}
              </p>
            )}
          </div>

          {gameState === 'PHASE_1_SEARCH' ? (
            /* Phase 1: Balanced 2-column split on desktop, clean vertical flow on mobile */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7">
                <WordGrid
                  board={board}
                  foundWordIds={foundWordIds}
                  recentlyFoundCells={recentlyFoundCells}
                  soundEnabled={soundEnabled}
                  onAttemptWord={handleAttemptWord}
                />
              </div>

              <div className="lg:col-span-5 lg:border-l lg:border-slate-700/70 lg:pl-8">
                <AuditPanel
                  config={config}
                  placedWords={board.placedWords}
                  foundWordIds={foundWordIds}
                  elapsedSeconds={elapsedSeconds}
                  hintsUsed={hintsUsed}
                  wordHints={wordHints}
                  canRequestHint={canRequestHint}
                  soundEnabled={soundEnabled}
                  isCompleted={false}
                  onChangeMaskMode={handleChangeMaskMode}
                  onRequestHint={handleRequestHint}
                  onToggleSound={() => setSoundEnabled((prev) => !prev)}
                  onResetBoard={() => resetBoardWithConfig(config)}
                  onOpenGiftReveal={() => setIsGiftModalOpen(true)}
                />
              </div>
            </div>
          ) : (
            /* Phase 2: Unscramble the Gift Redemption Code (no hints) */
            <CodeUnscrambleStage
              giftCode={config.giftCode}
              recipient={config.recipient}
              unlockMessage={config.unlockMessage}
              wordsFoundCount={board.placedWords.length}
              isCompleted={gameState === 'COMPLETED'}
              soundEnabled={soundEnabled}
              onSolved={handlePhase2Solved}
              onOpenCertificate={() => setIsGiftModalOpen(true)}
            />
          )}
        </div>

        {/* Concise How-to / Share Section — visible only in owner/editor mode */}
        {!isPlayerOnlyView && (
          <section
            id="como-jugar"
            aria-labelledby="how-to-title"
            className="mt-14 pt-10 border-t border-slate-800/90"
          >
            <h2
              id="how-to-title"
              className="font-display text-2xl font-semibold text-slate-100 mb-6"
            >
              Cómo funciona el juego en dos fases
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div>
                <h3 className="text-sm font-semibold text-slate-100 mb-1.5">
                  01. Fase 1: Sopa de letras
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Encuentra todas las palabras camufladas en el tablero. Si una se resiste, usa la pista para ordenar exactamente dos posiciones.
                </p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-100 mb-1.5">
                  02. Fase 2: Ordena el código de canje
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Al completar la sopa recibirás las letras del código de canje desordenadas y sin pistas. Ordénalas para desbloquear tu mensaje y regalo.
                </p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-100 mb-1.5">
                  03. Edita y fija tu plantilla FIT
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Pulsa Editar para ajustar tus palabras, añadir un mensaje al desbloquear, fijar tu plantilla como estándar o copiar el enlace.
                </p>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Quiet Footer — visible only in owner/editor mode */}
      {!isPlayerOnlyView && (
        <footer className="border-t border-slate-800/80 py-6 mt-8">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
            <span>Fit-to-Gift · Certificación Navideña 2026</span>
            <button
              type="button"
              onClick={() => setIsConfigOpen(true)}
              className="text-slate-400 hover:text-amber-400 transition-colors cursor-pointer"
            >
              Editar plantilla
            </button>
          </div>
        </footer>
      )}

      {/* Customization & Share Modal — visible only in owner/editor mode */}
      {!isPlayerOnlyView && (
        <ConfigModal
          isOpen={isConfigOpen}
          config={config}
          customStandardTemplate={customStandardTemplate}
          onClose={() => setIsConfigOpen(false)}
          onApplyConfig={handleApplyConfig}
          onSaveAsStandard={handleSaveAsStandard}
        />
      )}

      {/* Embossed Gift Certificate Reveal Modal */}
      <GiftRevealModal
        isOpen={isGiftModalOpen}
        config={config}
        wordsCount={board.placedWords.length}
        elapsedSeconds={elapsedSeconds}
        hintsUsed={hintsUsed}
        onClose={() => setIsGiftModalOpen(false)}
        onPlayAgain={handlePlayAgain}
      />
    </div>
  );
}
