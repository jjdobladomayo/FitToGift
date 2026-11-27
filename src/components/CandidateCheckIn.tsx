import React, { useState } from 'react';
import { ArrowRight, Award, User } from 'lucide-react';
import type { AuditConfig } from '../types/game';

interface CandidateCheckInProps {
  config: AuditConfig;
  initialName: string;
  wordsCount: number;
  gridSize: number;
  onStart: (name: string) => void;
}

export function CandidateCheckIn({
  config,
  initialName,
  wordsCount,
  gridSize,
  onStart,
}: CandidateCheckInProps) {
  const [name, setName] = useState(initialName);
  const [showError, setShowError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) {
      setShowError(true);
      return;
    }
    setShowError(false);
    onStart(cleaned);
  };

  return (
    <div className="max-w-xl mx-auto py-4 sm:py-8 px-1 sm:px-2 animate-stage-in">
      <div className="text-center mb-6 sm:mb-8">
        <div className="inline-flex items-center justify-center h-12 w-12 rounded-xl bg-amber-500/12 border border-amber-500/35 text-amber-400 mb-4">
          <Award className="h-6 w-6" />
        </div>

        <p className="text-xs font-medium text-amber-400 mb-1.5">
          Acreditación de candidato · Convocatoria 2026
        </p>

        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-50 tracking-tight text-balance">
          Identifícate antes de comenzar
        </h2>

        <p className="mt-2 text-sm text-slate-400 leading-relaxed max-w-md mx-auto">
          Escribe tu nombre tal y como quieres que aparezca en tu diploma oficial de{' '}
          <span className="text-slate-200 font-medium">{config.title}</span>.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="candidate-name-input"
            className="block text-xs font-semibold text-slate-300 mb-2"
          >
            Nombre para el certificado
          </label>
          <div className="relative">
            <User
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            />
            <input
              id="candidate-name-input"
              type="text"
              maxLength={40}
              autoComplete="name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (showError && e.target.value.trim()) {
                  setShowError(false);
                }
              }}
              placeholder="Ej. Carlos, Laura, El del campo..."
              aria-invalid={showError}
              className={`w-full rounded-xl bg-[#0f172a] border pl-10 pr-4 py-3.5 text-base sm:text-sm font-medium text-slate-50 placeholder:text-slate-500 focus:outline-none transition-colors ${
                showError
                  ? 'border-rose-500/80 focus:border-rose-400'
                  : 'border-slate-700 focus:border-amber-500'
              }`}
            />
          </div>
          {showError ? (
            <p className="mt-1.5 text-xs text-rose-400" role="alert">
              Introduce tu nombre o mote para poder emitir tu diploma personalizado.
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-slate-500">
              El cronómetro empezará en cuanto pulses el botón.
            </p>
          )}
        </div>

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0f172a] font-bold text-sm px-5 py-3.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>Comenzar certificación</span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </button>
      </form>

      {/* Clean unboxed exam structure summary */}
      <div className="mt-8 pt-6 border-t border-slate-700/70 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
        <div>
          <p className="text-xs font-semibold text-slate-200">
            01. Parte teórica ({wordsCount} competencias)
          </p>
          <p className="mt-1 text-xs text-slate-400 leading-relaxed">
            Encuentra las {wordsCount} palabras camufladas en la cuadrícula {gridSize}×{gridSize} y descubre cada nota del tribunal.
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold text-slate-200">
            02. Clave final y diploma
          </p>
          <p className="mt-1 text-xs text-slate-400 leading-relaxed">
            Ordena las letras de la credencial sin pistas para descargar tu certificado oficial y el vale regalo.
          </p>
        </div>
      </div>
    </div>
  );
}
