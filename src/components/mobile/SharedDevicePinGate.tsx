import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Delete, KeyRound, ShieldAlert } from 'lucide-react';
import { useStore } from '../../data/store';
import { Employee } from '../../types/domain';

interface SharedDevicePinGateProps {
  title?: string;
  subtitle?: string;
  onIdentified: (employee: Employee) => void;
}

export const SharedDevicePinGate: React.FC<SharedDevicePinGateProps> = ({
  title = 'Identificación de personal',
  subtitle = 'Ingresá tu PIN demo de 4 dígitos en este dispositivo compartido.',
  onIdentified,
}) => {
  const { state } = useStore();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [showDemoHelp, setShowDemoHelp] = useState(false);

  const handleDigit = (digit: string) => {
    setError('');
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    if (next.length === 4) {
      const match = state.employees.find(
        (e) => e.demoPin === next && e.employmentStatus !== 'inactivo'
      );
      if (match) {
        setPin('');
        onIdentified(match);
      } else {
        setError('PIN no reconocido. Revisá los dígitos e intentá nuevamente.');
        setTimeout(() => setPin(''), 400);
      }
    }
  };

  const handleBackspace = () => {
    setError('');
    setPin((prev) => prev.slice(0, -1));
  };

  const handleQuickSelect = (emp: Employee) => {
    setError('');
    setPin('');
    onIdentified(emp);
  };

  return (
    <div className="px-4 py-5 space-y-5">
      <div className="text-center space-y-1.5">
        <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 inline-flex items-center justify-center mx-auto">
          <KeyRound className="w-5 h-5" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        <p className="text-xs text-slate-600 leading-relaxed max-w-xs mx-auto">{subtitle}</p>
      </div>

      {/* PIN indicator dots */}
      <div className="flex items-center justify-center gap-3 py-1" aria-label="PIN ingresado">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className={`w-11 h-12 rounded-xl border flex items-center justify-center font-mono text-xl font-bold transition-colors ${
              pin.length > idx
                ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-300'
            }`}
          >
            {pin.length > idx ? '•' : ''}
          </div>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium text-center"
        >
          {error}
        </div>
      )}

      {/* Touch-friendly numeric keypad */}
      <div className="grid grid-cols-3 gap-2.5 max-w-[270px] mx-auto">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
          <button
            key={digit}
            type="button"
            onClick={() => handleDigit(digit)}
            className="min-h-[54px] rounded-xl bg-white border border-slate-200 text-xl font-bold text-slate-900 hover:bg-slate-50 active:bg-slate-100 active:scale-[0.98] transition-all tabular-nums"
          >
            {digit}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setPin('');
            setError('');
          }}
          className="min-h-[54px] rounded-xl bg-slate-100 text-xs font-semibold text-slate-600 hover:bg-slate-200 transition-colors"
        >
          Limpiar
        </button>
        <button
          type="button"
          onClick={() => handleDigit('0')}
          className="min-h-[54px] rounded-xl bg-white border border-slate-200 text-xl font-bold text-slate-900 hover:bg-slate-50 active:bg-slate-100 active:scale-[0.98] transition-all tabular-nums"
        >
          0
        </button>
        <button
          type="button"
          onClick={handleBackspace}
          aria-label="Borrar último dígito"
          className="min-h-[54px] rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 inline-flex items-center justify-center transition-colors"
        >
          <Delete className="w-5 h-5" />
        </button>
      </div>

      {/* Security boundary notice */}
      <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <p className="text-[11px] text-slate-600 leading-relaxed">
          Identificación demo con credenciales sintéticas. El PIN no equivale a prueba física de presencia ni a autenticación productiva; al finalizar cerrá tu sesión para evitar que otro compañero herede tu turno.
        </p>
      </div>

      {/* Collapsible Demo PIN helper for evaluators only */}
      <div className="border-t border-slate-200 pt-3">
        <button
          type="button"
          onClick={() => setShowDemoHelp((v) => !v)}
          className="w-full min-h-[40px] flex items-center justify-between text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <span>Guía de PINs demo para evaluación</span>
          {showDemoHelp ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showDemoHelp && (
          <div className="mt-2 space-y-1.5 max-h-48 overflow-y-auto custom-scroll pr-1">
            {state.employees
              .filter((e) => e.employmentStatus !== 'inactivo')
              .map((emp) => {
                const sec = state.sectors.find((s) => s.id === emp.sectorId);
                return (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => handleQuickSelect(emp)}
                    className="w-full text-left px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {emp.firstName} {emp.lastName}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {sec?.shortName} · {emp.position}
                      </div>
                    </div>
                    <span className="font-mono text-xs font-semibold text-emerald-700 shrink-0 tabular-nums">
                      PIN {emp.demoPin}
                    </span>
                  </button>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
};
