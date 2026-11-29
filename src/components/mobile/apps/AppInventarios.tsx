import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  Search,
} from 'lucide-react';
import { useStore } from '../../../data/store';
import { Product, RoleId } from '../../../types/domain';

interface AppInventariosProps {
  effectiveRole?: RoleId;
}

export const AppInventarios: React.FC<AppInventariosProps> = ({ effectiveRole }) => {
  const { state, activeRole, recordPhysicalCount, reconcileInventoryCount } = useStore();
  const [tab, setTab] = useState<'conteo' | 'conciliacion' | 'historial'>('conteo');
  const [locationId, setLocationId] = useState<string>('todas');
  const [category, setCategory] = useState<string>('todas');
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [countedQty, setCountedQty] = useState('');
  const [observation, setObservation] = useState('');
  const [banner, setBanner] = useState('');
  const [error, setError] = useState('');

  const role = effectiveRole || activeRole;
  const canReconcile =
    role === 'admin_vegen' ||
    role === 'deposito_rene' ||
    role === 'gerencia_pablo';

  const categories = useMemo(
    () => Array.from(new Set(state.products.map((p) => p.category))),
    [state.products]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.products.filter((p) => {
      if (locationId !== 'todas' && p.storageLocationId !== locationId) return false;
      if (category !== 'todas' && p.category !== category) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [state.products, locationId, category, search]);

  const pendingCounts = state.inventoryCounts.filter(
    (c) => c.reconciliationStatus === 'pendiente_ajuste'
  );

  const handleSubmitCount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setError('');
    setBanner('');
    if (countedQty.trim() === '' || Number.isNaN(Number(countedQty)) || Number(countedQty) < 0) {
      setError('Ingresá una cantidad física válida (0 o mayor).');
      return;
    }

    const res = recordPhysicalCount({
      productId: selectedProduct.id,
      countedQty: Number(countedQty),
      observation,
      sourceType: 'inventario_rutina',
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }

    const diff = res.count.discrepancy;
    setBanner(
      Math.abs(diff) > 0.001
        ? `Conteo registrado con discrepancia (${diff > 0 ? '+' : ''}${diff} ${selectedProduct.unit}). El saldo contable no se sobrescribió automáticamente; requiere conciliación autorizada.`
        : `Conteo físico verificado sin diferencias para ${selectedProduct.name}.`
    );
    setSelectedProduct(null);
    setCountedQty('');
    setObservation('');
  };

  const liveDiscrepancy =
    selectedProduct && countedQty.trim() !== '' && !Number.isNaN(Number(countedQty))
      ? Number((Number(countedQty) - selectedProduct.recordedStock).toFixed(2))
      : null;

  return (
    <div className="px-4 py-4 space-y-4">
      <div className="grid grid-cols-3 gap-1 p-1 bg-blue-50 border border-blue-200/80 rounded-xl">
        <button
          type="button"
          onClick={() => {
            setTab('conteo');
            setBanner('');
          }}
          className={`min-h-[40px] rounded-lg text-[11px] font-semibold transition-colors ${
            tab === 'conteo' ? 'bg-blue-700 text-white shadow-xs' : 'text-blue-900/75'
          }`}
        >
          Conteo físico
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('conciliacion');
            setBanner('');
          }}
          className={`min-h-[40px] rounded-lg text-[11px] font-semibold transition-colors ${
            tab === 'conciliacion' ? 'bg-blue-700 text-white shadow-xs' : 'text-blue-900/75'
          }`}
        >
          Desvíos ({pendingCounts.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('historial');
            setBanner('');
          }}
          className={`min-h-[40px] rounded-lg text-[11px] font-semibold transition-colors ${
            tab === 'historial' ? 'bg-blue-700 text-white shadow-xs' : 'text-blue-900/75'
          }`}
        >
          Historial
        </button>
      </div>

      {banner && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-start gap-2 text-xs text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
          <span>{banner}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 font-medium">
          {error}
        </div>
      )}

      {/* TAB 1: PHYSICAL COUNT */}
      {tab === 'conteo' && (
        <>
          {selectedProduct ? (
            <form onSubmit={handleSubmitCount} className="space-y-3.5">
              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono text-slate-500">
                      {selectedProduct.sku} · {selectedProduct.category}
                    </div>
                    <h2 className="text-base font-bold text-slate-900 mt-0.5">
                      {selectedProduct.name}
                    </h2>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {
                        state.storageLocations.find(
                          (l) => l.id === selectedProduct.storageLocationId
                        )?.name
                      }
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProduct(null);
                      setError('');
                    }}
                    className="text-xs font-semibold text-slate-600 shrink-0"
                  >
                    Cambiar
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 bg-slate-50 rounded-xl p-3 text-center text-xs">
                  <div>
                    <div className="text-[10px] text-slate-500">Stock registrado</div>
                    <div className="font-mono font-bold text-slate-900 tabular-nums">
                      {selectedProduct.recordedStock} {selectedProduct.unit}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">Stock mínimo</div>
                    <div className="font-mono text-slate-700 tabular-nums">
                      {selectedProduct.minStock} {selectedProduct.unit}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">Stock máximo</div>
                    <div className="font-mono text-slate-700 tabular-nums">
                      {selectedProduct.maxStock} {selectedProduct.unit}
                    </div>
                  </div>
                </div>

                {selectedProduct.altUnit && selectedProduct.conversionFactor && (
                  <div className="text-[11px] text-slate-600 bg-slate-50 rounded-lg px-3 py-2 flex items-center gap-1.5">
                    <ArrowRightLeft className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>
                      Equivalencia: 1 {selectedProduct.altUnit} = {selectedProduct.conversionFactor}{' '}
                      {selectedProduct.unit}
                    </span>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-800">
                    Cantidad física contada ({selectedProduct.unit}) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    inputMode="decimal"
                    value={countedQty}
                    onChange={(e) => setCountedQty(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[50px] px-3 rounded-xl border border-slate-300 text-xl font-mono font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                {liveDiscrepancy !== null && (
                  <div
                    className={`rounded-xl p-3 text-xs font-medium flex items-center justify-between border ${
                      Math.abs(liveDiscrepancy) < 0.001
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-amber-50 border-amber-200 text-amber-800'
                    }`}
                  >
                    <span>Diferencia vs. stock registrado</span>
                    <span className="font-mono font-bold tabular-nums">
                      {liveDiscrepancy > 0 ? '+' : ''}
                      {liveDiscrepancy} {selectedProduct.unit}
                    </span>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Observaciones del conteo
                  </label>
                  <textarea
                    rows={2}
                    value={observation}
                    onChange={(e) => setObservation(e.target.value)}
                    placeholder="Ej: Lote próximo a vencer / falta rotulado / caja abierta..."
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[50px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <ClipboardCheck className="w-4 h-4" />
                Registrar conteo físico
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="Filtrar por ubicación"
                    value={locationId}
                    onChange={(e) => setLocationId(e.target.value)}
                    className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium"
                  >
                    <option value="todas">Todas las ubicaciones</option>
                    {state.storageLocations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filtrar por categoría"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium"
                  >
                    <option value="todas">Todas las categorías</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar producto por nombre o SKU..."
                    className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-2">
                {filteredProducts.map((prod) => {
                  const loc = state.storageLocations.find((l) => l.id === prod.storageLocationId);
                  const isLow = prod.recordedStock < prod.minStock;
                  return (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => {
                        setSelectedProduct(prod);
                        setCountedQty(String(prod.lastPhysicalCountQty ?? prod.recordedStock));
                        setObservation('');
                        setError('');
                        setBanner('');
                      }}
                      className="w-full text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-3.5 flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{prod.name}</div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          {loc?.name} · Mín {prod.minStock} {prod.unit}
                        </div>
                        {prod.verificationStatus === 'pendiente_conciliacion' && (
                          <div className="text-[11px] text-amber-700 font-medium mt-0.5">
                            Pendiente conciliación (último físico: {prod.lastPhysicalCountQty}{' '}
                            {prod.unit})
                          </div>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <div
                          className={`text-sm font-mono font-bold tabular-nums ${
                            isLow ? 'text-red-700' : 'text-slate-900'
                          }`}
                        >
                          {prod.recordedStock} {prod.unit}
                        </div>
                        <div className="text-[10px] text-slate-400">Contar</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* TAB 2: DISCREPANCIES & RECONCILIATION */}
      {tab === 'conciliacion' && (
        <div className="space-y-2.5">
          <p className="text-xs text-slate-600 px-1">
            Los conteos con diferencia respecto al stock registrado (tanto de rutina como de verificaciones de compras) requieren aprobación explícita antes de ajustar el saldo.
          </p>

          {pendingCounts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-1.5">
              <Boxes className="w-6 h-6 text-slate-300 mx-auto" />
              <p className="text-xs font-semibold text-slate-700">
                No hay discrepancias pendientes de conciliación
              </p>
            </div>
          ) : (
            pendingCounts.map((cnt) => {
              const prod = state.products.find((p) => p.id === cnt.productId);
              return (
                <div
                  key={cnt.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-slate-900">{prod?.name}</div>
                      <div className="text-[11px] text-slate-500">
                        Contó {cnt.countedByName} ·{' '}
                        {cnt.sourceType === 'verificacion_compra'
                          ? `Origen Compras (${cnt.sourcePurchaseRequestId})`
                          : 'Conteo de rutina'}
                      </div>
                    </div>
                    <span className="text-xs font-mono font-bold text-amber-700 tabular-nums shrink-0">
                      {cnt.discrepancy > 0 ? '+' : ''}
                      {cnt.discrepancy} {cnt.unit}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 rounded-xl p-2.5">
                    <div>
                      <span className="text-slate-500 block text-[10px]">Esperado</span>
                      <strong className="font-mono tabular-nums">
                        {cnt.expectedStock} {cnt.unit}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">Contado físico</span>
                      <strong className="font-mono tabular-nums">
                        {cnt.countedQty} {cnt.unit}
                      </strong>
                    </div>
                  </div>

                  {cnt.observation && (
                    <div className="text-[11px] text-slate-600">{cnt.observation}</div>
                  )}

                  {canReconcile ? (
                    <button
                      type="button"
                      onClick={() => {
                        reconcileInventoryCount(cnt.id);
                        setBanner(
                          `Ajuste conciliado para ${prod?.name}. Saldo actualizado a ${cnt.countedQty} ${cnt.unit} con movimiento trazable.`
                        );
                      }}
                      className="w-full min-h-[42px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Confirmar ajuste de inventario
                    </button>
                  ) : (
                    <div className="text-[11px] text-amber-700 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Pendiente de autorización por René o Gerencia.
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: COUNTS & MOVEMENTS HISTORY */}
      {tab === 'historial' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-800 px-1">
              Últimos conteos físicos ({state.inventoryCounts.length})
            </h3>
            {state.inventoryCounts.slice(0, 12).map((cnt) => {
              const prod = state.products.find((p) => p.id === cnt.productId);
              return (
                <div
                  key={cnt.id}
                  className="bg-white border border-slate-200 rounded-xl p-3 text-xs space-y-1"
                >
                  <div className="flex justify-between gap-2">
                    <span className="font-bold text-slate-900 truncate">{prod?.name}</span>
                    <span className="font-mono font-bold tabular-nums shrink-0">
                      {cnt.countedQty} {cnt.unit}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {cnt.countedByName} ·{' '}
                    {cnt.sourceType === 'verificacion_compra'
                      ? `Verif. compra ${cnt.sourcePurchaseRequestId}`
                      : 'Conteo rutina'}{' '}
                    · Estado: {cnt.reconciliationStatus.replace(/_/g, ' ')}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-800 px-1">
              Movimientos de stock ({state.stockMovements.length})
            </h3>
            {state.stockMovements.slice(0, 10).map((mov) => {
              const prod = state.products.find((p) => p.id === mov.productId);
              return (
                <div
                  key={mov.id}
                  className="bg-white border border-slate-200 rounded-xl p-3 text-xs space-y-1"
                >
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold text-slate-900 truncate">{prod?.name}</span>
                    <span
                      className={`font-mono font-bold tabular-nums shrink-0 ${
                        mov.quantityDelta >= 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {mov.quantityDelta > 0 ? '+' : ''}
                      {mov.quantityDelta} {mov.unit}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {mov.type.replace(/_/g, ' ')} · Ref. {mov.referenceId} · {mov.actorName}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
