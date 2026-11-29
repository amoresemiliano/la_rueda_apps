import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useStore } from '../../data/store';
import { DeepLinkTarget } from '../../types/domain';

interface AnaliticaViewProps {
  onNavigate?: (target: DeepLinkTarget) => void;
}

export const AnaliticaView: React.FC<AnaliticaViewProps> = ({ onNavigate }) => {
  const { state } = useStore();

  // Personal & Dotación KPIs
  const activeStaff = state.employees.filter((e) => e.employmentStatus !== 'inactivo').length;
  const probationStaff = state.employees.filter(
    (e) => e.employmentStatus === 'periodo_prueba'
  ).length;
  const activeShifts = state.shiftAssignments.filter((s) => s.active).length;

  // Attendance KPIs
  const totalAttendance = state.attendanceRecords.length;
  const verifiedAttendance = state.attendanceRecords.filter(
    (r) => r.status === 'verificado_presente'
  ).length;
  const discrepancyAttendance = state.attendanceRecords.filter((r) => r.hasDiscrepancy).length;

  // Checklist KPIs
  const submittedChecklists = state.checklistExecutions.filter(
    (e) => e.completionStatus === 'enviado'
  ).length;
  const verifiedChecklists = state.checklistExecutions.filter(
    (e) => e.verificationStatus === 'verificado'
  ).length;
  const checklistVerifyPct = submittedChecklists
    ? Math.round((verifiedChecklists / submittedChecklists) * 100)
    : 0;

  // Purchasing KPIs
  const allRequestItems = state.purchaseRequests.flatMap((r) => r.items);
  const decidedItems = allRequestItems.filter((i) => i.approvedQty !== undefined);
  const totalRequestedUnits = decidedItems.reduce((a, b) => a + b.requestedQty, 0);
  const totalApprovedUnits = decidedItems.reduce((a, b) => a + (b.approvedQty || 0), 0);
  const avoidedOverbuyCount = decidedItems.filter(
    (i) => (i.approvedQty || 0) < i.requestedQty
  ).length;

  // Waste & Yield Loss by Sector
  const wasteTotalCost = state.wasteLossRecords.reduce((a, b) => a + b.estimatedCostArs, 0);
  const wasteBySector = state.sectors
    .map((sec) => {
      const cost = state.wasteLossRecords
        .filter((w) => w.sectorId === sec.id)
        .reduce((a, b) => a + b.estimatedCostArs, 0);
      const count = state.wasteLossRecords.filter((w) => w.sectorId === sec.id).length;
      return { sector: sec.shortName, cost, count };
    })
    .filter((row) => row.count > 0)
    .sort((a, b) => b.cost - a.cost);

  const maxSectorWaste = Math.max(1, ...wasteBySector.map((x) => x.cost));

  // Inventory discrepancies & stock alerts
  const countsWithDiff = state.inventoryCounts.filter((c) => Math.abs(c.discrepancy) > 0.001);
  const belowMinProducts = state.products.filter((p) => p.recordedStock < p.minStock).length;
  const latestSales = state.salesSnapshots[0];

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Analítica operativa</h1>
        <p className="text-sm text-slate-600 mt-1">
          Indicadores calculados directamente sobre los registros generados desde la App y sus siete pantallas operativas.
        </p>
      </div>

      {/* Top 4 BI Metrics — Clickable to Supporting Records */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate?.({ hubModule: 'personal', hubSubTab: 'asistencia' })}
          className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 space-y-1 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Asistencia verificada</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {totalAttendance ? Math.round((verifiedAttendance / totalAttendance) * 100) : 0}%
          </div>
          <div className="text-xs text-slate-600">
            {verifiedAttendance} confirmadas · {discrepancyAttendance} con discrepancia trazada
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate?.({ hubModule: 'organizacion', hubSubTab: 'checklists' })}
          className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 space-y-1 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Verificación de checklists</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {checklistVerifyPct}%
          </div>
          <div className="text-xs text-slate-600">
            {verifiedChecklists} verificados de {submittedChecklists} enviados
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate?.({ hubModule: 'gestion', hubSubTab: 'compras' })}
          className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 space-y-1 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Impacto de compras verificadas</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-blue-700">
            {avoidedOverbuyCount}
            <span className="text-sm font-normal text-slate-400"> ajustes</span>
          </div>
          <div className="text-xs text-slate-600 font-mono tabular-nums">
            Sol.: {totalRequestedUnits} u. → Aprob.: {totalApprovedUnits} u.
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate?.({ hubModule: 'gestion', hubSubTab: 'mermas' })}
          className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 space-y-1 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Costo acumulado mermas y desp.</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-red-700">
            $ {wasteTotalCost.toLocaleString('es-AR')}
          </div>
          <div className="text-xs text-slate-600">
            {state.wasteLossRecords.length} eventos registrados con stock único
          </div>
        </button>
      </div>

      {/* Secondary Row: Personal/Dotación + Stock/Ventas */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate?.({ hubModule: 'personal', hubSubTab: 'legajos' })}
          className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 space-y-1 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Altas y padrón activo</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900">
            {activeStaff} legajos · {activeShifts} turnos
          </div>
          <div className="text-xs text-slate-600">
            {probationStaff} en período de prueba
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate?.({ hubModule: 'gestion', hubSubTab: 'inventarios' })}
          className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 space-y-1 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Alerta de stock mínimo</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-amber-700">
            {belowMinProducts} productos
          </div>
          <div className="text-xs text-slate-600">
            Sobre {state.products.length} insumos en catálogo
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate?.({ hubModule: 'gestion', hubSubTab: 'ventas' })}
          className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 space-y-1 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Ventas y demanda salón</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900">
            $ {(latestSales?.revenueArs ?? 0).toLocaleString('es-AR')}
          </div>
          <div className="text-xs text-slate-600 font-mono tabular-nums">
            {latestSales?.coversServed ?? 0} cubiertos · ticket $ {(latestSales?.averageTicketArs ?? 0).toLocaleString('es-AR')}
          </div>
        </button>
      </div>

      {/* 2-Column Visual Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Waste cost by sector */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Mermas y desperdicios por sector
              </h2>
              <p className="text-xs text-slate-500">
                Valorización estimada a costo unitario de reposición.
              </p>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate({ hubModule: 'gestion', hubSubTab: 'mermas' })}
                className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
              >
                Ver detalle
              </button>
            )}
          </div>

          {wasteBySector.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">Sin pérdidas registradas.</p>
          ) : (
            <div className="space-y-3.5">
              {wasteBySector.map((row) => (
                <div key={row.sector} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      {row.sector} ({row.count} eventos)
                    </span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      $ {row.cost.toLocaleString('es-AR')}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-red-600 rounded-full"
                      style={{ width: `${Math.max(8, (row.cost / maxSectorWaste) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Inventory count accuracy & staffing coverage */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Precisión de inventario y cobertura de dotación
              </h2>
              <p className="text-xs text-slate-500">
                Conteos físicos de Stock e inventarios y verificaciones de René en Compras.
              </p>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate({ hubModule: 'gestion', hubSubTab: 'inventarios' })}
                className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
              >
                Ver conteos
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
              <div className="text-[11px] text-slate-500">Total conteos</div>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {state.inventoryCounts.length}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
              <div className="text-[11px] text-slate-500">Con desvío</div>
              <div className="text-xl font-bold font-mono tabular-nums text-amber-700 mt-0.5">
                {countsWithDiff.length}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
              <div className="text-[11px] text-slate-500">Órdenes emitidas</div>
              <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-0.5">
                {state.purchaseOrders.length}
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            {state.sectors.slice(0, 5).map((sec) => {
              const assigned = state.employees.filter((e) => e.sectorId === sec.id).length;
              const pct = Math.min(100, Math.round((assigned / sec.targetHeadcount) * 100));
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => onNavigate?.({ hubModule: 'organizacion', hubSubTab: 'dotacion' })}
                  className="w-full text-left space-y-1 text-xs hover:opacity-80 transition-opacity"
                >
                  <div className="flex justify-between">
                    <span className="text-slate-700 font-medium">Cobertura demo {sec.shortName}</span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      {assigned} legajos / {sec.targetHeadcount} obj.
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-700 rounded-full"
                      style={{ width: `${Math.max(10, pct)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
