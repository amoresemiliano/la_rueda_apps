import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  Mail,
  MessageSquare,
  Minus,
  PackageCheck,
  Plus,
  Search,
  Send,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { useStore } from '../../../data/store';
import {
  buildMailtoUrl,
  buildSupplierShareMessage,
  buildWhatsAppUrl,
  downloadPurchaseOrderPdf,
} from '../../../services/pdfOrder';
import {
  DeviceAccessMode,
  Employee,
  PurchaseOrder,
  PurchaseRequest,
  RoleId,
  SectorId,
} from '../../../types/domain';
import { SharedDevicePinGate } from '../SharedDevicePinGate';

interface AppComprasProps {
  accessMode: DeviceAccessMode;
  sharedEmployee: Employee | null;
  onIdentifiedSharedEmployee: (emp: Employee) => void;
  initialTab?: string;
  initialRecordId?: string;
  effectiveRole?: RoleId;
}

type ComprasTab = 'solicitud' | 'verificacion' | 'aprobacion' | 'ordenes';

export const AppCompras: React.FC<AppComprasProps> = ({
  accessMode,
  sharedEmployee,
  onIdentifiedSharedEmployee,
  initialTab,
  initialRecordId,
  effectiveRole,
}) => {
  const {
    state,
    activeUser,
    activeRole,
    submitPurchaseRequest,
    submitPhysicalVerificationForRequest,
    submitPabloDecision,
    createSupplierPurchaseOrder,
    markOrderPdfGenerated,
    recordOrderDispatch,
    recordOrderGoodsReceipt,
  } = useStore();

  const role = effectiveRole || activeRole;
  const canVerify = role === 'admin_vegen' || role === 'deposito_rene';
  const canApprove = role === 'admin_vegen' || role === 'gerencia_pablo';
  const canOrder = role === 'admin_vegen' || role === 'deposito_rene';

  const resolveDefaultTab = (): ComprasTab => {
    if (initialTab === 'verificacion' && canVerify) return 'verificacion';
    if (initialTab === 'aprobacion' && canApprove) return 'aprobacion';
    if (initialTab === 'ordenes' && canOrder) return 'ordenes';
    if (role === 'deposito_rene') return 'verificacion';
    if (role === 'gerencia_pablo') return 'aprobacion';
    return 'solicitud';
  };

  const [tab, setTab] = useState<ComprasTab>(resolveDefaultTab);
  const [banner, setBanner] = useState('');
  const [error, setError] = useState('');

  // Stage A: Solicitud state
  const actingRequester =
    accessMode === 'dispositivo_compartido' ? sharedEmployee : activeUser;
  const [reqSector, setReqSector] = useState<SectorId>(
    actingRequester && actingRequester.sectorId !== 'administracion' && actingRequester.sectorId !== 'deposito'
      ? actingRequester.sectorId
      : 'cocina'
  );
  const [prodSearch, setProdSearch] = useState('');
  const [cart, setCart] = useState<
    { productId: string; requestedQty: number; unit: string; requestNotes: string }[]
  >([]);
  const [generalNotes, setGeneralNotes] = useState('');
  const [showReviewReq, setShowReviewReq] = useState(false);

  // Stage B: René Physical Verification state
  const [selectedVerifyReqId, setSelectedVerifyReqId] = useState<string | null>(
    initialTab === 'verificacion' && initialRecordId ? initialRecordId : null
  );
  const [verifyInputs, setVerifyInputs] = useState<
    Record<string, { qty: string; notes: string }>
  >({});

  // Stage C: Pablo Decision state
  const [selectedApproveReqId, setSelectedApproveReqId] = useState<string | null>(
    initialTab === 'aprobacion' && initialRecordId ? initialRecordId : null
  );
  const [pabloInputs, setPabloInputs] = useState<
    Record<string, { qty: string; status: 'aprobado' | 'rechazado'; reason: string }>
  >({});
  const [pabloSummary, setPabloSummary] = useState('');

  // Stage D: Supplier Orders state
  const [orderSupplierChoice, setOrderSupplierChoice] = useState<Record<string, string>>({});
  const [shareOrder, setShareOrder] = useState<PurchaseOrder | null>(null);
  const [copiedMsg, setCopiedMsg] = useState(false);

  const sectorProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return state.products.filter((p) => {
      const matchSector = p.sectorIds.includes(reqSector);
      const matchQuery =
        !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      return (matchSector || Boolean(q)) && matchQuery;
    });
  }, [state.products, reqSector, prodSearch]);

  const addToCart = (productId: string) => {
    const prod = state.products.find((p) => p.id === productId);
    if (!prod) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        return prev.map((i) =>
          i.productId === productId ? { ...i, requestedQty: Number((i.requestedQty + 1).toFixed(2)) } : i
        );
      }
      return [...prev, { productId, requestedQty: 1, unit: prod.unit, requestNotes: '' }];
    });
  };

  const updateCartItem = (
    productId: string,
    patch: Partial<{ requestedQty: number; unit: string; requestNotes: string }>
  ) => {
    setCart((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, ...patch } : i))
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  };

  const handleSubmitRequest = () => {
    if (!actingRequester) return;
    setError('');
    const validItems = cart.filter((i) => i.requestedQty > 0);
    if (validItems.length === 0) {
      setError('Agregá al menos un producto con cantidad mayor a cero.');
      return;
    }
    const res = submitPurchaseRequest({
      sectorId: reqSector,
      requestedByEmployee: actingRequester,
      generalNotes,
      items: validItems,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setCart([]);
    setGeneralNotes('');
    setShowReviewReq(false);
    setBanner(
      `Solicitud ${res.request.code} enviada a la bandeja de verificación física de René.`
    );
  };

  // Pending queues
  const pendingVerification = state.purchaseRequests.filter(
    (r) => r.status === 'pendiente_verificacion'
  );
  const pendingApproval = state.purchaseRequests.filter(
    (r) => r.status === 'pendiente_aprobacion'
  );
  const approvedForOrders = state.purchaseRequests.filter((r) => r.status === 'aprobada');

  const openVerification = (req: PurchaseRequest) => {
    setBanner('');
    setError('');
    const init: Record<string, { qty: string; notes: string }> = {};
    req.items.forEach((it) => {
      init[it.id] = { qty: '', notes: '' };
    });
    setVerifyInputs(init);
    setSelectedVerifyReqId(req.id);
  };

  const handleConfirmVerification = (req: PurchaseRequest) => {
    setError('');
    const counts: { itemId: string; verifiedStockQty: number; notes?: string }[] = [];
    for (const item of req.items) {
      const raw = verifyInputs[item.id]?.qty;
      if (raw === undefined || raw.trim() === '' || Number.isNaN(Number(raw)) || Number(raw) < 0) {
        const prod = state.products.find((p) => p.id === item.productId);
        setError(`Ingresá la cantidad física contada para "${prod?.name || item.productId}".`);
        return;
      }
      counts.push({
        itemId: item.id,
        verifiedStockQty: Number(raw),
        notes: verifyInputs[item.id]?.notes,
      });
    }

    const res = submitPhysicalVerificationForRequest({
      requestId: req.id,
      counts,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSelectedVerifyReqId(null);
    setBanner(
      `Conteos físicos registrados en Inventarios y solicitud ${req.code} enviada a Pablo para decisión final.`
    );
  };

  const openApproval = (req: PurchaseRequest) => {
    setBanner('');
    setError('');
    const init: Record<string, { qty: string; status: 'aprobado' | 'rechazado'; reason: string }> =
      {};
    req.items.forEach((it) => {
      init[it.id] = {
        qty: String(it.requestedQty),
        status: 'aprobado',
        reason: '',
      };
    });
    setPabloInputs(init);
    setPabloSummary('');
    setSelectedApproveReqId(req.id);
  };

  const handleConfirmPabloDecision = (req: PurchaseRequest) => {
    setError('');
    const decisions = req.items.map((item) => {
      const inp = pabloInputs[item.id] || {
        qty: String(item.requestedQty),
        status: 'aprobado' as const,
        reason: '',
      };
      const numQty = Math.max(0, Number(inp.qty) || 0);
      return {
        itemId: item.id,
        approvedQty: inp.status === 'rechazado' ? 0 : numQty,
        decisionStatus: inp.status,
        reason: inp.reason,
      };
    });

    const res = submitPabloDecision({
      requestId: req.id,
      summaryNotes: pabloSummary,
      decisions,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSelectedApproveReqId(null);
    setBanner(
      `Decisión gerencial guardada para ${req.code}. René recibió notificación para emitir la orden al proveedor.`
    );
  };

  const handleGenerateOrder = (req: PurchaseRequest) => {
    setError('');
    const approvedItems = req.items.filter(
      (i) => i.decisionStatus === 'aprobado' && (i.approvedQty || 0) > 0
    );
    if (approvedItems.length === 0) {
      setError('No hay ítems aprobados con cantidad mayor a cero.');
      return;
    }
    const firstProd = state.products.find((p) => p.id === approvedItems[0].productId);
    const chosenSupplierId =
      orderSupplierChoice[req.id] || firstProd?.defaultSupplierId || state.suppliers[0].id;

    const res = createSupplierPurchaseOrder({
      requestId: req.id,
      supplierId: chosenSupplierId,
      productIds: approvedItems.map((i) => i.productId),
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setBanner(
      `Orden ${res.order.code} generada con las cantidades aprobadas por Pablo. Podés descargar el PDF o preparar el envío.`
    );
  };

  const todaySales = state.salesSnapshots[0];

  const rawTabs: { id: ComprasTab; label: string; count?: number; visible: boolean }[] = [
    { id: 'solicitud', label: 'Solicitar', visible: true },
    { id: 'verificacion', label: 'René', count: pendingVerification.length, visible: canVerify },
    { id: 'aprobacion', label: 'Pablo', count: pendingApproval.length, visible: canApprove },
    { id: 'ordenes', label: 'Órdenes', count: approvedForOrders.length, visible: canOrder },
  ];
  const tabsList = rawTabs.filter((t) => t.visible);

  const activeVerifyReq = selectedVerifyReqId
    ? state.purchaseRequests.find((r) => r.id === selectedVerifyReqId)
    : undefined;
  const activeApproveReq = selectedApproveReqId
    ? state.purchaseRequests.find((r) => r.id === selectedApproveReqId)
    : undefined;

  return (
    <div className="px-4 py-4 space-y-4">
      {/* Role-aware stage navigation */}
      <div
        className="grid gap-1 p-1 bg-amber-50 border border-amber-200/80 rounded-xl"
        style={{ gridTemplateColumns: `repeat(${tabsList.length}, minmax(0, 1fr))` }}
      >
        {tabsList.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              setError('');
              setBanner('');
            }}
            className={`min-h-[40px] px-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap truncate ${
              tab === t.id ? 'bg-amber-700 text-white shadow-xs' : 'text-amber-900/75'
            }`}
          >
            {t.label}
            {typeof t.count === 'number' && t.count > 0 ? ` (${t.count})` : ''}
          </button>
        ))}
      </div>

      {banner && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-start gap-2 text-xs text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
          <span>{banner}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-start gap-2 text-xs text-red-700">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* STAGE A: SOLICITUD DE SECTOR */}
      {tab === 'solicitud' && (
        <>
          {accessMode === 'dispositivo_compartido' && !sharedEmployee ? (
            <SharedDevicePinGate
              title="Solicitud de compras"
              subtitle="Identificate con tu PIN para registrar el pedido a nombre de tu sector."
              onIdentified={onIdentifiedSharedEmployee}
            />
          ) : showReviewReq ? (
            <div className="space-y-3.5">
              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">Revisar solicitud</h2>
                  <button
                    type="button"
                    onClick={() => setShowReviewReq(false)}
                    className="text-xs font-semibold text-slate-600"
                  >
                    Editar
                  </button>
                </div>
                <div className="text-xs text-slate-500">
                  Sector: <strong>{state.sectors.find((s) => s.id === reqSector)?.name}</strong> ·
                  Solicita: <strong>{actingRequester?.firstName} {actingRequester?.lastName}</strong>
                </div>

                <div className="divide-y divide-slate-100">
                  {cart.map((item) => {
                    const prod = state.products.find((p) => p.id === item.productId);
                    return (
                      <div key={item.productId} className="py-2.5 flex justify-between gap-2 text-xs">
                        <div>
                          <div className="font-semibold text-slate-900">{prod?.name}</div>
                          {item.requestNotes && (
                            <div className="text-[11px] text-slate-500">{item.requestNotes}</div>
                          )}
                        </div>
                        <div className="font-mono font-bold text-slate-900 shrink-0 tabular-nums">
                          {item.requestedQty} {item.unit}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Notas generales para depósito (opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={generalNotes}
                    onChange={(e) => setGeneralNotes(e.target.value)}
                    placeholder="Ej: Prioridad para servicio de esta noche..."
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleSubmitRequest}
                className="w-full min-h-[50px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                Enviar solicitud a René
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Sector solicitante</label>
                  <select
                    value={reqSector}
                    onChange={(e) => setReqSector(e.target.value as SectorId)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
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

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={prodSearch}
                    onChange={(e) => setProdSearch(e.target.value)}
                    placeholder="Buscar producto del catálogo..."
                    className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              {/* Catalog list */}
              <div className="space-y-2">
                {sectorProducts.map((prod) => {
                  const inCart = cart.find((c) => c.productId === prod.id);
                  return (
                    <div
                      key={prod.id}
                      className="bg-white border border-slate-200 rounded-xl p-3 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900">{prod.name}</div>
                          <div className="text-[11px] text-slate-500">
                            {prod.category} · Unidad: {prod.unit}
                          </div>
                        </div>
                        {!inCart ? (
                          <button
                            type="button"
                            onClick={() => addToCart(prod.id)}
                            className="min-h-[38px] px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Agregar
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => removeFromCart(prod.id)}
                            aria-label="Quitar producto"
                            className="min-h-[36px] min-w-[36px] rounded-lg text-red-600 hover:bg-red-50 inline-flex items-center justify-center shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {inCart && (
                        <div className="pt-2 border-t border-slate-100 space-y-2">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                updateCartItem(prod.id, {
                                  requestedQty: Math.max(0.5, Number((inCart.requestedQty - 1).toFixed(2))),
                                })
                              }
                              className="min-h-[42px] min-w-[42px] rounded-xl border border-slate-200 bg-slate-50 inline-flex items-center justify-center"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <input
                              type="number"
                              step="0.5"
                              min="0.1"
                              inputMode="decimal"
                              value={inCart.requestedQty}
                              onChange={(e) =>
                                updateCartItem(prod.id, {
                                  requestedQty: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="flex-1 min-h-[42px] px-3 rounded-xl border border-slate-200 text-center font-mono text-base font-bold tabular-nums"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateCartItem(prod.id, {
                                  requestedQty: Number((inCart.requestedQty + 1).toFixed(2)),
                                })
                              }
                              className="min-h-[42px] min-w-[42px] rounded-xl border border-slate-200 bg-slate-50 inline-flex items-center justify-center"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                            <span className="text-xs font-medium text-slate-600 w-16 text-right truncate">
                              {inCart.unit}
                            </span>
                          </div>
                          <input
                            type="text"
                            value={inCart.requestNotes}
                            onChange={(e) =>
                              updateCartItem(prod.id, { requestNotes: e.target.value })
                            }
                            placeholder="Nota de uso (ej: para parrilla noche)..."
                            className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-200 text-xs"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowReviewReq(true)}
                  className="w-full min-h-[50px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2 sticky bottom-2 shadow-md"
                >
                  <ShoppingCart className="w-4 h-4" />
                  Revisar solicitud ({cart.length} {cart.length === 1 ? 'ítem' : 'ítems'})
                </button>
              )}
            </div>
          )}
        </>
      )}

      {/* STAGE B: RENÉ — VERIFICACIÓN FÍSICA DE INVENTARIO (SOLO CONTEO, SIN DECIDIR COMPRA) */}
      {tab === 'verificacion' && (
        <div className="space-y-3">
          {activeVerifyReq ? (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-mono text-slate-500">{activeVerifyReq.code}</div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Verificación física —{' '}
                    {state.sectors.find((s) => s.id === activeVerifyReq.sectorId)?.shortName}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedVerifyReqId(null)}
                  className="text-xs font-semibold text-slate-600"
                >
                  Volver
                </button>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700 leading-relaxed">
                Registrá únicamente la <strong>cantidad física observada</strong> en cámara/depósito. Cada conteo genera un registro en Inventarios y pasa la solicitud a Pablo para decidir la compra final.
              </div>

              {activeVerifyReq.items.map((item) => {
                const prod = state.products.find((p) => p.id === item.productId);
                const loc = state.storageLocations.find((l) => l.id === prod?.storageLocationId);
                const val = verifyInputs[item.id] || { qty: '', notes: '' };
                return (
                  <div
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900">{prod?.name}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Ubicación: {loc?.name || 'Depósito'} · Último conteo:{' '}
                        {prod?.lastPhysicalCountAt
                          ? new Date(prod.lastPhysicalCountAt).toLocaleDateString('es-AR')
                          : 'Sin registro'}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-xs bg-slate-50 rounded-xl p-2.5 text-center">
                      <div>
                        <div className="text-[10px] text-slate-500">Solicitado</div>
                        <div className="font-mono font-bold text-slate-900 tabular-nums">
                          {item.requestedQty} {item.unit}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Stock sistema</div>
                        <div className="font-mono font-bold text-slate-900 tabular-nums">
                          {prod?.recordedStock ?? 0} {item.unit}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Mín / Máx</div>
                        <div className="font-mono font-semibold text-slate-700 tabular-nums">
                          {prod?.minStock ?? 0} / {prod?.maxStock ?? 0}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-800">
                        Cantidad física observada ({item.unit}) *
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        inputMode="decimal"
                        value={val.qty}
                        onChange={(e) =>
                          setVerifyInputs((prev) => ({
                            ...prev,
                            [item.id]: { ...val, qty: e.target.value },
                          }))
                        }
                        placeholder={`Ej: 0 o 3 (${item.unit})`}
                        className="w-full min-h-[48px] px-3 rounded-xl border border-slate-300 text-lg font-mono font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>

                    <input
                      type="text"
                      value={val.notes}
                      onChange={(e) =>
                        setVerifyInputs((prev) => ({
                          ...prev,
                          [item.id]: { ...val, notes: e.target.value },
                        }))
                      }
                      placeholder="Observación de conteo (opcional)..."
                      className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => handleConfirmVerification(activeVerifyReq)}
                className="w-full min-h-[50px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                Guardar conteos y enviar a Pablo
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="text-xs text-slate-600 px-1">
                Bandeja de René — Solicitudes pendientes de verificación física de stock.
              </div>
              {pendingVerification.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-1.5">
                  <ClipboardList className="w-6 h-6 text-slate-300 mx-auto" />
                  <p className="text-xs font-semibold text-slate-700">
                    Sin solicitudes pendientes de verificación física
                  </p>
                </div>
              ) : (
                pendingVerification.map((req) => {
                  const sec = state.sectors.find((s) => s.id === req.sectorId);
                  return (
                    <button
                      key={req.id}
                      type="button"
                      onClick={() => openVerification(req)}
                      className="w-full text-left bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-4 space-y-2 transition-colors"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-bold text-slate-900">{req.code}</span>
                        <span className="text-amber-700 font-semibold">Pendiente conteo</span>
                      </div>
                      <div className="text-xs text-slate-700 font-semibold">
                        {sec?.name} · Solicitó {req.requestedByName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {req.items
                          .map((i) => {
                            const p = state.products.find((x) => x.id === i.productId);
                            return `${p?.name || i.productId} (${i.requestedQty} ${i.unit})`;
                          })
                          .join(' · ')}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}

      {/* STAGE C: PABLO — DECISIÓN FINAL DE COMPRA */}
      {tab === 'aprobacion' && (
        <div className="space-y-3">
          {todaySales && (
            <div className="bg-white border border-slate-200 rounded-xl p-3 text-xs space-y-1">
              <div className="font-semibold text-blue-700">
                Contexto de demanda y reservas (Salón 250 cubiertos)
              </div>
              <div className="text-slate-600 leading-snug">
                Cubiertos servidos hoy: <strong className="font-mono">{todaySales.coversServed}</strong> ·
                Reservas mañana: <strong className="font-mono">{todaySales.reservationsTomorrow}</strong>.{' '}
                {todaySales.topDemandNotes}
              </div>
            </div>
          )}

          {activeApproveReq ? (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-mono text-slate-500">{activeApproveReq.code}</div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Decisión final de Pablo —{' '}
                    {state.sectors.find((s) => s.id === activeApproveReq.sectorId)?.shortName}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedApproveReqId(null)}
                  className="text-xs font-semibold text-slate-600"
                >
                  Volver
                </button>
              </div>

              {activeApproveReq.items.map((item) => {
                const prod = state.products.find((p) => p.id === item.productId);
                const dec = pabloInputs[item.id] || {
                  qty: String(item.requestedQty),
                  status: 'aprobado' as const,
                  reason: '',
                };
                const verified = item.verifiedStockQty ?? prod?.recordedStock ?? 0;
                const belowMin = prod ? verified < prod.minStock : false;
                const enoughStock = prod ? verified >= prod.minStock && verified >= item.requestedQty : false;

                return (
                  <div
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-sm font-bold text-slate-900">{prod?.name}</div>
                      <span className="text-[11px] font-mono text-slate-500 shrink-0">
                        {item.unit}
                      </span>
                    </div>

                    {/* Exact Addendum comparison matrix */}
                    <div className="grid grid-cols-4 gap-1.5 bg-slate-50 border border-slate-100 rounded-xl p-2.5 text-center text-xs">
                      <div>
                        <div className="text-[10px] text-slate-500">Solicitado</div>
                        <div className="font-mono font-bold text-slate-900 tabular-nums">
                          {item.requestedQty}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Verif. físico</div>
                        <div
                          className={`font-mono font-bold tabular-nums ${
                            verified === 0
                              ? 'text-red-700'
                              : belowMin
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {verified}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Mínimo</div>
                        <div className="font-mono text-slate-700 tabular-nums">
                          {prod?.minStock ?? 0}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Máximo</div>
                        <div className="font-mono text-slate-700 tabular-nums">
                          {prod?.maxStock ?? 0}
                        </div>
                      </div>
                    </div>

                    {belowMin && (
                      <div className="text-[11px] text-amber-700 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Stock físico ({verified}) por debajo del mínimo ({prod?.minStock}). La cantidad final queda a tu criterio.
                        </span>
                      </div>
                    )}

                    {enoughStock && (
                      <div className="text-[11px] text-blue-700">
                        Nota informativa: el stock físico ({verified} {item.unit}) supera lo solicitado ({item.requestedQty}). Podés aprobar 0 o rechazar este ítem.
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setPabloInputs((prev) => ({
                            ...prev,
                            [item.id]: { ...dec, status: 'aprobado' },
                          }))
                        }
                        className={`min-h-[40px] rounded-xl text-xs font-semibold border transition-colors ${
                          dec.status === 'aprobado'
                            ? 'bg-emerald-700 border-emerald-700 text-white'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        Aprobar cantidad
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPabloInputs((prev) => ({
                            ...prev,
                            [item.id]: { ...dec, status: 'rechazado', qty: '0' },
                          }))
                        }
                        className={`min-h-[40px] rounded-xl text-xs font-semibold border transition-colors ${
                          dec.status === 'rechazado'
                            ? 'bg-red-700 border-red-700 text-white'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        Rechazar / No comprar
                      </button>
                    </div>

                    {dec.status === 'aprobado' && (
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-800">
                          Cantidad final a comprar ({item.unit})
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          inputMode="decimal"
                          value={dec.qty}
                          onChange={(e) =>
                            setPabloInputs((prev) => ({
                              ...prev,
                              [item.id]: { ...dec, qty: e.target.value },
                            }))
                          }
                          className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-lg font-mono font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </div>
                    )}

                    <input
                      type="text"
                      value={dec.reason}
                      onChange={(e) =>
                        setPabloInputs((prev) => ({
                          ...prev,
                          [item.id]: { ...dec, reason: e.target.value },
                        }))
                      }
                      placeholder="Justificación de decisión (ej: hay stock suficiente / alta demanda fin de semana)..."
                      className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                );
              })}

              <textarea
                rows={2}
                value={pabloSummary}
                onChange={(e) => setPabloSummary(e.target.value)}
                placeholder="Comentario general de aprobación (opcional)..."
                className="w-full p-3 rounded-xl border border-slate-200 bg-white text-xs"
              />

              <button
                type="button"
                onClick={() => handleConfirmPabloDecision(activeApproveReq)}
                className="w-full min-h-[50px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                Confirmar decisión gerencial
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="text-xs text-slate-600 px-1">
                Bandeja de Pablo — Solicitudes ya verificadas físicamente por René.
              </div>
              {pendingApproval.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-xs text-slate-500">
                  No hay solicitudes pendientes de aprobación.
                </div>
              ) : (
                pendingApproval.map((req) => (
                  <button
                    key={req.id}
                    type="button"
                    onClick={() => openApproval(req)}
                    className="w-full text-left bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-4 space-y-2 transition-colors"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-slate-900">{req.code}</span>
                      <span className="text-amber-700 font-semibold">Pendiente Pablo</span>
                    </div>
                    <div className="text-xs font-semibold text-slate-800">
                      {state.sectors.find((s) => s.id === req.sectorId)?.name} · Verificó{' '}
                      {req.verifiedByName}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {req.items
                        .map((i) => {
                          const p = state.products.find((x) => x.id === i.productId);
                          return `${p?.name}: sol. ${i.requestedQty} / físico ${i.verifiedStockQty ?? '-'}`;
                        })
                        .join(' · ')}
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* STAGE D: RENÉ — ÓRDENES A PROVEEDORES, PDF Y COMPARTIR */}
      {tab === 'ordenes' && (
        <div className="space-y-4">
          {/* Approved requests awaiting PO generation */}
          {approvedForOrders.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-800 px-1">
                Aprobadas por Pablo — Listas para emitir Orden de Compra
              </h3>
              {approvedForOrders.map((req) => {
                const approvedItems = req.items.filter(
                  (i) => i.decisionStatus === 'aprobado' && (i.approvedQty || 0) > 0
                );
                const defaultSupId =
                  state.products.find((p) => p.id === approvedItems[0]?.productId)
                    ?.defaultSupplierId || state.suppliers[0].id;
                const chosenSup = orderSupplierChoice[req.id] || defaultSupId;

                return (
                  <div
                    key={req.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-slate-900">{req.code}</span>
                      <span className="text-emerald-700 font-semibold">
                        Aprobada por {req.decidedByName}
                      </span>
                    </div>

                    <div className="divide-y divide-slate-100 text-xs">
                      {req.items.map((it) => {
                        const prod = state.products.find((p) => p.id === it.productId);
                        const qty = it.approvedQty || 0;
                        return (
                          <div key={it.id} className="py-1.5 flex justify-between gap-2">
                            <span className={qty === 0 ? 'text-slate-400 line-through' : 'text-slate-900 font-medium'}>
                              {prod?.name}
                            </span>
                            <span className="font-mono tabular-nums font-bold shrink-0">
                              {qty} {it.unit}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">
                        Proveedor para la orden
                      </label>
                      <select
                        value={chosenSup}
                        onChange={(e) =>
                          setOrderSupplierChoice((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium"
                      >
                        {state.suppliers.map((sup) => (
                          <option key={sup.id} value={sup.id}>
                            {sup.name} ({sup.contactName})
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleGenerateOrder(req)}
                      className="w-full min-h-[46px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
                    >
                      Generar Orden de Compra ({approvedItems.length} ítems aprobados)
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Share / Dispatch drawer for an order */}
          {shareOrder && (
            <div className="bg-white border border-slate-300 rounded-2xl p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Compartir {shareOrder.code}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setShareOrder(null);
                    setCopiedMsg(false);
                  }}
                  className="text-xs text-slate-500"
                >
                  Cerrar
                </button>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                El mensaje incluye exclusivamente las cantidades aprobadas por {shareOrder.approvedByName}. El sistema no marca el envío como entregado hasta que confirmes el despacho manual.
              </p>
              <pre className="whitespace-pre-wrap text-[11px] font-sans bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800">
                {buildSupplierShareMessage(shareOrder)}
              </pre>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={buildWhatsAppUrl(
                    shareOrder,
                    state.suppliers.find((s) => s.id === shareOrder.supplierId)
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <MessageSquare className="w-4 h-4" />
                  Abrir WhatsApp
                </a>
                <a
                  href={buildMailtoUrl(
                    shareOrder,
                    state.suppliers.find((s) => s.id === shareOrder.supplierId)
                  )}
                  className="min-h-[44px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Mail className="w-4 h-4" />
                  Abrir Email
                </a>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(buildSupplierShareMessage(shareOrder));
                    setCopiedMsg(true);
                  }}
                  className="min-h-[40px] px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedMsg ? 'Copiado' : 'Copiar texto'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    recordOrderDispatch(
                      shareOrder.id,
                      'whatsapp',
                      'Despacho confirmado manualmente por René tras preparar mensaje.'
                    );
                    setShareOrder(null);
                    setBanner(`Orden ${shareOrder.code} marcada manualmente como enviada.`);
                  }}
                  className="min-h-[40px] px-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                >
                  Confirmar envío manual
                </button>
              </div>
            </div>
          )}

          {/* Purchase Orders History */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-slate-800 px-1">
              Órdenes de compra emitidas ({state.purchaseOrders.length})
            </h3>
            {state.purchaseOrders.map((order) => {
              const supplier = state.suppliers.find((s) => s.id === order.supplierId);
              return (
                <div
                  key={order.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 font-mono">{order.code}</div>
                      <div className="text-xs font-semibold text-slate-700 truncate">
                        {order.supplierName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Origen: {order.sourceRequestIds.join(', ')} · Aprobó {order.approvedByName}
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-semibold shrink-0 ${
                        order.status === 'recibida_completa'
                          ? 'text-emerald-700'
                          : order.status === 'enviada_manualmente'
                          ? 'text-blue-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {order.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="bg-slate-50 rounded-xl p-2.5 space-y-1 text-xs">
                    {order.items.map((it) => (
                      <div key={it.productId} className="flex justify-between gap-2">
                        <span className="text-slate-800 truncate">{it.productName}</span>
                        <span className="font-mono font-bold text-slate-900 shrink-0 tabular-nums">
                          {it.approvedQty} {it.unit}
                        </span>
                      </div>
                    ))}
                    <div className="border-t border-slate-200 pt-1.5 mt-1.5 flex justify-between font-bold text-slate-900">
                      <span>Total estimado</span>
                      <span className="font-mono tabular-nums">
                        $ {order.totalEstimatedArs.toLocaleString('es-AR')}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        downloadPurchaseOrderPdf(order, supplier);
                        markOrderPdfGenerated(order.id);
                        setBanner(`PDF ${order.code} descargado con las cantidades aprobadas.`);
                      }}
                      className="min-h-[42px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Descargar PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShareOrder(order);
                        setCopiedMsg(false);
                      }}
                      className="min-h-[42px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-700" />
                      WhatsApp / Email
                    </button>
                  </div>

                  {order.status !== 'recibida_completa' && (
                    <button
                      type="button"
                      onClick={() => {
                        recordOrderGoodsReceipt(order.id);
                        setBanner(
                          `Recepción registrada para ${order.code}. Stock actualizado en Inventarios.`
                        );
                      }}
                      className="w-full min-h-[42px] px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <PackageCheck className="w-4 h-4" />
                      Registrar recepción de mercadería
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
