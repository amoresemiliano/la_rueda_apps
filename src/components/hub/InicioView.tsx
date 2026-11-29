import React from 'react';
import {
  ArrowRight,
  Boxes,
  CalendarClock,
  ClipboardCheck,
  Clock,
  Scale,
  ShoppingBag,
  Smartphone,
  UserPlus,
} from 'lucide-react';
import { getTodayIso } from '../../data/seedData';
import { useStore } from '../../data/store';
import { DeepLinkTarget, MobileAppId } from '../../types/domain';

interface InicioViewProps {
  onNavigate: (target: DeepLinkTarget) => void;
}

function getTraceTarget(moduleName: string): DeepLinkTarget {
  const m = moduleName.toLowerCase();
  if (m.includes('alta')) return { hubModule: 'personal', hubSubTab: 'legajos' };
  if (m.includes('dotación') || m.includes('dotacion')) {
    return { hubModule: 'organizacion', hubSubTab: 'dotacion' };
  }
  if (m.includes('fichaje') || m.includes('asistencia')) {
    return { hubModule: 'personal', hubSubTab: 'asistencia' };
  }
  if (m.includes('checklist') || m.includes('procedimiento')) {
    return { hubModule: 'organizacion', hubSubTab: 'checklists' };
  }
  if (m.includes('compra')) return { hubModule: 'gestion', hubSubTab: 'compras' };
  if (m.includes('inventario') || m.includes('stock')) {
    return { hubModule: 'gestion', hubSubTab: 'inventarios' };
  }
  if (m.includes('merma') || m.includes('desperdicio')) {
    return { hubModule: 'gestion', hubSubTab: 'mermas' };
  }
  return { hubModule: 'gestion' };
}

