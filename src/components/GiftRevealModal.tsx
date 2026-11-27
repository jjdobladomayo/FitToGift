import { useState } from 'react';
import { Award, Check, Copy, RotateCcw, Share2, X } from 'lucide-react';
import sealImage from '../assets/images/fit_to_gift_seal_1795771996681.jpg';
import type { AuditConfig } from '../types/game';
import { formatDuration } from '../utils/wordSearch';

interface GiftRevealModalProps {
  isOpen: boolean;
  config: AuditConfig;
  wordsCount: number;
  elapsedSeconds: number;
  hintsUsed: number;
  onClose: () => void;
  onPlayAgain: () => void;
}

const SEAL_IMAGE_PATH = sealImage;

export function GiftRevealModal({
  isOpen,
  config,
  wordsCount,
  elapsedSeconds,
  hintsUsed,
  onClose,
  onPlayAgain,
}: GiftRevealModalProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  if (!isOpen) return null;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(config.giftCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      setCopiedCode(false);
    }
  };

  const handleShareResult = async () => {
    const summary = `Fit-to-Gift · ${config.title}\nAuditoría aprobada para ${config.recipient}: ${wordsCount}/${wordsCount} palabras en ${formatDuration(
      elapsedSeconds
    )} (${hintsUsed} pistas).\nPremio desbloqueado: ${config.giftTitle} (${config.giftCode})`;

    try {
      await navigator.clipboard.writeText(summary);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2400);
    } catch {
      setCopiedSummary(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gift-reveal-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#1e293b] border border-amber-500/40 shadow-2xl overflow-hidden">
        {/* Visual Hero Header with generated embossed seal + scrim */}
        <div className="relative h-44 w-full bg-[#0f172a] overflow-hidden">
          {!imgFailed ? (
            <img
              src={SEAL_IMAGE_PATH}
              alt="Sello dorado en lacre de certificación navideña Fit-to-Gift 2026"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover object-center"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-amber-950/40">
              <Award className="h-12 w-12 text-amber-400" />
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-[#1e293b] via-[#1e293b]/45 to-transparent" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar certificado"
            className="absolute top-3 right-3 h-9 w-9 rounded-full bg-slate-950/60 hover:bg-slate-900 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="absolute bottom-3 left-6 right-6">
            <p className="text-xs font-medium text-amber-300">
              Auditoría aprobada · Edición 2026
            </p>
            <h2
              id="gift-reveal-title"
              className="font-display text-2xl font-bold text-slate-50 leading-tight"
            >
              Certificado Fit-to-Gift
            </h2>
          </div>
        </div>

        {/* Certificate Body */}
        <div className="px-6 py-5 space-y-5">
          {/* Stats strip — unboxed typographic separators */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 pb-4 border-b border-slate-700/70">
            <span>
              A favor de <strong className="text-slate-100">{config.recipient}</strong>
            </span>
            <div className="flex items-center gap-2 font-mono tabular-nums text-slate-300">
              <span>{wordsCount}/{wordsCount} palabras</span>
              <span aria-hidden="true">·</span>
              <span>{formatDuration(elapsedSeconds)}</span>
              <span aria-hidden="true">·</span>
              <span>{hintsUsed} pistas</span>
            </div>
          </div>

          {config.unlockMessage?.trim() && (
            <p className="text-sm text-slate-100 leading-relaxed">
              {config.unlockMessage}
            </p>
          )}

          {/* Unlocked Gift Voucher */}
          <div className="rounded-xl bg-[#0f172a] border border-amber-500/35 p-4 space-y-3">
            <div>
              <p className="text-xs text-emerald-400 font-semibold">
                Regalo desbloqueado
              </p>
              <h3 className="font-display text-lg font-semibold text-amber-300 mt-0.5">
                {config.giftTitle}
              </h3>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed">
              {config.giftMessage}
            </p>

            {config.giftCode && (
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800">
                <div>
                  <span className="block text-[11px] text-slate-400">
                    Código de canje
                  </span>
                  <span className="font-mono text-sm font-semibold tracking-wider text-slate-100">
                    {config.giftCode}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copiedCode ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span className="text-emerald-300">Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-amber-400" />
                      <span>Copiar código</span>
                    </>
                  )}
                </button>
              </div>
            )}

            <p className="text-xs text-slate-400 text-right">
              Emitido por {config.sender}
            </p>
          </div>

          {/* Footer actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleShareResult}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedSummary ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  <span className="text-emerald-300">Resumen copiado</span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4 text-amber-400" />
                  <span>Copiar resumen</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onPlayAgain}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0f172a] px-5 py-2.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Jugar otra vez</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
