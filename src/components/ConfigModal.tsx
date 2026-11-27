import React, { useEffect, useState } from 'react';
import {
  BookmarkCheck,
  Check,
  Link2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { CONFIG_PRESETS } from '../data/presets';
import type {
  AuditConfig,
  Difficulty,
  WordEntry,
  WordMaskMode,
} from '../types/game';
import { encodeConfigToHash, normalizeSpanishWord } from '../utils/wordSearch';

interface ConfigModalProps {
  isOpen: boolean;
  config: AuditConfig;
  customStandardTemplate: AuditConfig | null;
  onClose: () => void;
  onApplyConfig: (nextConfig: AuditConfig) => void;
  onSaveAsStandard: (template: AuditConfig) => void;
}

export function ConfigModal({
  isOpen,
  config,
  customStandardTemplate,
  onClose,
  onApplyConfig,
  onSaveAsStandard,
}: ConfigModalProps) {
  const [draft, setDraft] = useState<AuditConfig>(config);
  const [newWordText, setNewWordText] = useState('');
  const [newWordNote, setNewWordNote] = useState('');
  const [editingWordId, setEditingWordId] = useState<string | null>(null);
  const [editWordText, setEditWordText] = useState('');
  const [editWordNote, setEditWordNote] = useState('');
  const [wordError, setWordError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [savedAsStandardMsg, setSavedAsStandardMsg] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDraft(config);
      setEditingWordId(null);
      setWordError('');
      setCopiedLink(false);
      setSavedAsStandardMsg(false);
    }
  }, [isOpen, config]);

  if (!isOpen) return null;

  const handleAddWord = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeSpanishWord(newWordText);
    if (cleaned.length < 3) {
      setWordError('Usa al menos 3 letras (sin números ni espacios).');
      return;
    }
    if (cleaned.length > 14) {
      setWordError('Máximo 14 letras por palabra para que encaje bien.');
      return;
    }
    if (draft.words.length >= 14) {
      setWordError('Límite de 14 palabras alcanzado.');
      return;
    }
    const alreadyExists = draft.words.some(
      (w) => normalizeSpanishWord(w.word) === cleaned
    );
    if (alreadyExists) {
      setWordError('Esa palabra ya está en la lista.');
      return;
    }

    const entry: WordEntry = {
      id: `custom-${Date.now()}`,
      word: newWordText.trim().toUpperCase(),
      note: newWordNote.trim() || 'Elemento verificado en la auditoría.',
    };

    setDraft((prev) => ({
      ...prev,
      words: [...prev.words, entry],
      gridSize: Math.max(prev.gridSize, Math.min(14, cleaned.length)),
    }));
    setNewWordText('');
    setNewWordNote('');
    setWordError('');
  };

  const handleStartEditWord = (entry: WordEntry) => {
    setEditingWordId(entry.id);
    setEditWordText(entry.word);
    setEditWordNote(entry.note);
    setWordError('');
  };

  const handleSaveEditWord = (id: string) => {
    const cleaned = normalizeSpanishWord(editWordText);
    if (cleaned.length < 3) {
      setWordError('La palabra debe tener al menos 3 letras.');
      return;
    }
    if (cleaned.length > 14) {
      setWordError('Máximo 14 letras por palabra.');
      return;
    }
    const duplicate = draft.words.some(
      (w) => w.id !== id && normalizeSpanishWord(w.word) === cleaned
    );
    if (duplicate) {
      setWordError('Ya existe otra palabra igual en la lista.');
      return;
    }

    setDraft((prev) => ({
      ...prev,
      gridSize: Math.max(prev.gridSize, Math.min(14, cleaned.length)),
      words: prev.words.map((w) =>
        w.id === id
          ? {
              ...w,
              word: editWordText.trim().toUpperCase(),
              note: editWordNote.trim(),
            }
          : w
      ),
    }));
    setEditingWordId(null);
    setWordError('');
  };

  const handleRemoveWord = (id: string) => {
    if (draft.words.length <= 3) {
      setWordError('Mantén al menos 3 palabras para jugar.');
      return;
    }
    setDraft((prev) => ({
      ...prev,
      words: prev.words.filter((w) => w.id !== id),
    }));
    if (editingWordId === id) {
      setEditingWordId(null);
    }
    setWordError('');
  };

  const handleCopyShareLink = async () => {
    const hash = encodeConfigToHash(draft);
    const shareUrl = `${window.location.origin}${window.location.pathname}${hash}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2600);
    } catch {
      window.history.replaceState(null, '', hash);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2600);
    }
  };

  const handleMarkAsStandard = () => {
    if (draft.words.length < 3) {
      setWordError('Necesitas al menos 3 palabras para guardarla como estándar.');
      return;
    }
    onSaveAsStandard(draft);
    setSavedAsStandardMsg(true);
    window.setTimeout(() => setSavedAsStandardMsg(false), 2800);
  };

  const handleSave = () => {
    if (draft.words.length < 3) {
      setWordError('Añade al menos 3 palabras antes de guardar.');
      return;
    }
    onApplyConfig(draft);
    onClose();
  };

  const effectivePresets = CONFIG_PRESETS.map((preset) => {
    if (preset.id === 'fit-to-gift' && customStandardTemplate) {
      return {
        ...preset,
        label: 'Estándar Fit-to-Gift (Tuya)',
        description: `${customStandardTemplate.words.length} palabras · ${customStandardTemplate.title}`,
        config: customStandardTemplate,
      };
    }
    return preset;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="config-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-[#1e293b] border border-slate-700 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-700/80">
          <div>
            <h2
              id="config-modal-title"
              className="font-display text-xl font-semibold text-slate-50"
            >
              Editar y personalizar plantilla
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Edita tus palabras, el mensaje de desbloqueo o fija tu plantilla como estándar de Fit-to-Gift.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar configuración"
            className="h-9 w-9 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto px-6 py-5 space-y-7">
          {/* Presets + Save Current as Standard FIT */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-slate-300">
                Plantillas disponibles
              </span>
              <button
                type="button"
                onClick={handleMarkAsStandard}
                className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 px-2.5 py-1 text-[11px] font-semibold text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                {savedAsStandardMsg ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-300">
                      Guardada como estándar FIT
                    </span>
                  </>
                ) : (
                  <>
                    <BookmarkCheck className="h-3.5 w-3.5" />
                    <span>Fijar la mía como estándar FIT</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {effectivePresets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setDraft(preset.config);
                    setEditingWordId(null);
                    setWordError('');
                  }}
                  className="text-left rounded-lg border border-slate-700 bg-[#0f172a]/70 hover:border-amber-500/60 px-3 py-2.5 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-semibold text-slate-100 truncate">
                    {preset.label}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 leading-snug line-clamp-2">
                    {preset.description}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Audit Header Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="cfg-recipient"
                className="block text-xs font-semibold text-slate-300 mb-1.5"
              >
                Destinatario del regalo
              </label>
              <input
                id="cfg-recipient"
                type="text"
                value={draft.recipient}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, recipient: e.target.value }))
                }
                maxLength={60}
                className="w-full rounded-lg bg-[#0f172a] border border-slate-700 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label
                htmlFor="cfg-sender"
                className="block text-xs font-semibold text-slate-300 mb-1.5"
              >
                De parte de
              </label>
              <input
                id="cfg-sender"
                type="text"
                value={draft.sender}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, sender: e.target.value }))
                }
                maxLength={60}
                className="w-full rounded-lg bg-[#0f172a] border border-slate-700 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="cfg-title"
                className="block text-xs font-semibold text-slate-300 mb-1.5"
              >
                Título de la certificación
              </label>
              <input
                id="cfg-title"
                type="text"
                value={draft.title}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, title: e.target.value }))
                }
                maxLength={80}
                className="w-full rounded-lg bg-[#0f172a] border border-slate-700 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="cfg-subtitle"
                className="block text-xs font-semibold text-slate-300 mb-1.5"
              >
                Subtítulo
              </label>
              <input
                id="cfg-subtitle"
                type="text"
                value={draft.subtitle}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, subtitle: e.target.value }))
                }
                maxLength={180}
                className="w-full rounded-lg bg-[#0f172a] border border-slate-700 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Grid Size & Difficulty */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-semibold text-slate-300 mb-1.5">
                Tamaño de cuadrícula
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#0f172a] border border-slate-700/80">
                {[10, 12, 14].map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, gridSize: size }))}
                    className={`py-1.5 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
                      draft.gridSize === size
                        ? 'bg-amber-500 text-[#0f172a]'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {size}×{size}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-300 mb-1.5">
                Dificultad
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#0f172a] border border-slate-700/80">
                {(
                  [
                    { id: 'facil', label: 'Fácil' },
                    { id: 'normal', label: 'Normal' },
                    { id: 'experto', label: 'Experto' },
                  ] as Array<{ id: Difficulty; label: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, difficulty: item.id }))
                    }
                    className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      draft.difficulty === item.id
                        ? 'bg-amber-500 text-[#0f172a]'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Checklist Mask Mode */}
          <div>
            <span className="block text-xs font-semibold text-slate-300 mb-1.5">
              Camuflaje en la lista de inspección
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-lg bg-[#0f172a] border border-slate-700/80">
              {(
                [
                  { id: 'mezclada', label: 'Mezclada' },
                  { id: 'borrosa', label: 'Borrosa' },
                  { id: 'oculta', label: 'Oculta' },
                  { id: 'visible', label: 'Visible' },
                ] as Array<{ id: WordMaskMode; label: string }>
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, wordMaskMode: item.id }))
                  }
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    (draft.wordMaskMode ?? 'mezclada') === item.id
                      ? 'bg-amber-500 text-[#0f172a]'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Word List Editor with inline Edit */}
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-xs font-semibold text-slate-300">
                Palabras a encontrar ({draft.words.length}/14)
              </span>
              <span className="text-[11px] text-slate-400">
                Pulsa el lápiz para editar cualquier palabra
              </span>
            </div>

            <form
              onSubmit={handleAddWord}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 mb-3"
            >
              <input
                type="text"
                placeholder="Nueva palabra (ej. CAVA)"
                value={newWordText}
                onChange={(e) => setNewWordText(e.target.value)}
                maxLength={14}
                className="sm:col-span-4 rounded-lg bg-[#0f172a] border border-slate-700 px-3 py-2 text-sm text-slate-100 uppercase placeholder:normal-case placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
              <input
                type="text"
                placeholder="Nota divertida al encontrarla (opcional)"
                value={newWordNote}
                onChange={(e) => setNewWordNote(e.target.value)}
                maxLength={100}
                className="sm:col-span-6 rounded-lg bg-[#0f172a] border border-slate-700 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-100 text-xs font-semibold px-3 py-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Añadir</span>
              </button>
            </form>

            {wordError && (
              <p className="text-xs text-amber-400 mb-2">{wordError}</p>
            )}

            <ul className="divide-y divide-slate-700/60 rounded-lg border border-slate-700/80 bg-[#0f172a]/60 max-h-52 overflow-y-auto">
              {draft.words.map((entry) => {
                const isEditing = editingWordId === entry.id;

                if (isEditing) {
                  return (
                    <li key={entry.id} className="p-2.5 bg-slate-900/90 space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                        <input
                          type="text"
                          value={editWordText}
                          onChange={(e) => setEditWordText(e.target.value)}
                          maxLength={14}
                          aria-label="Editar palabra"
                          className="sm:col-span-4 rounded-md bg-[#1e293b] border border-amber-500/60 px-2.5 py-1.5 font-mono text-xs text-slate-100 uppercase focus:outline-none"
                        />
                        <input
                          type="text"
                          value={editWordNote}
                          onChange={(e) => setEditWordNote(e.target.value)}
                          maxLength={100}
                          placeholder="Nota al encontrarla"
                          aria-label="Editar nota"
                          className="sm:col-span-6 rounded-md bg-[#1e293b] border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                        />
                        <div className="sm:col-span-2 flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleSaveEditWord(entry.id)}
                            aria-label="Guardar cambios de palabra"
                            className="h-8 w-8 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingWordId(null);
                              setWordError('');
                            }}
                            aria-label="Cancelar edición"
                            className="h-8 w-8 rounded-md bg-slate-700 hover:bg-slate-600 text-slate-200 flex items-center justify-center cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                }

                return (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-semibold text-slate-100">
                        {entry.word}
                      </span>
                      {entry.note && (
                        <span className="text-slate-400 ml-2 truncate">
                          — {entry.note}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStartEditWord(entry)}
                        aria-label={`Editar ${entry.word}`}
                        title="Editar palabra"
                        className="text-slate-400 hover:text-amber-400 p-1 transition-colors cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveWord(entry.id)}
                        aria-label={`Eliminar ${entry.word}`}
                        title="Eliminar palabra"
                        className="text-slate-500 hover:text-rose-400 p-1 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Phase 2, Custom Unlock Message & Secret Gift Settings */}
          <div className="pt-2 border-t border-slate-700/80 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-amber-400">
                Fase 2, mensaje al desbloquear y regalo secreto
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Al terminar la sopa, el destinatario ordenará el código de canje (sin pistas) para ver tu mensaje personalizado y el regalo.
              </p>
            </div>

            <div>
              <label
                htmlFor="cfg-unlock-msg"
                className="block text-xs font-semibold text-slate-300 mb-1"
              >
                Mensaje personalizado al desbloquear el juego
              </label>
              <textarea
                id="cfg-unlock-msg"
                rows={2}
                placeholder="Ej. ¡Felicidades! Has superado el reto. Gracias por compartir un año tan especial..."
                value={draft.unlockMessage ?? ''}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, unlockMessage: e.target.value }))
                }
                maxLength={320}
                className="w-full rounded-lg bg-[#0f172a] border border-slate-700 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500 resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="cfg-gift-title"
                  className="block text-xs font-semibold text-slate-300 mb-1"
                >
                  Título del premio o vale
                </label>
                <input
                  id="cfg-gift-title"
                  type="text"
                  value={draft.giftTitle}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, giftTitle: e.target.value }))
                  }
                  maxLength={100}
                  className="w-full rounded-lg bg-[#0f172a] border border-slate-700 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label
                  htmlFor="cfg-gift-code"
                  className="block text-xs font-semibold text-slate-300 mb-1"
                >
                  Código de canje (Fase 2)
                </label>
                <input
                  id="cfg-gift-code"
                  type="text"
                  value={draft.giftCode}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, giftCode: e.target.value }))
                  }
                  maxLength={30}
                  className="w-full rounded-lg bg-[#0f172a] border border-slate-700 px-3 py-2 font-mono text-sm text-amber-300 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="cfg-gift-msg"
                className="block text-xs font-semibold text-slate-300 mb-1"
              >
                Detalle del vale / instrucciones de canje
              </label>
              <textarea
                id="cfg-gift-msg"
                rows={3}
                value={draft.giftMessage}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, giftMessage: e.target.value }))
                }
                maxLength={320}
                className="w-full rounded-lg bg-[#0f172a] border border-slate-700 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500 resize-none"
              />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-700/80 bg-[#0f172a]/50">
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-600 bg-slate-800 hover:bg-slate-700 px-4 py-2 text-xs font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            {copiedLink ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" />
                <span className="text-emerald-300">Enlace copiado</span>
              </>
            ) : (
              <>
                <Link2 className="h-4 w-4 text-amber-400" />
                <span>Copiar enlace para regalar</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-300 hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0f172a] px-5 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              Guardar y aplicar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
