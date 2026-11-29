import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Scale,
  Trash2,
} from 'lucide-react';
import { getTodayIso } from '../../../data/seedData';
import { useStore } from '../../../data/store';
import {
  DeviceAccessMode,
  Employee,
  SectorId,
  WasteCause,
  WasteLossKind,
} from '../../../types/domain';
import { SharedDevicePinGate } from '../SharedDevicePinGate';

interface AppMermasProps {
  accessMode: DeviceAccessMode;
  sharedEmployee: Employee | null;
  onIdentifiedSharedEmployee: (emp: Employee) => void;
}

const PROCESSES = [
  'Limpieza y recorte',
  'Cocción y reducción',
  'Deshuesado',
  'Porcionado',
  'Pelado y preparación',
  'Descongelado',
];

const WASTE_CAUSES: WasteCause[] = [
  'Vencimiento',
  'Deterioro / mal estado',
  'Error de almacenamiento',
  'Error de preparación',
  'Pedido incorrecto',
  'Plato devuelto',
  'Daño físico',
  'Otro',
];

export const AppMermas: React.FC<AppMermasProps> = ({
  accessMode,
  sharedEmployee,
  onIdentifiedSharedEmployee,
}) => {
  const { state, activeUser, recordWasteOrYieldLoss } = useStore();
  const [mode, setMode] = useState<'selector' | WasteLossKind>('selector');

  const actingUser =
    accessMode === 'dispositivo_compartido' ? sharedEmployee : activeUser;

  const [productId, setProductId] = useState('prod-carne');
  const selectedProd = state.products.find((p) => p.id === productId) || state.products[0];
  const [sectorId, setSectorId] = useState<SectorId>('cocina');
  const [responsibleEmployeeId, setResponsibleEmployeeId] = useState<string>(
    actingUser?.id || 'emp-lucia'
  );

  // Merma fields
  const [initialQty, setInitialQty] = useState('2');
  const [usableQty, setUsableQty] = useState('1.7');
  const [processName, setProcessName] = useState(PROCESSES[0]);

  // Desperdicio fields
  const [wasteQty, setWasteQty] = useState('1');
  const [wasteCause, setWasteCause] = useState<WasteCause>('Deterioro / mal estado');
  const [occurrenceDate, setOccurrenceDate] = useState(getTodayIso());
  const [observation, setObservation] = useState('');
  const [evidenceNote, setEvidenceNote] = useState('');

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const yieldCalc = useMemo(() => {
    const init = Number(initialQty);
    const usable = Number(usableQty);
    if (!init || init <= 0 || Number.isNaN(usable) || usable < 0 || usable > init) {
      return null;
    }
    const loss = Number((init - usable).toFixed(3));
    const lossPct = Number(((loss / init) * 100).toFixed(1));
    const yieldPct = Number(((usable / init) * 100).toFixed(1));
    return { loss, lossPct, yieldPct };
  }, [initialQty, usableQty]);

  if (accessMode === 'dispositivo_compartido' && !sharedEmployee) {
    return (
      <SharedDevicePinGate
        title="Mermas y desperdicios"
        subtitle="Identificate con tu PIN antes de registrar una merma o desperdicio."
        onIdentified={onIdentifiedSharedEmployee}
      />
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'selector') return;
    setError('');
    setSuccessMsg('');

    const res = recordWasteOrYieldLoss({
      kind: mode,
      productId,
      sectorId,
      unit: selectedProd.unit,
      initialQty: mode === 'merma' ? Number(initialQty) : undefined,
      usableQty: mode === 'merma' ? Number(usableQty) : undefined,
      lossQty: mode === 'desperdicio' ? Number(wasteQty) : undefined,
      processName: mode === 'merma' ? processName : undefined,
      wasteCause: mode === 'desperdicio' ? wasteCause : undefined,
      occurrenceDate,
      observation: observation || (mode === 'merma' ? `Proceso: ${processName}` : wasteCause),
      evidenceNote: evidenceNote || undefined,
      responsibleEmployeeId,
      registeringEmployee: actingUser || undefined,
    });

    if (!res.ok) {
      setError(res.error);
      return;
    }

    setSuccessMsg(
      `${res.record.code} registrado (${
        res.record.kind === 'merma'
          ? `rendimiento ${res.record.yieldPercentage}%`
          : res.record.wasteCause
      }). Descuento único aplicado en Inventarios y reflejado en Gestión y Analítica.`
    );
    setObservation('');
    setEvidenceNote('');
    setMode('selector');
  };

  if (mode === 'selector') {
    return (
      <div className="px-4 py-5 space-y-5">
        {successMsg && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-start gap-2 text-xs text-emerald-800">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="space-y-1">
          <h2 className="text-base font-bold text-slate-900">¿Qué querés registrar?</h2>
          <p className="text-xs text-slate-500">
            Seleccioná el tipo de evento para descontar stock una sola vez con trazabilidad completa.
          </p>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => {
              setMode('merma');
              setError('');
              setSuccessMsg('');
            }}
            className="w-full text-left bg-white border border-slate-200 hover:border-orange-600 rounded-2xl p-4 flex items-start gap-3.5 transition-colors"
          >
            <div className="w-11 h-11 rounded-xl bg-orange-50 text-orange-700 inline-flex items-center justify-center shrink-0">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">Registrar merma</div>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Pérdida de rendimiento en limpieza, deshuesado, cocción o porcionado. Calcula % útil automáticamente.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('desperdicio');
              setError('');
              setSuccessMsg('');
            }}
            className="w-full text-left bg-white border border-slate-200 hover:border-red-600 rounded-2xl p-4 flex items-start gap-3.5 transition-colors"
          >
            <div className="w-11 h-11 rounded-xl bg-red-50 text-red-700 inline-flex items-center justify-center shrink-0">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">Registrar desperdicio</div>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Insumos vencidos, deteriorados, error de preparación, plato devuelto o daño físico.
              </p>
            </div>
          </button>
        </div>

        {/* Recent records */}
        <div className="space-y-2 pt-2">
          <h3 className="text-xs font-bold text-slate-700">Últimos registros</h3>
          {state.wasteLossRecords.slice(0, 5).map((rec) => {
            const prod = state.products.find((p) => p.id === rec.productId);
            return (
              <div
                key={rec.id}
                className="bg-white border border-slate-200 rounded-xl p-3 text-xs space-y-0.5"
              >
                <div className="flex justify-between gap-2">
                  <span className="font-bold text-slate-900 truncate">{prod?.name}</span>
                  <span className="font-mono font-bold text-red-700 shrink-0 tabular-nums">
                    -{rec.lossQty} {rec.unit}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">
                  {rec.code} · {rec.kind === 'merma' ? `Rendimiento ${rec.yieldPercentage}%` : rec.wasteCause}{' '}
                  · Registró {rec.registeredByName}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="px-4 py-4 space-y-3.5">
      <button
        type="button"
        onClick={() => {
          setMode('selector');
          setError('');
        }}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" />
        Cambiar tipo de registro
      </button>

      <h2 className="text-base font-bold text-slate-900">
        {mode === 'merma' ? 'Registrar merma de proceso' : 'Registrar desperdicio'}
      </h2>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-start gap-2 text-xs text-red-700"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3.5">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700">Producto</label>
          <select
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm"
          >
            {state.products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.unit}) — Stock {p.recordedStock}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700">Sector</label>
          <select
            value={sectorId}
            onChange={(e) => setSectorId(e.target.value as SectorId)}
            className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm"
          >
            {state.sectors
              .filter((s) => s.id !== 'administracion')
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
          </select>
        </div>

        {mode === 'merma' ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Cantidad inicial ({selectedProd.unit})
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  inputMode="decimal"
                  value={initialQty}
                  onChange={(e) => setInitialQty(e.target.value)}
                  className="w-full min-h-[46px] px-3 rounded-xl border border-slate-200 text-base font-mono font-bold tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Cantidad útil ({selectedProd.unit})
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  inputMode="decimal"
                  value={usableQty}
                  onChange={(e) => setUsableQty(e.target.value)}
                  className="w-full min-h-[46px] px-3 rounded-xl border border-slate-200 text-base font-mono font-bold tabular-nums"
                />
              </div>
            </div>

            {yieldCalc && (
              <div className="grid grid-cols-3 gap-2 bg-slate-50 border border-slate-200 rounded-xl p-3 text-center text-xs">
                <div>
                  <div className="text-[10px] text-slate-500">Merma</div>
                  <div className="font-mono font-bold text-red-700 tabular-nums">
                    {yieldCalc.loss} {selectedProd.unit}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">% Merma</div>
                  <div className="font-mono font-bold text-amber-700 tabular-nums">
                    {yieldCalc.lossPct}%
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Rendimiento</div>
                  <div className="font-mono font-bold text-emerald-700 tabular-nums">
                    {yieldCalc.yieldPct}%
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Proceso</label>
              <select
                value={processName}
                onChange={(e) => setProcessName(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm"
              >
                {PROCESSES.map((proc) => (
                  <option key={proc} value={proc}>
                    {proc}
                  </option>
                ))}
              </select>
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Cantidad ({selectedProd.unit})
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  inputMode="decimal"
                  value={wasteQty}
                  onChange={(e) => setWasteQty(e.target.value)}
                  className="w-full min-h-[46px] px-3 rounded-xl border border-slate-200 text-base font-mono font-bold tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Fecha del hecho</label>
                <input
                  type="date"
                  value={occurrenceDate}
                  onChange={(e) => setOccurrenceDate(e.target.value)}
                  className="w-full min-h-[46px] px-2.5 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Motivo</label>
              <select
                value={wasteCause}
                onChange={(e) => setWasteCause(e.target.value as WasteCause)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm"
              >
                {WASTE_CAUSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700">
            Responsable de la operación (puede diferir de quien registra)
          </label>
          <select
            value={responsibleEmployeeId}
            onChange={(e) => setResponsibleEmployeeId(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm"
          >
            {state.employees
              .filter((e) => e.employmentStatus !== 'inactivo')
              .map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.firstName} {emp.lastName} ({emp.position})
                </option>
              ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700">Causa / observación</label>
          <textarea
            rows={2}
            value={observation}
            onChange={(e) => setObservation(e.target.value)}
            placeholder="Detalle operativo del incidente o proceso..."
            className="w-full p-3 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        {mode === 'desperdicio' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setEvidenceNote(
                  `evidencia_desperdicio_${new Date()
                    .toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
                    .replace(':', '')}.jpg`
                )
              }
              className="min-h-[42px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
            >
              <Camera className="w-4 h-4" />
              {evidenceNote ? 'Evidencia adjunta' : 'Evidencia opcional'}
            </button>
            {evidenceNote && (
              <span className="text-xs font-mono text-emerald-700 truncate">{evidenceNote}</span>
            )}
          </div>
        )}
      </div>

      <button
        type="submit"
        className={`w-full min-h-[50px] rounded-xl text-white text-sm font-bold transition-colors ${
          mode === 'merma'
            ? 'bg-emerald-700 hover:bg-emerald-800'
            : 'bg-red-700 hover:bg-red-800'
        }`}
      >
        {mode === 'merma' ? 'Guardar merma' : 'Guardar desperdicio'}
      </button>
    </form>
  );
};
