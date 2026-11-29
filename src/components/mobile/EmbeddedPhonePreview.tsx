import React, { useState } from 'react';
import { AlertCircle, KeyRound, Lock } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';

export interface AppVisualIdentity {
  areaLabel: string;
  title: string;
  description: string;
  openingTitle: string;
  icon: React.ComponentType<{ className?: string }>;
  // Cohesive La Rueda family palette tokens per app
  accentBg: string;
  accentText: string;
  accentSurface: string;
  accentBorder: string;
  buttonBg: string;
  focusRing: string;
  topAccentBar: string;
  // Subtle visual identity cue (no operational metrics)
  renderOpeningCue: () => React.ReactNode;
}

interface EmbeddedPhonePreviewProps {
  id: string;
  identity: AppVisualIdentity;
  isUnlocked: boolean;
  isHighlighted?: boolean;
  onUnlock: (pinEntered: string) => { ok: boolean; error?: string };
  onLock: () => void;
  children: React.ReactNode;
}

export const EmbeddedPhonePreview: React.FC<EmbeddedPhonePreviewProps> = ({
  id,
  identity,
  isUnlocked,
  isHighlighted = false,
  onUnlock,
  onLock,
  children,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const Icon = identity.icon;

  const handleSubmitPin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const normalized = pin.trim();
    if (normalized.length < 4) {
      setError('Ingresá los 4 dígitos del PIN.');
      return;
    }
    const res = onUnlock(normalized);
    if (!res.ok) {
      setError(res.error || 'PIN no válido.');
      return;
    }
    setPin('');
  };

  const handleQuickDemoUnlock = () => {
    setError('');
    const res = onUnlock('0000');
    if (!res.ok) {
      setError(res.error || 'No se pudo iniciar la vista demo.');
    } else {
      setPin('');
    }
  };

  return (
    <article
      id={`phone-app-${id}`}
      className={`flex flex-col items-center gap-3.5 scroll-mt-20 transition-opacity ${
        isHighlighted ? 'ring-2 ring-emerald-600/30 rounded-3xl p-2 -m-2' : ''
      }`}
    >
      {/* Single clear title, area label, and one short description */}
      <div className="w-full max-w-[360px] space-y-1 px-1">
        <div className={`text-xs font-semibold ${identity.accentText}`}>
          {identity.areaLabel}
        </div>
        <h2 className="text-lg font-bold tracking-tight text-slate-900 leading-snug">
          {identity.title}
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed">{identity.description}</p>
      </div>

      {/* Hero Mobile Phone Mockup */}
      <div className="w-full max-w-[360px] rounded-[34px] border-[6px] border-[#16191D] bg-[#16191D] shadow-sm overflow-hidden">
        {/* Clean bezel notch strip (no repeated brand text) */}
        <div className="bg-[#16191D] py-1.5 flex items-center justify-center select-none">
          <div className="w-16 h-1.5 rounded-full bg-slate-700/80" />
        </div>

        {/* Inner mobile screen */}
        <div className="h-[560px] bg-[#F8F9FA] rounded-[27px] overflow-hidden flex flex-col text-slate-900">
          {/* Thin top identity accent line */}
          <div className={`h-1 w-full shrink-0 ${identity.topAccentBar}`} />

          {/* Compact App Header */}
          <header className="bg-white border-b border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className={`w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 ${identity.accentSurface} ${identity.accentText}`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="text-xs font-bold text-slate-900 truncate">
                {identity.title}
              </div>
            </div>

            {isUnlocked && (
              <button
                type="button"
                onClick={() => {
                  setPin('');
                  setError('');
                  onLock();
                }}
                className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
              >
                <Lock className="w-3 h-3" />
                Bloquear
              </button>
            )}
          </header>

          {/* Screen Body: Clean PIN Opening Screen OR First Operational Step */}
          {!isUnlocked ? (
            <div className="flex-1 overflow-y-auto custom-scroll px-4 py-5 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                {/* Brand & Distinct App Identity (no operational metrics) */}
                <div
                  className={`rounded-2xl border p-4 space-y-3 ${identity.accentSurface} ${identity.accentBorder}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <BrandLogo compact />
                    <div
                      className={`w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 ${identity.accentBg} text-white`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 leading-snug">
                    {identity.openingTitle}
                  </h3>

                  <div className="pt-0.5">{identity.renderOpeningCue()}</div>
                </div>

                {/* Simplified PIN Form — "PIN demo: 0000" shown once */}
                <form onSubmit={handleSubmitPin} className="space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label
                        htmlFor={`pin-input-${id}`}
                        className="font-semibold text-slate-700 inline-flex items-center gap-1.5"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                        Ingresá tu PIN
                      </label>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        PIN demo: 0000
                      </span>
                    </div>

                    <input
                      id={`pin-input-${id}`}
                      type="password"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={4}
                      value={pin}
                      onChange={(e) => {
                        setError('');
                        setPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                      }}
                      placeholder="••••"
                      className={`w-full min-h-[50px] px-4 rounded-xl border border-slate-300 bg-white text-center font-mono text-2xl tracking-[0.55em] text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-2 ${identity.focusRing}`}
                    />
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 flex items-center gap-2 text-xs text-red-700"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className={`w-full min-h-[48px] px-4 rounded-xl text-white text-sm font-semibold transition-colors ${identity.buttonBg}`}
                  >
                    Ingresar
                  </button>

                  <button
                    type="button"
                    onClick={handleQuickDemoUnlock}
                    className="w-full min-h-[38px] px-3 rounded-xl text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 transition-colors"
                  >
                    Acceso rápido de demostración
                  </button>
                </form>
              </div>

              <div className="text-center text-[11px] text-slate-400">
                Acceso simulado de demostración
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scroll pb-4">
              {children}
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