export const InicioView: React.FC<InicioViewProps> = ({ onNavigate }) => {
  const { state } = useStore();
  const today = getTodayIso();

  // 1. Personal
  const activeStaff = state.employees.filter((e) => e.employmentStatus !== 'inactivo').length;
  const probationStaff = state.employees.filter(
    (e) => e.employmentStatus === 'periodo_prueba'
  ).length;
  const totalTargetHeadcount = state.sectors.reduce((acc, s) => acc + s.targetHeadcount, 0);

  // 2. Dotación
  const activeShifts = state.shiftAssignments.filter((s) => s.active);
  const coveredSectorIds = new Set(activeShifts.map((s) => s.sectorId));
  const uncoveredSectors = state.sectors.filter((s) => !coveredSectorIds.has(s.id)).length;

  // 3. Registro de turno (Fichaje)
  const todayAttendance = state.attendanceRecords.filter((r) => r.date === today);
  const entriesToday = todayAttendance.filter((r) => Boolean(r.declaredEntryAt)).length;
  const exitsToday = todayAttendance.filter((r) => Boolean(r.declaredExitAt)).length;
  const declaredPending = todayAttendance.filter(
    (r) => r.status === 'declarado_presente'
  ).length;

  // 4. Procedimientos (Checklists)
  const checklistsToday = state.checklistExecutions.filter((e) => e.date === today);
  const checklistCompletedToday = checklistsToday.filter(
    (e) => e.completionStatus === 'enviado'
  ).length;
  const checklistsPendingVerify = state.checklistExecutions.filter(
    (e) => e.completionStatus === 'enviado' && e.verificationStatus === 'pendiente'
  ).length;
  const checklistsWithIssues = state.checklistExecutions.filter(
    (e) =>
      e.verificationStatus === 'rechazado' || e.verificationStatus === 'con_observaciones'
  ).length;

  // 5. Compras
  const pendingVerifyReqs = state.purchaseRequests.filter(
    (r) => r.status === 'pendiente_verificacion'
  ).length;
  const pendingApprovalReqs = state.purchaseRequests.filter(
    (r) => r.status === 'pendiente_aprobacion'
  ).length;
  const approvedOrdersCount = state.purchaseOrders.length;

  // 6. Stock e inventarios
  const totalCounts = state.inventoryCounts.length;
  const pendingInventoryAdj = state.inventoryCounts.filter(
    (c) => c.reconciliationStatus === 'pendiente_ajuste'
  ).length;
  const belowMinStock = state.products.filter(
    (p) => p.recordedStock < p.minStock
  ).length;

  // 7. Mermas y desperdicios + Demanda
  const wasteCount = state.wasteLossRecords.length;
  const wasteTotalArs = state.wasteLossRecords.reduce((acc, r) => acc + r.estimatedCostArs, 0);
  const todaySales = state.salesSnapshots[0];

  const operationalScreens: {
    id: MobileAppId;
    title: string;
    status: string;
    icon: React.ComponentType<{ className?: string }>;
    iconTone: string;
    target: DeepLinkTarget;
  }[] = [
    {
      id: 'alta_personal',
      title: 'Alta de personal',
      status: `${activeStaff} legajos activos · ${probationStaff} en período de prueba`,
      icon: UserPlus,
      iconTone: 'text-teal-700',
      target: { app: 'alta_personal' },
    },
    {
      id: 'dotacion',
      title: 'Planificación de dotación',
      status: `${activeShifts.length} turnos vigentes · ${coveredSectorIds.size}/${state.sectors.length} sectores cubiertos`,
      icon: CalendarClock,
      iconTone: 'text-indigo-700',
      target: { app: 'dotacion' },
    },
    {
      id: 'fichaje',
      title: 'Registro de turno',
      status: `${entriesToday} ingresos y ${exitsToday} salidas hoy · ${declaredPending} por verificar`,
      icon: Clock,
      iconTone: 'text-emerald-700',
      target: { app: 'fichaje', mobileTab: declaredPending > 0 ? 'supervision' : 'fichar' },
    },
    {
      id: 'checklists',
      title: 'Procedimientos',
      status: `${checklistCompletedToday} enviados hoy · ${checklistsPendingVerify} por verificar${
        checklistsWithIssues > 0 ? ` · ${checklistsWithIssues} con desvíos` : ''
      }`,
      icon: ClipboardCheck,
      iconTone: 'text-slate-700',
      target: { app: 'checklists' },
    },
    {
      id: 'compras',
      title: 'Solicitudes de compra',
      status: `${pendingVerifyReqs} en verificación (René) · ${pendingApprovalReqs} en aprobación (Pablo) · ${approvedOrdersCount} órdenes`,
      icon: ShoppingBag,
      iconTone: 'text-amber-700',
      target: {
        app: 'compras',
        mobileTab:
          pendingVerifyReqs > 0
            ? 'verificacion'
            : pendingApprovalReqs > 0
            ? 'aprobacion'
            : 'solicitud',
      },
    },
    {
      id: 'inventarios',
      title: 'Stock e inventarios',
      status: `${totalCounts} conteos físicos · ${pendingInventoryAdj} desvíos · ${belowMinStock} bajo mínimo`,
      icon: Boxes,
      iconTone: 'text-blue-700',
      target: { app: 'inventarios' },
    },
    {
      id: 'mermas',
      title: 'Mermas y desperdicios',
      status: `${wasteCount} registros · impacto estimado $ ${wasteTotalArs.toLocaleString('es-AR')}`,
      icon: Scale,
      iconTone: 'text-orange-700',
      target: { app: 'mermas' },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Tablero operativo — La Rueda 1975
          </h1>
          <p className="text-sm text-slate-600">
            Capacidad simultánea 250 cubiertos · Dotación objetivo {totalTargetHeadcount} personas · Registros operativos centralizados.
          </p>
        </div>
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onNavigate({ hubModule: 'app_gestion' })}
            className="min-h-[42px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Smartphone className="w-4 h-4" />
            Abrir App
          </button>
        </div>
      </div>

      {/* 4-column Executive KPI strip covering all 7 operational functions + salon demand */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate({ hubModule: 'personal', hubSubTab: 'legajos' })}
          className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 space-y-1 transition-colors"
        >
          <div className="text-xs text-slate-500">Personal y dotación</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {activeStaff}
            <span className="text-sm font-normal text-slate-400">
              {' '}
              legajos · {activeShifts.length} turnos
            </span>
          </div>
          <div className="text-xs text-slate-600">
            {uncoveredSectors > 0
              ? `${uncoveredSectors} sector sin turno asignado`
              : 'Todos los sectores con cobertura'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ hubModule: 'personal', hubSubTab: 'asistencia' })}
          className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 space-y-1 transition-colors"
        >
          <div className="text-xs text-slate-500">Turnos y procedimientos hoy</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {entriesToday}
            <span className="text-sm font-normal text-slate-400">
              {' '}
              ingresos · {checklistCompletedToday} checklists
            </span>
          </div>
          <div className="text-xs text-amber-700">
            {declaredPending > 0 || checklistsPendingVerify > 0
              ? `${declaredPending} asistencia y ${checklistsPendingVerify} checklist por verificar`
              : 'Sin verificaciones pendientes'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ hubModule: 'gestion', hubSubTab: 'compras' })}
          className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 space-y-1 transition-colors"
        >
          <div className="text-xs text-slate-500">Compras y stock</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {pendingVerifyReqs + pendingApprovalReqs}
            <span className="text-sm font-normal text-slate-400">
              {' '}
              solicitudes · {belowMinStock} bajo mín.
            </span>
          </div>
          <div className="text-xs text-slate-600">
            {pendingVerifyReqs} René · {pendingApprovalReqs} Pablo · {pendingInventoryAdj} desvíos stock
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ hubModule: 'gestion', hubSubTab: 'mermas' })}
          className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 space-y-1 transition-colors"
        >
          <div className="text-xs text-slate-500">Mermas y demanda salón</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            $ {wasteTotalArs.toLocaleString('es-AR')}
          </div>
          <div className="text-xs text-emerald-700 font-mono tabular-nums">
            {wasteCount} pérdidas · {todaySales?.coversServed ?? 0} cub. hoy / {todaySales?.reservationsTomorrow ?? 0} res.
          </div>
        </button>
      </div>

      {/* Main 2-column content: 7 Operational Screens + Shared Traceability Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900">Acciones operativas inmediatas</h2>
            <span className="text-xs text-slate-500">Acceso directo a Pantallas</span>
          </div>

          <div className="divide-y divide-slate-100">
            {operationalScreens.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.target)}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 px-2 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${item.iconTone}`} />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900">{item.title}</div>
                      <div className="text-xs text-slate-500 truncate">{item.status}</div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900">Trazabilidad reciente</h2>
            <span className="text-xs text-slate-500">Fuente única de verdad</span>
          </div>

          <div className="space-y-1 max-h-[430px] overflow-y-auto custom-scroll pr-1">
            {state.traceabilityLog.slice(0, 12).map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => onNavigate(getTraceTarget(ev.module))}
                className="w-full text-left border-b border-slate-100 pb-2.5 pt-1.5 px-2 -mx-2 rounded-lg hover:bg-slate-50 last:border-b-0 text-xs transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{ev.module}</span>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                    {new Date(ev.timestamp).toLocaleDateString('es-AR', {
                      day: '2-digit',
                      month: '2-digit',
                    })}{' '}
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
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
