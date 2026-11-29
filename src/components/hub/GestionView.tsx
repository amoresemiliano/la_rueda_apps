import React, { useState } from 'react';
import {
  BarChart3,
  Boxes,
  CheckCircle2,
  Download,
  Scale,
  ShoppingBag,
} from 'lucide-react';
import { useStore } from '../../data/store';
import { downloadPurchaseOrderPdf } from '../../services/pdfOrder';
import { DeepLinkTarget } from '../../types/domain';

interface GestionViewProps {
  initialTab?: string;
  onNavigate: (target: DeepLinkTarget) => void;
}

export const GestionView: React.FC<GestionViewProps> = ({ initialTab, onNavigate }) => {
  const { state, activeRole, reconcileInventoryCount, markOrderPdfGenerated } = useStore();
  const [tab, setTab] = useState<'compras' | 'inventarios' | 'mermas' | 'ventas'>(
    initialTab === 'inventarios' || initialTab === 'mermas' || initialTab === 'ventas'
      ? initialTab
      : 'compras'
  );

  const canReconcile =
    activeRole === 'admin_vegen' ||
    activeRole === 'deposito_rene' ||
    activeRole === 'gerencia_pablo';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Gestión</h1>
          <p className="text-sm text-slate-600 mt-1">
            Trazabilidad consolidada de compras, inventarios, mermas/desperdicios y ventas.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center p-1 bg-slate-100 rounded-lg flex-wrap">
            {(
              [
                ['compras', `Compras (${state.purchaseRequests.length})`],
                ['inventarios', `Inventarios (${state.inventoryCounts.length})`],
                ['mermas', `Mermas (${state.wasteLossRecords.length})`],
                ['ventas', 'Ventas y reservas'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  tab === id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ hubModule: 'analitica' })}
            className="min-h-[34px] px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <BarChart3 className="w-3.5 h-3.5 text-blue-700" />
            Analítica
          </button>
        </div>
      </div>

      {/* COMPRAS */}
      {tab === 'compras' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Solicitudes de compra y trazabilidad de decisión
                </h2>
                <p className="text-xs text-slate-500">
                  Solicitud sector → Conteo físico René → Decisión Pablo → Orden de compra proveedor.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate({ app: 'compras' })}
                className="min-h-[38px] px-3.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                Abrir Solicitudes de compra
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Código / Sector</th>
                    <th className="py-2.5 px-4 font-semibold">Detalle (Sol. / Físico / Aprobado)</th>
                    <th className="py-2.5 px-4 font-semibold">Verificación René</th>
                    <th className="py-2.5 px-4 font-semibold">Decisión Pablo</th>
                    <th className="py-2.5 px-4 font-semibold">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.purchaseRequests.map((req) => {
                    const sec = state.sectors.find((s) => s.id === req.sectorId);
                    return (
                      <tr key={req.id} className="hover:bg-slate-50/70 align-top">
                        <td className="py-3 px-4">
                          <div className="font-mono font-bold text-slate-900">{req.code}</div>
                          <div className="text-slate-600">{sec?.shortName}</div>
                          <div className="text-[11px] text-slate-400">
                            Por {req.requestedByName}
                          </div>
                        </td>
                        <td className="py-3 px-4 space-y-1">
                          {req.items.map((it) => {
                            const prod = state.products.find((p) => p.id === it.productId);
                            return (
                              <div key={it.id} className="text-slate-800">
                                <span className="font-semibold">{prod?.name}</span>:{' '}
                                <span className="font-mono tabular-nums">
                                  Sol. {it.requestedQty} {it.unit}
                                  {it.verifiedStockQty !== undefined
                                    ? ` · Fís. ${it.verifiedStockQty}`
                                    : ''}
                                  {it.approvedQty !== undefined
                                    ? ` · Aprob. ${it.approvedQty}`
                                    : ''}
                                </span>
                              </div>
                            );
                          })}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {req.verifiedByName ? (
                            <>
                              <div className="font-medium text-slate-800">{req.verifiedByName}</div>
                              <div className="text-[11px] font-mono text-slate-400">
                                {req.verifiedAt
                                  ? new Date(req.verifiedAt).toLocaleString('es-AR')
                                  : ''}
                              </div>
                            </>
                          ) : (
                            <span className="text-amber-700 font-medium">Pendiente</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {req.decidedByName ? (
                            <>
                              <div className="font-medium text-slate-800">{req.decidedByName}</div>
                              <div className="text-[11px] font-mono text-slate-400">
                                {req.decidedAt
                                  ? new Date(req.decidedAt).toLocaleString('es-AR')
                                  : ''}
                              </div>
                            </>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-semibold whitespace-nowrap">
                          <span
                            className={
                              req.status === 'aprobada' || req.status === 'orden_generada'
                                ? 'text-emerald-700'
                                : req.status === 'rechazada'
                                ? 'text-red-700'
                                : 'text-amber-700'
                            }
                          >
                            {req.status.replace(/_/g, ' ')}
                          </span>
                          {req.purchaseOrderIds.length > 0 && (
                            <div className="text-[11px] font-mono text-blue-700 mt-0.5">
                              {req.purchaseOrderIds.join(', ')}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-bold text-slate-900">
                Órdenes de compra emitidas ({state.purchaseOrders.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Orden</th>
                    <th className="py-2.5 px-4 font-semibold">Proveedor</th>
                    <th className="py-2.5 px-4 font-semibold">Ítems aprobados</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Total est.</th>
                    <th className="py-2.5 px-4 font-semibold">Estado</th>
                    <th className="py-2.5 px-4 font-semibold text-right">PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.purchaseOrders.map((ord) => {
                    const sup = state.suppliers.find((s) => s.id === ord.supplierId);
                    return (
                      <tr key={ord.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-mono font-bold text-slate-900">{ord.code}</div>
                          <div className="text-[11px] text-slate-400">
                            Sol.: {ord.sourceRequestIds.join(', ')}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-800 font-medium">{ord.supplierName}</td>
                        <td className="py-3 px-4 text-slate-600">
                          {ord.items
                            .map((i) => `${i.productName} (${i.approvedQty} ${i.unit})`)
                            .join(' · ')}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          $ {ord.totalEstimatedArs.toLocaleString('es-AR')}
                        </td>
                        <td className="py-3 px-4 font-semibold whitespace-nowrap">
                          <span
                            className={
                              ord.status === 'recibida_completa'
                                ? 'text-emerald-700'
                                : ord.status === 'enviada_manualmente'
                                ? 'text-blue-700'
                                : 'text-amber-700'
                            }
                          >
                            {ord.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              downloadPurchaseOrderPdf(ord, sup);
                              markOrderPdfGenerated(ord.id);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
                          >
                            <Download className="w-3.5 h-3.5" />
                            PDF
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* INVENTARIOS */}
      {tab === 'inventarios' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Catálogo y saldos de inventario</h2>
                <p className="text-xs text-slate-500">
                  Fuente única compartida entre Stock e inventarios, Solicitudes de compra y Mermas y desperdicios.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate({ app: 'inventarios' })}
                className="min-h-[38px] px-3.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Boxes className="w-3.5 h-3.5" />
                Abrir Stock e inventarios
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Producto</th>
                    <th className="py-2.5 px-4 font-semibold">Ubicación</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Stock sistema</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Último físico</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Mín / Máx</th>
                    <th className="py-2.5 px-4 font-semibold">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.products.map((p) => {
                    const loc = state.storageLocations.find((l) => l.id === p.storageLocationId);
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{p.name}</div>
                          <div className="text-[11px] font-mono text-slate-400">
                            {p.sku} · {p.category}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-600">{loc?.name}</td>
                        <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-slate-900">
                          {p.recordedStock} {p.unit}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                          {p.lastPhysicalCountQty !== undefined
                            ? `${p.lastPhysicalCountQty} ${p.unit}`
                            : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-500">
                          {p.minStock} / {p.maxStock}
                        </td>
                        <td className="py-3 px-4 font-semibold whitespace-nowrap">
                          <span
                            className={
                              p.verificationStatus === 'pendiente_conciliacion'
                                ? 'text-amber-700'
                                : p.recordedStock < p.minStock
                                ? 'text-red-700'
                                : 'text-emerald-700'
                            }
                          >
                            {p.verificationStatus === 'pendiente_conciliacion'
                              ? 'Pendiente conciliación'
                              : p.recordedStock < p.minStock
                              ? 'Bajo mínimo'
                              : 'Verificado'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Physical counts table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-bold text-slate-900">
                Historial de conteos físicos ({state.inventoryCounts.length})
              </h2>
              <p className="text-xs text-slate-500">
                Incluye conteos de rutina y conteos generados por René al verificar solicitudes de compra.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Producto</th>
                    <th className="py-2.5 px-4 font-semibold">Origen</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Esperado</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Físico</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Desvío</th>
                    <th className="py-2.5 px-4 font-semibold">Conciliación</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.inventoryCounts.map((cnt) => {
                    const prod = state.products.find((p) => p.id === cnt.productId);
                    return (
                      <tr key={cnt.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {prod?.name || cnt.productId}
                          <div className="text-[11px] font-normal text-slate-500">
                            Por {cnt.countedByName}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {cnt.sourceType === 'verificacion_compra'
                            ? `Verificación compra (${cnt.sourcePurchaseRequestId})`
                            : 'Conteo rutina'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                          {cnt.expectedStock} {cnt.unit}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-slate-900">
                          {cnt.countedQty} {cnt.unit}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono font-bold tabular-nums ${
                            cnt.discrepancy === 0
                              ? 'text-emerald-700'
                              : cnt.discrepancy < 0
                              ? 'text-red-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {cnt.discrepancy > 0 ? '+' : ''}
                          {cnt.discrepancy} {cnt.unit}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {cnt.reconciliationStatus === 'pendiente_ajuste' && canReconcile ? (
                            <button
                              type="button"
                              onClick={() => reconcileInventoryCount(cnt.id)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Conciliar ajuste
                            </button>
                          ) : (
                            <span className="text-slate-600 font-medium">
                              {cnt.reconciliationStatus.replace(/_/g, ' ')}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MERMAS Y DESPERDICIOS */}
      {tab === 'mermas' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Registro de mermas y desperdicios
              </h2>
              <p className="text-xs text-slate-500">
                Cada evento se vincula a un único movimiento de stock sin deducciones duplicadas.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ app: 'mermas' })}
              className="min-h-[38px] px-3.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Scale className="w-3.5 h-3.5" />
              Abrir Mermas y desperdicios
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Código / Tipo</th>
                  <th className="py-2.5 px-4 font-semibold">Producto / Sector</th>
                  <th className="py-2.5 px-4 font-semibold">Detalle / Causa</th>
                  <th className="py-2.5 px-4 font-semibold">Actores</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Pérdida</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Costo est.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.wasteLossRecords.map((rec) => {
                  const prod = state.products.find((p) => p.id === rec.productId);
                  const sec = state.sectors.find((s) => s.id === rec.sectorId);
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono font-bold text-slate-900">{rec.code}</div>
                        <div
                          className={`text-[11px] font-semibold ${
                            rec.kind === 'merma' ? 'text-amber-700' : 'text-red-700'
                          }`}
                        >
                          {rec.kind === 'merma' ? 'Merma' : 'Desperdicio'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{prod?.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {sec?.shortName} · {rec.occurrenceDate}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {rec.kind === 'merma' ? (
                          <div>
                            {rec.processName} · Rendimiento{' '}
                            <strong className="font-mono text-emerald-700">
                              {rec.yieldPercentage}%
                            </strong>
                          </div>
                        ) : (
                          <div className="font-medium text-slate-800">{rec.wasteCause}</div>
                        )}
                        <div className="text-[11px] text-slate-500">{rec.observation}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        <div>Reg.: {rec.registeredByName}</div>
                        <div className="text-[11px] text-slate-400">
                          Resp.: {rec.responsibleEmployeeName}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-red-700 tabular-nums whitespace-nowrap">
                        -{rec.lossQty} {rec.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-900 tabular-nums whitespace-nowrap">
                        $ {rec.estimatedCostArs.toLocaleString('es-AR')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VENTAS Y RESERVAS */}
      {tab === 'ventas' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.salesSnapshots.map((snap) => (
            <div
              key={snap.date}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="font-mono text-sm font-bold text-slate-900">{snap.date}</span>
                <span className="text-xs font-semibold text-emerald-700">Salón 250 cubiertos</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-slate-500">Facturación estimada</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                    $ {snap.revenueArs.toLocaleString('es-AR')}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Ticket promedio</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                    $ {snap.averageTicketArs.toLocaleString('es-AR')}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Cubiertos servidos</div>
                  <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                    {snap.coversServed}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Reservas día siguiente</div>
                  <div className="text-base font-bold font-mono tabular-nums text-blue-700">
                    {snap.reservationsTomorrow}
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-600 pt-1">{snap.topDemandNotes}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
