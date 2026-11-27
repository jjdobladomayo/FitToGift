import React, { useState } from 'react';
import { Award, Check, Copy, Download, Pencil, RotateCcw, Share2, X } from 'lucide-react';
import type { AuditConfig } from '../types/game';
import { downloadCertificatePng } from '../utils/certificateCanvas';
import { formatDuration } from '../utils/wordSearch';

interface GiftRevealModalProps {
  isOpen: boolean;
  config: AuditConfig;
  candidateName: string;
  wordsCount: number;
  elapsedSeconds: number;
  hintsUsed: number;
  onChangeCandidateName: (name: string) => void;
  onClose: () => void;
  onPlayAgain: () => void;
}

const SEAL_IMAGE_PATH = './src/assets/images/fit_to_gift_seal_1795771996681.jpg';

const SPARKLE_SPECS = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  leftPct: ((i * 19 + 7) % 92) + 4,
  delayMs: (i % 7) * 85,
  durSec: 1.25 + (i % 5) * 0.18,
  driftPx: ((i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 9)),
  spinDeg: (i % 2 === 0 ? 1 : -1) * (160 + (i % 4) * 55),
  isGold: i % 3 !== 0,
}));

export function GiftRevealModal({
  isOpen,
  config,
  candidateName,
  wordsCount,
  elapsedSeconds,
  hintsUsed,
  onChangeCandidateName,
  onClose,
  onPlayAgain,
}: GiftRevealModalProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadedImage, setDownloadedImage] = useState(false);

  if (!isOpen) return null;

  const displayName = candidateName.trim() || config.recipient;
  const certificateTitle = config.title?.trim() || 'Certificación Navideña 2026';

  const handleDownloadImage = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      await downloadCertificatePng({
        config,
        candidateName: displayName,
        wordsCount,
        elapsedSeconds,
        hintsUsed,
        sealImageUrl: SEAL_IMAGE_PATH,
      });
      setDownloadedImage(true);
      window.setTimeout(() => setDownloadedImage(false), 2600);
    } finally {
      setIsDownloading(false);
    }
  };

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
    const summary = `Fit-to-Gift · ${config.title}\nCertificación APTO para ${displayName}: ${wordsCount}/${wordsCount} competencias en ${formatDuration(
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gift-reveal-title"
    >
      <div className="relative w-full max-w-lg my-auto rounded-2xl bg-[#1e293b] border border-amber-500/45 shadow-2xl overflow-hidden animate-stage-in">
        {/* Subtle Gold & Emerald Celebratory Sparkle Burst (respects prefers-reduced-motion) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-52 overflow-hidden z-20"
        >
          {SPARKLE_SPECS.map((s) => (
            <span
              key={s.id}
              style={
                {
                  left: `${s.leftPct}%`,
                  animationDelay: `${s.delayMs}ms`,
                  '--dur': `${s.durSec}s`,
                  '--drift-x': `${s.driftPx}px`,
                  '--spin': `${s.spinDeg}deg`,
                } as React.CSSProperties
              }
              className={`absolute top-0 h-2 w-1.5 rounded-[1px] animate-sparkle-fall ${
                s.isGold ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
            />
          ))}
        </div>

        {/* Inner Double-Hairline Executive Diploma Frame */}
        <div className="pointer-events-none absolute inset-2 rounded-[12px] border border-amber-400/20 z-10" />

        {/* Visual Hero Header with generated embossed seal + scrim */}
        <div className="relative h-40 sm:h-44 w-full bg-[#0f172a] overflow-hidden">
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
            className="absolute top-3.5 right-3.5 z-30 h-9 w-9 rounded-full bg-slate-950/65 hover:bg-slate-900 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="absolute bottom-3 left-6 right-6 z-10">
            <p className="text-xs font-medium text-amber-300">
              Certificado Oficial · Fit-to-Gift · Apto con honores
            </p>
            <h2
              id="gift-reveal-title"
              className="font-display text-2xl font-bold text-slate-50 leading-tight"
            >
              {certificateTitle}
            </h2>
          </div>
        </div>

        {/* Certificate Body */}
        <div className="relative z-10 px-6 py-5 space-y-4">
          {/* Nominative Candidate Name (editable for WhatsApp group screenshots) & Stats */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-slate-700/70">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs text-slate-400 shrink-0">A favor de</span>
              {editingName ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setEditingName(false);
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    autoFocus
                    maxLength={40}
                    value={candidateName}
                    onChange={(e) => onChangeCandidateName(e.target.value)}
                    onBlur={() => setEditingName(false)}
                    placeholder="Tu nombre"
                    aria-label="Nombre del candidato para el diploma"
                    className="w-36 sm:w-44 rounded-md bg-[#0f172a] border border-amber-500/70 px-2 py-1 text-xs font-semibold text-slate-100 focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Confirmar nombre"
                    className="h-6 w-6 rounded bg-emerald-600 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingName(true)}
                  title="Pulsa para poner tu nombre en el diploma"
                  className="group inline-flex items-center gap-1.5 text-sm font-semibold text-slate-50 hover:text-amber-300 transition-colors cursor-pointer truncate"
                >
                  <span className="truncate">{displayName}</span>
                  <Pencil className="h-3 w-3 text-slate-400 group-hover:text-amber-400 shrink-0" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-slate-300">
              <span>{wordsCount}/{wordsCount}</span>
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

          {/* Unlocked Gift Voucher with Official Tilted APTO Stamp */}
          <div className="relative rounded-xl bg-[#0f172a] border border-amber-500/35 p-4 space-y-3 overflow-hidden">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-emerald-400 font-semibold">
                  Regalo desbloqueado
                </p>
                <h3 className="font-display text-lg font-semibold text-amber-300 mt-0.5 leading-snug">
                  {config.giftTitle}
                </h3>
              </div>

              {/* Official Consulting Certification Ink Stamp */}
              <div
                aria-label="Calificación Apto"
                className="shrink-0 -rotate-6 select-none rounded-sm border-2 border-emerald-400/75 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-[0.22em] text-emerald-300"
              >
                APTO
              </div>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed">
              {config.giftMessage}
            </p>

            {config.giftCode && (
              <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-slate-800">
                <div>
                  <span className="block text-[11px] text-slate-400">
                    Credencial validada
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
                      <span>Copiar clave</span>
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
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={handleDownloadImage}
              disabled={isDownloading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-[#0f172a] px-5 py-2.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              {downloadedImage ? (
                <>
                  <Check className="h-4 w-4 stroke-[2.5]" />
                  <span>Imagen descargada</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span>
                    {isDownloading
                      ? 'Generando certificado...'
                      : 'Descargar certificado en imagen'}
                  </span>
                </>
              )}
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={handleShareResult}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedSummary ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Resumen copiado</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5 text-amber-400" />
                    <span>Copiar texto</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onPlayAgain}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
                <span>Jugar otra vez</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
