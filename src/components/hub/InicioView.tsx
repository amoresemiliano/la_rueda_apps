import React from 'react';
import {
  ArrowRight,
  BarChart3,
  Boxes,
  ClipboardCheck,
  Clock,
  ShoppingBag,
  Smartphone,
  Users,
} from 'lucide-react';
import { getTodayIso } from '../../data/seedData';
import { useStore } from '../../data/store';
import { DeepLinkTarget } from '../../types/domain';

interface InicioViewProps {
  onNavigate: (target: DeepLinkTarget) => void;
}

export const InicioView: React.FC<InicioViewProps> = ({ onNavigate }) => {
  const { state } = useStore();
  const today = getTodayIso();

  const activeStaff = state.employees.filter((e) => e.employmentStatus !== 'inactivo').length;
  const totalTargetHeadcount = state.sectors.reduce((acc, s) => acc + s.targetHeadcount, 0);
  const verifiedToday = state.attendanceRecords.filter(
    (r) => r.date === today && (r.status === 'verificado_presente' || r.status === 'corregido')
  ).length;
  const declaredPending = state.attendanceRecords.filter(
    (r) => r.date === today && r.status === 'declarado_presente'
  ).length;
  const pendingVerifyReqs = state.purchaseRequests.filter(
    (r) => r.status === 'pendiente_verificacion'
  ).length;
  const pendingApprovalReqs = state.purchaseRequests.filter(
    (r) => r.status === 'pendiente_aprobacion'
  ).length;
  const pendingInventoryAdj = state.inventoryCounts.filter(
    (c) => c.reconciliationStatus === 'pendiente_ajuste'
  ).length;
  const checklistCompletedToday = state.checklistExecutions.filter(
    (e) => e.date === today && e.completionStatus === 'enviado'
  ).length;
  const wasteTotalArs = state.wasteLossRecords.reduce((acc, r) => acc + r.estimatedCostArs, 0);
  const todaySales = state.salesSnapshots[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Tablero operativo — La Rueda 1975
          </h1>
          <p className="text-sm text-slate-600">
            Capacidad simultánea 250 cubiertos · Dotación objetivo {totalTargetHeadcount} personas · Datos unificados en tiempo real.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate({ hubModule: 'apps_operativas' })}
            className="min-h-[42px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Smartphone className="w-4 h-4" />
            Abrir Apps Operativas
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ hubModule: 'analitica' })}
            className="min-h-[42px] px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-blue-700 text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <BarChart3 className="w-4 h-4" />
            Ver Analítica
          </button>
        </div>
      </div>

      {/* 4-column KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <div className="text-xs text-slate-500">Asistencia verificada hoy</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {verifiedToday}
            <span className="text-sm font-normal text-slate-400">
              {' '}
              / {state.shiftAssignments.filter((s) => s.active).length} turnos
            </span>
          </div>
          <div className="text-xs text-amber-700">
            {declaredPending > 0 ? `${declaredPending} entrada declarada por confirmar` : 'Sin pendientes'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <div className="text-xs text-slate-500">Circuito de compras</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {pendingVerifyReqs + pendingApprovalReqs}
            <span className="text-sm font-normal text-slate-400"> activas</span>
          </div>
          <div className="text-xs text-slate-600">
            {pendingVerifyReqs} en René · {pendingApprovalReqs} en Pablo
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <div className="text-xs text-slate-500">Inventarios y mermas</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {pendingInventoryAdj}
            <span className="text-sm font-normal text-slate-400"> desvíos</span>
          </div>
          <div className="text-xs text-slate-600 font-mono tabular-nums">
            Mermas/desp.: $ {wasteTotalArs.toLocaleString('es-AR')}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <div className="text-xs text-slate-500">Demanda salón (hoy / mañana)</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {todaySales?.coversServed ?? 0}
            <span className="text-sm font-normal text-slate-400">
              {' '}
              / {todaySales?.reservationsTomorrow ?? 0} res.
            </span>
          </div>
          <div className="text-xs text-emerald-700 font-mono tabular-nums">
            $ {(todaySales?.revenueArs ?? 0).toLocaleString('es-AR')} hoy
          </div>
        </div>
      </div>

      {/* Main 2-column content: Operational Pending Actions + Shared Traceability Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900">Acciones operativas inmediatas</h2>
            <span className="text-xs text-slate-500">Acceso directo a Apps Operativas</span>
          </div>

          <div className="divide-y divide-slate-100">
            <button
              type="button"
              onClick={() => onNavigate({ app: 'compras', mobileTab: 'verificacion' })}
              className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 px-2 rounded-lg transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <ShoppingBag className="w-4 h-4 text-amber-700 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900">
                    Verificar stock físico de solicitudes de compra (René)
                  </div>
                  <div className="text-xs text-slate-500">
                    {pendingVerifyReqs} solicitud pendiente de conteo físico en cámara/depósito
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate({ app: 'compras', mobileTab: 'aprobacion' })}
              className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 px-2 rounded-lg transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Boxes className="w-4 h-4 text-blue-700 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900">
                    Aprobación gerencial de cantidades finales (Pablo)
                  </div>
                  <div className="text-xs text-slate-500">
                    {pendingApprovalReqs} solicitud verificada lista para decisión final
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate({ app: 'fichaje', mobileTab: 'supervision' })}
              className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 px-2 rounded-lg transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Clock className="w-4 h-4 text-slate-700 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900">
                    Supervisión de asistencia y fichajes del día
                  </div>
                  <div className="text-xs text-slate-500">
                    {activeStaff} legajos registrados en demo · {declaredPending} entrada por confirmar
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate({ app: 'checklists' })}
              className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 px-2 rounded-lg transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <ClipboardCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900">
                    Checklists diarios por sector y turno
                  </div>
                  <div className="text-xs text-slate-500">
                    {checklistCompletedToday} completados hoy · {state.checklistTemplates.length} procedimientos activos
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate({ hubModule: 'personal', hubSubTab: 'legajos' })}
              className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 px-2 rounded-lg transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Users className="w-4 h-4 text-slate-700 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900">
                    Directorio de legajos y asistencia (Personal)
                  </div>
                  <div className="text-xs text-slate-500">
                    Conectado directamente con Alta de personal, Dotación y Fichaje
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900">Trazabilidad reciente</h2>
            <span className="text-xs text-slate-500">Fuente única de verdad</span>
          </div>

          <div className="space-y-3 max-h-[380px] overflow-y-auto custom-scroll pr-1">
            {state.traceabilityLog.slice(0, 10).map((ev) => (
              <div key={ev.id} className="border-b border-slate-100 pb-2.5 last:border-b-0 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{ev.module}</span>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {new Date(ev.timestamp).toLocaleTimeString('es-AR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="text-slate-600 mt-0.5 leading-snug">{ev.summary}</p>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {ev.actorName} · Ref. <span className="font-mono">{ev.recordRef}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
