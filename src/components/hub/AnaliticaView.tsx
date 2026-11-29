import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  CalendarClock,
  ClipboardCheck,
  Clock,
  Scale,
  ShoppingBag,
  TrendingUp,
  UserPlus,
} from 'lucide-react';
import { getTodayIso } from '../../data/seedData';
import { useStore } from '../../data/store';
import { DeepLinkTarget } from '../../types/domain';

interface AnaliticaViewProps {
  onNavigate?: (target: DeepLinkTarget) => void;
}

type PeriodFilter = 'hoy' | '7d' | 'todo';

interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

const ProgressRing: React.FC<{
  pct: number;
  colorClass: string;
  size?: number;
}> = ({ pct, colorClass, size = 48 }) => {
  const clamped = Math.max(0, Math.min(100, pct));
  const stroke = 5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0 -rotate-90">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke}
        className="text-slate-100"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        className={colorClass}
      />
    </svg>
  );
};

const DonutChart: React.FC<{
  segments: DonutSegment[];
  centerValue: string;
  centerLabel: string;
  emptyText: string;
}> = ({ segments, centerValue, centerLabel, emptyText }) => {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  if (total === 0) {
    return (
      <div className="py-6 text-center text-xs text-slate-500 bg-slate-50/70 rounded-xl border border-slate-100">
        {emptyText}
      </div>
    );
  }

  const size = 126;
  const stroke = 16;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  let accumulated = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#F1F5F9"
            strokeWidth={stroke}
          />
          {segments
            .filter((s) => s.value > 0)
            .map((seg) => {
              const frac = seg.value / total;
              const dashLength = Math.max(2, frac * circumference);
              const dashOffset = -accumulated * circumference;
              accumulated += frac;
              return (
                <circle
                  key={seg.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={stroke}
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={dashOffset}
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-lg font-bold font-mono tabular-nums text-slate-900 leading-none">
            {centerValue}
          </span>
          <span className="text-[10px] text-slate-500 mt-1">{centerLabel}</span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <div key={seg.label} className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="text-slate-700 truncate">{seg.label}</span>
              </div>
              <span className="font-mono tabular-nums text-slate-900 font-semibold shrink-0">
                {seg.value} <span className="text-slate-400 font-normal">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const MiniTrendChart: React.FC<{
  points: { label: string; value: number }[];
  strokeColor: string;
  fillColor: string;
  emptyText: string;
}> = ({ points, strokeColor, fillColor, emptyText }) => {
  if (points.length === 0) {
    return (
      <div className="py-5 text-center text-xs text-slate-500 bg-slate-50/70 rounded-xl border border-slate-100">
        {emptyText}
      </div>
    );
  }

  const width = 320;
  const height = 96;
  const padX = 24;
  const padY = 16;
  const maxVal = Math.max(1, ...points.map((p) => p.value));

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y = height - padY - (pt.value / maxVal) * (height - padY * 2);
    return { ...pt, x, y };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x} ${height - padY} L ${coords[0].x} ${height - padY} Z`
      : '';

  return (
    <div className="space-y-1.5">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-[96px] overflow-visible"
        role="img"
        aria-label="Evolución de ejecuciones por fecha"
      >
        {/* Subtle horizontal baseline & mid guide */}
        <line
          x1={padX}
          y1={height - padY}
          x2={width - padX}
          y2={height - padY}
          stroke="#E2E8F0"
          strokeWidth="1"
        />
        <line
          x1={padX}
          y1={padY}
          x2={width - padX}
          y2={padY}
          stroke="#F1F5F9"
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        {areaPath && <path d={areaPath} fill={fillColor} />}
        {coords.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {coords.map((c) => (
          <g key={c.label}>
            <circle cx={c.x} cy={c.y} r="4" fill="#FFFFFF" stroke={strokeColor} strokeWidth="2.5" />
            <text
              x={c.x}
              y={c.y - 8}
              textAnchor="middle"
              className="fill-slate-800 text-[10px] font-mono font-bold"
            >
              {c.value}
            </text>
          </g>
        ))}
      </svg>
      <div className="flex items-center justify-between px-2 text-[10px] font-mono text-slate-500">
        {coords.map((c) => (
          <span key={c.label}>{c.label}</span>
        ))}
      </div>
    </div>
  );
};

function isWithinPeriod(dateOrIso: string | undefined, period: PeriodFilter, todayIso: string): boolean {
  if (period === 'todo' || !dateOrIso) return true;
  const datePart = dateOrIso.slice(0, 10);
  if (period === 'hoy') return datePart === todayIso;

  const target = new Date(`${datePart}T12:00:00`);
  const todayDate = new Date(`${todayIso}T12:00:00`);
  const diffDays = (todayDate.getTime() - target.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays >= -1 && diffDays <= 7;
}

function shortDateLabel(isoDate: string): string {
  const parts = isoDate.slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
}

export const AnaliticaView: React.FC<AnaliticaViewProps> = ({ onNavigate }) => {
  const { state } = useStore();
  const [period, setPeriod] = useState<PeriodFilter>('todo');
  const todayIso = getTodayIso();
  const todayWeekday = new Date().getDay();

  // Period-filtered datasets (strictly derived from shared store state)
  const attendanceInPeriod = useMemo(
    () => state.attendanceRecords.filter((r) => isWithinPeriod(r.date, period, todayIso)),
    [state.attendanceRecords, period, todayIso]
  );

  const checklistsInPeriod = useMemo(
    () => state.checklistExecutions.filter((e) => isWithinPeriod(e.date, period, todayIso)),
    [state.checklistExecutions, period, todayIso]
  );

  const requestsInPeriod = useMemo(
    () => state.purchaseRequests.filter((r) => isWithinPeriod(r.submittedAt, period, todayIso)),
    [state.purchaseRequests, period, todayIso]
  );

  const ordersInPeriod = useMemo(
    () => state.purchaseOrders.filter((o) => isWithinPeriod(o.createdAt, period, todayIso)),
    [state.purchaseOrders, period, todayIso]
  );

  const countsInPeriod = useMemo(
    () => state.inventoryCounts.filter((c) => isWithinPeriod(c.countedAt, period, todayIso)),
    [state.inventoryCounts, period, todayIso]
  );

  const movementsInPeriod = useMemo(
    () => state.stockMovements.filter((m) => isWithinPeriod(m.timestamp, period, todayIso)),
    [state.stockMovements, period, todayIso]
  );

  const wasteInPeriod = useMemo(
    () => state.wasteLossRecords.filter((w) => isWithinPeriod(w.occurrenceDate, period, todayIso)),
    [state.wasteLossRecords, period, todayIso]
  );

  // 1. Alta de personal & padrón
  const activeEmployees = useMemo(
    () => state.employees.filter((e) => e.employmentStatus !== 'inactivo'),
    [state.employees]
  );
  const probationStaff = activeEmployees.filter((e) => e.employmentStatus === 'periodo_prueba').length;
  const newHiresInPeriod = activeEmployees.filter((e) =>
    isWithinPeriod(e.createdAt, period, todayIso)
  ).length;
  const staffBySector = useMemo(() => {
    return state.sectors
      .map((sec) => ({
        id: sec.id,
        name: sec.shortName,
        active: activeEmployees.filter((e) => e.sectorId === sec.id).length,
        target: sec.targetHeadcount,
      }))
      .sort((a, b) => b.active - a.active);
  }, [state.sectors, activeEmployees]);
  const maxStaffInSector = Math.max(1, ...staffBySector.map((s) => s.active));

  // 2. Planificación de dotación
  const activeShifts = useMemo(
    () => state.shiftAssignments.filter((s) => s.active),
    [state.shiftAssignments]
  );
  const shiftsScheduledToday = useMemo(
    () => activeShifts.filter((s) => s.weekdays.includes(todayWeekday)),
    [activeShifts, todayWeekday]
  );
  const staffingBySector = useMemo(() => {
    return state.sectors.map((sec) => {
      const scheduled = activeShifts.filter((s) => s.sectorId === sec.id).length;
      const scheduledToday = shiftsScheduledToday.filter((s) => s.sectorId === sec.id).length;
      const verifiedToday = state.attendanceRecords.filter(
        (r) => r.date === todayIso && r.sectorId === sec.id && r.status === 'verificado_presente'
      ).length;
      const declaredToday = state.attendanceRecords.filter(
        (r) => r.date === todayIso && r.sectorId === sec.id && Boolean(r.declaredEntryAt)
      ).length;
      return {
        id: sec.id,
        name: sec.shortName,
        scheduled,
        scheduledToday,
        verifiedToday,
        declaredToday,
      };
    });
  }, [state.sectors, activeShifts, shiftsScheduledToday, state.attendanceRecords, todayIso]);
  const uncoveredSectors = staffingBySector.filter((s) => s.scheduled === 0);
  const maxScheduledSector = Math.max(1, ...staffingBySector.map((s) => s.scheduled));

  // 3. Registro de turno (Asistencia)
  const attVerified = attendanceInPeriod.filter((r) => r.status === 'verificado_presente').length;
  const attPending = attendanceInPeriod.filter((r) => r.status === 'declarado_presente').length;
  const attDiscrepancy = attendanceInPeriod.filter(
    (r) => r.hasDiscrepancy || r.status === 'corregido'
  ).length;
  const attAbsent = attendanceInPeriod.filter((r) => r.status === 'ausente').length;
  const attEntries = attendanceInPeriod.filter((r) => Boolean(r.declaredEntryAt)).length;
  const attExits = attendanceInPeriod.filter((r) => Boolean(r.declaredExitAt)).length;
  const attVerifyPct = attendanceInPeriod.length
    ? Math.round((attVerified / attendanceInPeriod.length) * 100)
    : 0;

  // 4. Procedimientos (Checklists)
  const chkSubmitted = checklistsInPeriod.filter((e) => e.completionStatus === 'enviado').length;
  const chkDrafts = checklistsInPeriod.filter((e) => e.completionStatus === 'borrador').length;
  const chkVerified = checklistsInPeriod.filter((e) => e.verificationStatus === 'verificado').length;
  const chkPendingVerif = checklistsInPeriod.filter(
    (e) => e.completionStatus === 'enviado' && e.verificationStatus === 'pendiente'
  ).length;
  const chkObsOrRejected = checklistsInPeriod.filter(
    (e) => e.verificationStatus === 'con_observaciones' || e.verificationStatus === 'rechazado'
  ).length;
  const chkVerifyPct = chkSubmitted ? Math.round((chkVerified / chkSubmitted) * 100) : 0;

  const checklistTrendPoints = useMemo(() => {
    const map = new Map<string, number>();
    for (const ex of checklistsInPeriod) {
      map.set(ex.date, (map.get(ex.date) || 0) + 1);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ label: shortDateLabel(date), value: count }));
  }, [checklistsInPeriod]);

  const checklistsBySector = useMemo(() => {
    return state.sectors
      .map((sec) => {
        const list = checklistsInPeriod.filter((c) => c.sectorId === sec.id);
        const verified = list.filter((c) => c.verificationStatus === 'verificado').length;
        const obs = list.filter(
          (c) => c.verificationStatus === 'con_observaciones' || c.verificationStatus === 'rechazado'
        ).length;
        return { name: sec.shortName, total: list.length, verified, obs };
      })
      .filter((row) => row.total > 0);
  }, [state.sectors, checklistsInPeriod]);

  // 5. Solicitudes de compra
  const reqPendingVerif = requestsInPeriod.filter((r) => r.status === 'pendiente_verificacion').length;
  const reqPendingApproval = requestsInPeriod.filter((r) => r.status === 'pendiente_aprobacion').length;
  const reqApprovedOrOrdered = requestsInPeriod.filter(
    (r) => r.status === 'aprobada' || r.status === 'orden_generada'
  ).length;
  const reqRejected = requestsInPeriod.filter((r) => r.status === 'rechazada').length;

  const decidedItems = requestsInPeriod
    .flatMap((r) => r.items)
    .filter((i) => i.approvedQty !== undefined);
  const totalRequestedUnits = decidedItems.reduce((sum, i) => sum + i.requestedQty, 0);
  const totalApprovedUnits = decidedItems.reduce((sum, i) => sum + (i.approvedQty || 0), 0);
  const adjustedItemsCount = decidedItems.filter((i) => (i.approvedQty || 0) < i.requestedQty).length;
  const requestsBySector = useMemo(() => {
    return state.sectors
      .map((sec) => ({
        name: sec.shortName,
        count: requestsInPeriod.filter((r) => r.sectorId === sec.id).length,
      }))
      .filter((r) => r.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [state.sectors, requestsInPeriod]);

  // 6. Stock e inventarios
  const belowMinProducts = useMemo(
    () =>
      state.products
        .filter((p) => p.recordedStock < p.minStock)
        .sort((a, b) => a.recordedStock / Math.max(1, a.minStock) - b.recordedStock / Math.max(1, b.minStock)),
    [state.products]
  );
  const countsWithDiff = countsInPeriod.filter((c) => Math.abs(c.discrepancy) > 0.001);
  const pendingReconciliation = countsInPeriod.filter(
    (c) => c.reconciliationStatus === 'pendiente_ajuste'
  ).length;
  const inventoryAccuracyPct = countsInPeriod.length
    ? Math.round(((countsInPeriod.length - countsWithDiff.length) / countsInPeriod.length) * 100)
    : 100;

  const stockByCategory = useMemo(() => {
    const map = new Map<string, { total: number; belowMin: number; diffs: number }>();
    for (const p of state.products) {
      const entry = map.get(p.category) || { total: 0, belowMin: 0, diffs: 0 };
      entry.total += 1;
      if (p.recordedStock < p.minStock) entry.belowMin += 1;
      map.set(p.category, entry);
    }
    for (const c of countsWithDiff) {
      const prod = state.products.find((p) => p.id === c.productId);
      if (prod && map.has(prod.category)) {
        map.get(prod.category)!.diffs += 1;
      }
    }
    return Array.from(map.entries())
      .map(([category, stats]) => ({ category, ...stats }))
      .sort((a, b) => b.belowMin - a.belowMin || b.diffs - a.diffs || b.total - a.total);
  }, [state.products, countsWithDiff]);

  // 7. Mermas y desperdicios
  const wasteTotalCost = wasteInPeriod.reduce((sum, w) => sum + w.estimatedCostArs, 0);
  const mermasList = wasteInPeriod.filter((w) => w.kind === 'merma');
  const desperdiciosList = wasteInPeriod.filter((w) => w.kind === 'desperdicio');
  const avgYieldPct = mermasList.length
    ? Math.round(
        mermasList.reduce((sum, w) => sum + (w.yieldPercentage ?? 0), 0) / mermasList.length
      )
    : null;

  const wasteByProduct = useMemo(() => {
    const map = new Map<string, { name: string; sector: string; cost: number; qty: number; unit: string }>();
    for (const w of wasteInPeriod) {
      const prod = state.products.find((p) => p.id === w.productId);
      const sec = state.sectors.find((s) => s.id === w.sectorId);
      const prev = map.get(w.productId) || {
        name: prod?.name || w.productId,
        sector: sec?.shortName || w.sectorId,
        cost: 0,
        qty: 0,
        unit: w.unit,
      };
      prev.cost += w.estimatedCostArs;
      prev.qty = Number((prev.qty + w.lossQty).toFixed(2));
      map.set(w.productId, prev);
    }
    return Array.from(map.values()).sort((a, b) => b.cost - a.cost);
  }, [wasteInPeriod, state.products, state.sectors]);
  const maxProductWaste = Math.max(1, ...wasteByProduct.map((x) => x.cost));

  const mainWasteCauses = useMemo(() => {
    const map = new Map<string, number>();
    for (const w of wasteInPeriod) {
      const cause = w.wasteCause || w.processName || (w.kind === 'merma' ? 'Proceso productivo' : 'Sin causa');
      map.set(cause, (map.get(cause) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [wasteInPeriod]);

  // Sales context
  const salesInPeriod = useMemo(
    () => state.salesSnapshots.filter((s) => isWithinPeriod(s.date, period, todayIso)),
    [state.salesSnapshots, period, todayIso]
  );
  const latestSales = salesInPeriod[0] || state.salesSnapshots[0];

  // Deterministic management observations strictly backed by live records
  const managementObservations = useMemo(() => {
    const notes: { text: string; tone: string; target: DeepLinkTarget }[] = [];

    if (belowMinProducts.length > 0) {
      notes.push({
        text: `${belowMinProducts.length} ${belowMinProducts.length === 1 ? 'insumo está' : 'insumos están'} por debajo del stock mínimo (${belowMinProducts
          .slice(0, 2)
          .map((p) => p.name.split(' ')[0])
          .join(', ')}).`,
        tone: 'text-amber-800 bg-amber-50/70 border-amber-200/80',
        target: { hubModule: 'gestion', hubSubTab: 'inventarios' },
      });
    }
    if (reqPendingVerif > 0 || reqPendingApproval > 0) {
      notes.push({
        text: `Hay ${reqPendingVerif} solicitud${reqPendingVerif === 1 ? '' : 'es'} pendiente${reqPendingVerif === 1 ? '' : 's'} de verificación física y ${reqPendingApproval} esperando aprobación gerencial.`,
        tone: 'text-blue-900 bg-blue-50/70 border-blue-200/80',
        target: { hubModule: 'gestion', hubSubTab: 'compras' },
      });
    }
    if (attDiscrepancy > 0 || attPending > 0) {
      notes.push({
        text: `Asistencia: ${attPending} registro${attPending === 1 ? '' : 's'} pendiente${attPending === 1 ? '' : 's'} de verificación y ${attDiscrepancy} con discrepancia trazada.`,
        tone: 'text-slate-800 bg-slate-50 border-slate-200',
        target: { hubModule: 'personal', hubSubTab: 'asistencia' },
      });
    }
    if (wasteByProduct.length > 0) {
      const top = wasteByProduct[0];
      notes.push({
        text: `Mayor impacto en pérdidas: ${top.name} ($ ${top.cost.toLocaleString('es-AR')} en ${top.sector}).`,
        tone: 'text-red-900 bg-red-50/60 border-red-200/70',
        target: { hubModule: 'gestion', hubSubTab: 'mermas' },
      });
    }
    return notes.slice(0, 4);
  }, [belowMinProducts, reqPendingVerif, reqPendingApproval, attDiscrepancy, attPending, wasteByProduct]);

  const periodLabels: Record<PeriodFilter, string> = {
    hoy: 'Hoy',
    '7d': 'Últimos 7 días',
    todo: 'Todo el período',
  };

  return (
    <div className="space-y-6">
      {/* Header + Working Period Filter */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Analítica</h1>
          <p className="text-sm text-slate-600 mt-1">
            Tablero ejecutivo calculado en vivo sobre las siete áreas operativas de La Rueda 1975.
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200/80 self-start sm:self-auto"
          role="group"
          aria-label="Filtrar período de analítica"
        >
          {(['hoy', '7d', 'todo'] as PeriodFilter[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setPeriod(key)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                period === key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {periodLabels[key]}
            </button>
          ))}
        </div>
      </div>

      {/* Top 4 Executive KPI Cards with Progress Rings */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate?.({ hubModule: 'personal', hubSubTab: 'asistencia' })}
          className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-4 flex items-center justify-between gap-3 transition-colors"
        >
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1 text-xs text-slate-500">
              <span className="truncate">Asistencia verificada</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {attVerifyPct}%
            </div>
            <div className="text-[11px] text-slate-600">
              {attVerified} confirm. · {attDiscrepancy} discrep.
            </div>
          </div>
          <ProgressRing pct={attVerifyPct} colorClass="text-emerald-600" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate?.({ hubModule: 'organizacion', hubSubTab: 'checklists' })}
          className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-4 flex items-center justify-between gap-3 transition-colors"
        >
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1 text-xs text-slate-500">
              <span className="truncate">Procedimientos verificados</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700">
              {chkVerifyPct}%
            </div>
            <div className="text-[11px] text-slate-600">
              {chkVerified} de {chkSubmitted} enviados ({chkDrafts} borrad.)
            </div>
          </div>
          <ProgressRing pct={chkVerifyPct} colorClass="text-teal-600" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate?.({ hubModule: 'gestion', hubSubTab: 'compras' })}
          className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-4 flex items-center justify-between gap-3 transition-colors"
        >
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1 text-xs text-slate-500">
              <span className="truncate">Control de compras</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-blue-700">
              {requestsInPeriod.length}{' '}
              <span className="text-xs font-sans font-medium text-slate-500">solicitudes</span>
            </div>
            <div className="text-[11px] text-slate-600 font-mono tabular-nums">
              {ordersInPeriod.length} OC · {adjustedItemsCount} ajustes
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 inline-flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate?.({ hubModule: 'gestion', hubSubTab: 'mermas' })}
          className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-4 flex items-center justify-between gap-3 transition-colors"
        >
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1 text-xs text-slate-500">
              <span className="truncate">Mermas y desperdicios</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-red-700">
              $ {wasteTotalCost.toLocaleString('es-AR')}
            </div>
            <div className="text-[11px] text-slate-600">
              {wasteInPeriod.length} eventos
              {avgYieldPct !== null ? ` · rend. prom. ${avgYieldPct}%` : ''}
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-orange-50 text-orange-700 inline-flex items-center justify-center shrink-0">
            <Scale className="w-5 h-5" />
          </div>
        </button>
      </div>

      {/* Deterministic Data-Backed Management Observations */}
      {managementObservations.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Hallazgos operativos del período ({periodLabels[period]})
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {managementObservations.map((obs) => (
              <button
                key={obs.text}
                type="button"
                onClick={() => onNavigate?.(obs.target)}
                className={`text-left rounded-xl border px-3.5 py-2.5 text-xs font-medium flex items-center justify-between gap-2 hover:opacity-90 transition-opacity ${obs.tone}`}
              >
                <span className="leading-snug">{obs.text}</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-70" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 7-FUNCTION VISUAL BUSINESS INTELLIGENCE GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. ALTA DE PERSONAL — Staff by Sector */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 inline-flex items-center justify-center shrink-0">
                <UserPlus className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">1. Personal y altas por sector</h2>
                <p className="text-xs text-slate-500">
                  {activeEmployees.length} legajos activos · {probationStaff} en período de prueba ·{' '}
                  {newHiresInPeriod} {newHiresInPeriod === 1 ? 'alta' : 'altas'} en período
                </p>
              </div>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate({ hubModule: 'personal', hubSubTab: 'legajos' })}
                className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
              >
                Ver legajos
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {staffBySector.map((row) => (
              <div key={row.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{row.name}</span>
                  <span className="font-mono tabular-nums text-slate-900 font-semibold">
                    {row.active}{' '}
                    <span className="text-slate-400 font-normal">/ {row.target} obj.</span>
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-teal-600 rounded-full transition-all"
                    style={{ width: `${Math.max(6, (row.active / maxStaffInSector) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2. PLANIFICACIÓN DE DOTACIÓN — Scheduled vs Attendance Coverage */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 inline-flex items-center justify-center shrink-0">
                <CalendarClock className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  2. Dotación y cobertura por sector
                </h2>
                <p className="text-xs text-slate-500">
                  {activeShifts.length} turnos vigentes · {shiftsScheduledToday.length} programados
                  para hoy
                </p>
              </div>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate({ hubModule: 'organizacion', hubSubTab: 'dotacion' })}
                className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
              >
                Ver dotación
              </button>
            )}
          </div>

          <div className="flex items-center gap-4 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-indigo-600" />
              Turnos vigentes
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600" />
              Declarados hoy
            </span>
          </div>

          <div className="space-y-3">
            {staffingBySector.map((row) => (
              <div key={row.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{row.name}</span>
                  <span className="font-mono tabular-nums text-slate-600">
                    {row.scheduled} turnos · {row.declaredToday} hoy ({row.verifiedToday} verif.)
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full"
                      style={{
                        width:
                          row.scheduled > 0
                            ? `${Math.max(8, (row.scheduled / maxScheduledSector) * 100)}%`
                            : '0%',
                      }}
                    />
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 rounded-full"
                      style={{
                        width:
                          row.declaredToday > 0
                            ? `${Math.max(8, (row.declaredToday / maxScheduledSector) * 100)}%`
                            : '0%',
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {uncoveredSectors.length > 0 && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800 flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>
                Sin turnos vigentes en: {uncoveredSectors.map((s) => s.name).join(', ')}.
              </span>
            </div>
          )}
        </section>

        {/* 3. REGISTRO DE TURNO — Attendance Verification Donut */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 inline-flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  3. Registro de turno y verificación
                </h2>
                <p className="text-xs text-slate-500">
                  Declaración de empleados contrastada con control de supervisores.
                </p>
              </div>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate({ hubModule: 'personal', hubSubTab: 'asistencia' })}
                className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
              >
                Ver asistencia
              </button>
            )}
          </div>

          <DonutChart
            centerValue={`${attVerifyPct}%`}
            centerLabel="verificados"
            emptyText="Sin registros de asistencia en el período seleccionado."
            segments={[
              { label: 'Verificados presentes', value: attVerified, color: '#059669' },
              { label: 'Pendientes de verificación', value: attPending, color: '#D97706' },
              { label: 'Discrepancia / corregidos', value: attDiscrepancy, color: '#EA580C' },
              { label: 'Ausentes reportados', value: attAbsent, color: '#DC2626' },
            ]}
          />

          <div className="grid grid-cols-3 gap-2.5 pt-1 text-center">
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
              <div className="text-[11px] text-slate-500">Entradas</div>
              <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                {attEntries}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
              <div className="text-[11px] text-slate-500">Salidas</div>
              <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                {attExits}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
              <div className="text-[11px] text-slate-500">Total registros</div>
              <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                {attendanceInPeriod.length}
              </div>
            </div>
          </div>
        </section>

        {/* 4. PROCEDIMIENTOS — Checklists Trend & Sector Compliance */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-800 inline-flex items-center justify-center shrink-0">
                <ClipboardCheck className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  4. Procedimientos y cumplimiento
                </h2>
                <p className="text-xs text-slate-500">
                  {state.checklistTemplates.length} plantillas activas · {chkPendingVerif} pendientes
                  de verificación · {chkObsOrRejected} con obs.
                </p>
              </div>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate({ hubModule: 'organizacion', hubSubTab: 'checklists' })}
                className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
              >
                Ver checklists
              </button>
            )}
          </div>

          <div>
            <div className="text-[11px] font-semibold text-slate-600 mb-1">
              Ejecuciones registradas por fecha
            </div>
            <MiniTrendChart
              points={checklistTrendPoints}
              strokeColor="#0F766E"
              fillColor="rgba(15, 118, 110, 0.1)"
              emptyText="Sin ejecuciones de procedimientos en el período seleccionado."
            />
          </div>

          {checklistsBySector.length > 0 && (
            <div className="border-t border-slate-100 pt-3 space-y-2">
              <div className="text-[11px] font-semibold text-slate-600">
                Cumplimiento por sector
              </div>
              {checklistsBySector.map((row) => {
                const pct = Math.round((row.verified / row.total) * 100);
                return (
                  <div key={row.name} className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-medium text-slate-700 w-24 truncate">{row.name}</span>
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full"
                        style={{ width: `${Math.max(row.verified > 0 ? 10 : 0, pct)}%` }}
                      />
                    </div>
                    <span className="font-mono tabular-nums text-slate-700 text-[11px] shrink-0">
                      {row.verified}/{row.total} verif.{row.obs > 0 ? ` · ${row.obs} obs.` : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 5. SOLICITUDES DE COMPRA — Status Donut + Requested vs Approved */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 inline-flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  5. Solicitudes de compra y aprobación
                </h2>
                <p className="text-xs text-slate-500">
                  Flujo Solicitud → Verificación física (René) → Aprobación (Pablo) → Orden.
                </p>
              </div>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate({ hubModule: 'gestion', hubSubTab: 'compras' })}
                className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
              >
                Ver compras
              </button>
            )}
          </div>

          <DonutChart
            centerValue={String(requestsInPeriod.length)}
            centerLabel="solicitudes"
            emptyText="Sin solicitudes de compra en el período seleccionado."
            segments={[
              { label: 'Pend. verificación física', value: reqPendingVerif, color: '#D97706' },
              { label: 'Pend. aprobación gerencia', value: reqPendingApproval, color: '#2563EB' },
              { label: 'Aprobadas / con orden', value: reqApprovedOrOrdered, color: '#059669' },
              { label: 'Cerradas sin compra', value: reqRejected, color: '#94A3B8' },
            ]}
          />

          <div className="border-t border-slate-100 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-600">
                Cantidades solicitadas vs. aprobadas
              </div>
              {decidedItems.length === 0 ? (
                <div className="text-[11px] text-slate-500">Sin ítems decididos en el período.</div>
              ) : (
                <>
                  <div className="flex justify-between font-mono tabular-nums text-[11px]">
                    <span className="text-slate-600">Solicitado: {totalRequestedUnits} u.</span>
                    <span className="font-bold text-emerald-700">
                      Aprobado: {totalApprovedUnits} u.
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round((totalApprovedUnits / Math.max(1, totalRequestedUnits)) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </>
              )}
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-1">
              <div className="text-[11px] font-semibold text-slate-600">Solicitudes por sector</div>
              {requestsBySector.length === 0 ? (
                <div className="text-[11px] text-slate-500">Sin solicitudes registradas.</div>
              ) : (
                <div className="space-y-1">
                  {requestsBySector.map((s) => (
                    <div key={s.name} className="flex justify-between text-[11px]">
                      <span className="text-slate-700">{s.name}</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {s.count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 6. STOCK E INVENTARIOS — Category Health & Critical Items */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 inline-flex items-center justify-center shrink-0">
                <Boxes className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  6. Stock, conteos físicos y desvíos
                </h2>
                <p className="text-xs text-slate-500">
                  {countsInPeriod.length} conteos · {pendingReconciliation} pendientes de
                  conciliación · {movementsInPeriod.length} movimientos
                </p>
              </div>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate({ hubModule: 'gestion', hubSubTab: 'inventarios' })}
                className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
              >
                Ver inventarios
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
              <div className="text-[11px] text-slate-500">Exactitud conteos</div>
              <div className="text-base font-bold font-mono tabular-nums text-emerald-700">
                {inventoryAccuracyPct}%
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
              <div className="text-[11px] text-slate-500">Bajo mínimo</div>
              <div className="text-base font-bold font-mono tabular-nums text-amber-700">
                {belowMinProducts.length}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
              <div className="text-[11px] text-slate-500">Con desvío</div>
              <div className="text-base font-bold font-mono tabular-nums text-red-700">
                {countsWithDiff.length}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-slate-600">
              Insumos por categoría y alertas de stock
            </div>
            {stockByCategory.map((cat) => (
              <div key={cat.category} className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-700 font-medium truncate">{cat.category}</span>
                <div className="flex items-center gap-3 font-mono tabular-nums text-[11px] shrink-0">
                  <span className="text-slate-600">{cat.total} ítems</span>
                  <span
                    className={
                      cat.belowMin > 0 ? 'text-amber-700 font-bold' : 'text-emerald-700'
                    }
                  >
                    {cat.belowMin} críticos
                  </span>
                  {cat.diffs > 0 && (
                    <span className="text-red-700 font-semibold">{cat.diffs} desv.</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {belowMinProducts.length > 0 && (
            <div className="border-t border-slate-100 pt-3 space-y-1.5">
              <div className="text-[11px] font-semibold text-amber-800">
                Productos por debajo del mínimo
              </div>
              {belowMinProducts.slice(0, 4).map((prod) => (
                <div
                  key={prod.id}
                  className="flex items-center justify-between gap-2 text-xs bg-amber-50/50 rounded-lg px-2.5 py-1.5"
                >
                  <span className="text-slate-800 truncate">{prod.name}</span>
                  <span className="font-mono tabular-nums text-amber-800 font-semibold shrink-0">
                    {prod.recordedStock} / {prod.minStock} {prod.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 7. MERMAS Y DESPERDICIOS — Split Donut + Ranked Products & Causes */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-700 inline-flex items-center justify-center shrink-0">
                <Scale className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  7. Mermas de proceso y desperdicios
                </h2>
                <p className="text-xs text-slate-500">
                  Valorización a costo de reposición y rendimiento trazable por insumo.
                </p>
              </div>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate({ hubModule: 'gestion', hubSubTab: 'mermas' })}
                className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
              >
                Ver mermas
              </button>
            )}
          </div>

          <DonutChart
            centerValue={String(wasteInPeriod.length)}
            centerLabel="eventos"
            emptyText="Sin eventos de merma o desperdicio en el período seleccionado."
            segments={[
              { label: 'Mermas de proceso', value: mermasList.length, color: '#EA580C' },
              { label: 'Desperdicios / pérdidas', value: desperdiciosList.length, color: '#DC2626' },
            ]}
          />

          {wasteByProduct.length > 0 && (
            <div className="border-t border-slate-100 pt-3 space-y-2.5">
              <div className="text-[11px] font-semibold text-slate-600">
                Impacto económico por producto
              </div>
              {wasteByProduct.map((row) => (
                <div key={row.name} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-800 truncate">
                      {row.name}{' '}
                      <span className="text-slate-500 font-normal">
                        ({row.qty} {row.unit} · {row.sector})
                      </span>
                    </span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums shrink-0">
                      $ {row.cost.toLocaleString('es-AR')}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-orange-600 rounded-full"
                      style={{ width: `${Math.max(10, (row.cost / maxProductWaste) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {mainWasteCauses.length > 0 && (
            <div className="border-t border-slate-100 pt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
              <span>
                Causas principales:{' '}
                <strong className="text-slate-800">
                  {mainWasteCauses.map(([cause, count]) => `${cause} (${count})`).join(' · ')}
                </strong>
              </span>
              {avgYieldPct !== null && (
                <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                  Rendimiento prom. {avgYieldPct}%
                </span>
              )}
            </div>
          )}
        </section>

        {/* 8. VENTAS Y DEMANDA DEL SALÓN (Contexto operativo 250 cubiertos) */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 inline-flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Demanda y operación de salón (250 cubiertos)
                </h2>
                <p className="text-xs text-slate-500">
                  Contexto de facturación, ocupación y reservas para decisiones de compras y dotación.
                </p>
              </div>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate({ hubModule: 'gestion', hubSubTab: 'ventas' })}
                className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
              >
                Ver ventas
              </button>
            )}
          </div>

          {latestSales ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                  <div className="text-[11px] text-slate-500">Facturación ({shortDateLabel(latestSales.date)})</div>
                  <div className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                    $ {(latestSales.revenueArs / 1000000).toFixed(2)}M
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                  <div className="text-[11px] text-slate-500">Cubiertos</div>
                  <div className="text-sm font-bold font-mono tabular-nums text-emerald-700 mt-0.5">
                    {latestSales.coversServed} / 250
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                  <div className="text-[11px] text-slate-500">Ticket prom.</div>
                  <div className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                    $ {latestSales.averageTicketArs.toLocaleString('es-AR')}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                {state.salesSnapshots.map((snap) => {
                  const occPct = Math.min(100, Math.round((snap.coversServed / 250) * 100));
                  return (
                    <div key={snap.date} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700 font-mono">
                          {snap.date} · {snap.coversServed} cub. ({occPct}% cap.)
                        </span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          $ {snap.revenueArs.toLocaleString('es-AR')}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 rounded-full"
                          style={{ width: `${Math.max(8, occPct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-100 px-3 py-2.5 text-xs text-slate-700">
                <span className="font-semibold text-slate-900">Reservas mañana:</span>{' '}
                <span className="font-mono font-bold tabular-nums">
                  {latestSales.reservationsTomorrow} cubiertos
                </span>{' '}
                — {latestSales.topDemandNotes}
              </div>
            </div>
          ) : (
            <div className="py-6 text-center text-xs text-slate-500">
              Sin snapshots de ventas registrados.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
