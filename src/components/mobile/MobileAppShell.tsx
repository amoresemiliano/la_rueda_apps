import React, { useState } from 'react';
import {
  ArrowLeft,
  History,
  LogOut,
  MonitorSmartphone,
  Smartphone,
  Tablet,
  UserCheck,
  Users,
} from 'lucide-react';
import { ROLE_LABELS } from '../../data/seedData';
import { useStore } from '../../data/store';
import { DeviceAccessMode, Employee, MobileAppId } from '../../types/domain';
import { BrandLogo } from '../BrandLogo';

export type PreviewViewport = '360' | '390' | '430' | '768';

interface MobileAppShellProps {
  appId: MobileAppId;
  appTitle: string;
  appSubtitle: string;
  accessMode: DeviceAccessMode;
  onAccessModeChange: (mode: DeviceAccessMode) => void;
  sharedEmployee: Employee | null;
  onClearSharedEmployee: () => void;
  onBackToGallery: () => void;
  children: React.ReactNode;
}

const VIEWPORT_WIDTHS: Record<PreviewViewport, string> = {
  '360': '360px',
  '390': '390px',
  '430': '430px',
  '768': '768px',
};

export const MobileAppShell: React.FC<MobileAppShellProps> = ({
  appTitle,
  appSubtitle,
  accessMode,
  onAccessModeChange,
  sharedEmployee,
  onClearSharedEmployee,
  onBackToGallery,
  children,
}) => {
  const { state, activeUser, activeRole, setActiveUserById } = useStore();
  const [viewport, setViewport] = useState<PreviewViewport>('390');
  const [showTracePanel, setShowTracePanel] = useState(true);

  const canSwitchDemoRole =
    activeRole === 'admin_vegen' ||
    activeRole === 'gerencia_pablo' ||
    activeUser.id === 'emp-admin';

  const currentActorLabel =
    accessMode === 'dispositivo_compartido'
      ? sharedEmployee
        ? `${sharedEmployee.firstName} ${sharedEmployee.lastName}`
        : 'Sin identificar'
      : `${activeUser.firstName} ${activeUser.lastName}`;

  const renderMobileInterior = () => (
    <div className="flex flex-col h-full bg-[#F8F9FA] text-slate-900 overflow-x-hidden">
      {/* Compact mobile sticky header (well within 15% sticky cap) */}
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-3 py-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBackToGallery}
              aria-label="Volver a Apps Operativas"
              className="min-h-[40px] min-w-[40px] -ml-1 inline-flex items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 active:bg-slate-200 transition-colors shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm font-bold text-slate-900 truncate leading-tight">
                {appTitle}
              </h1>
              <p className="text-[11px] text-slate-500 truncate leading-tight">
                {currentActorLabel} · {accessMode === 'dispositivo_compartido' ? 'Compartido' : 'Individual'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {accessMode === 'dispositivo_compartido' && sharedEmployee && (
              <button
                type="button"
                onClick={onClearSharedEmployee}
                title="Cerrar sesión en dispositivo compartido"
                className="min-h-[40px] px-2.5 rounded-xl text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                Salir
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Scrollable single-column body */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scroll pb-8">
        {children}
      </div>
    </div>
  );

  return (
    <div className="w-full">
      {/* REAL MOBILE (< md): Full-bleed native mobile view without miniature frame */}
      <div className="md:hidden fixed inset-0 z-40 flex flex-col bg-[#F8F9FA]">
        {renderMobileInterior()}
      </div>

      {/* DESKTOP & TABLET (>= md): Preview toolbar + Realistic Mobile Frame + Live Traceability */}
      <div className="hidden md:flex flex-col gap-5">
        {/* Preview control bar */}
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToGallery}
              className="min-h-[40px] px-3 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver a la galería
            </button>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 truncate">{appTitle}</div>
              <div className="text-xs text-slate-500 truncate">{appSubtitle}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Access mode toggle */}
            <div className="flex items-center p-1 bg-slate-100 rounded-lg" role="group" aria-label="Modo de dispositivo">
              <button
                type="button"
                onClick={() => onAccessModeChange('individual')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  accessMode === 'individual'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                Individual
              </button>
              <button
                type="button"
                onClick={() => onAccessModeChange('dispositivo_compartido')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  accessMode === 'dispositivo_compartido'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Compartido (PIN)
              </button>
            </div>

            {/* Viewport width selector */}
            <div className="flex items-center p-1 bg-slate-100 rounded-lg" role="group" aria-label="Ancho de vista previa">
              {(['360', '390', '430', '768'] as PreviewViewport[]).map((vp) => (
                <button
                  key={vp}
                  type="button"
                  onClick={() => setViewport(vp)}
                  className={`px-2.5 py-1.5 text-xs font-mono font-medium rounded-md inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                    viewport === vp
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {vp === '768' ? <Tablet className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
                  {vp}px
                </button>
              ))}
            </div>

            {/* Authorized Demo Persona Switcher */}
            {canSwitchDemoRole && (
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                <span className="sr-only">Usuario demo activo</span>
                <select
                  value={activeUser.id}
                  onChange={(e) => setActiveUserById(e.target.value)}
                  className="min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  {state.employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.firstName} {emp.lastName} — {ROLE_LABELS[emp.roleId]}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <button
              type="button"
              onClick={() => setShowTracePanel((v) => !v)}
              className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                showTracePanel
                  ? 'border-slate-300 bg-slate-100 text-slate-900'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              Trazabilidad
            </button>
          </div>
        </div>

        {/* Desktop stage: Realistic narrow mobile device preview + Live shared Hub traceability */}
        <div className="flex flex-col xl:flex-row items-start justify-center gap-6">
          <div className="flex-1 flex justify-center w-full overflow-x-auto pb-2">
            <div
              style={{ width: VIEWPORT_WIDTHS[viewport], maxWidth: '100%' }}
              className="shrink-0 rounded-[28px] border-[6px] border-slate-900 bg-slate-900 shadow-lg overflow-hidden transition-all duration-200"
            >
              {/* Subtle device top bar */}
              <div className="bg-slate-900 text-slate-300 px-4 py-1.5 flex items-center justify-between text-[10px] font-mono tabular-nums">
                <span>La Rueda 1975 · Móvil</span>
                <span>{viewport}px</span>
              </div>
              <div className="h-[690px] bg-[#F8F9FA] overflow-hidden rounded-b-[22px]">
                {renderMobileInterior()}
              </div>
            </div>
          </div>

          {/* Right companion panel on desktop: Shared Records & Traceability */}
          {showTracePanel && viewport !== '768' && (
            <aside className="w-full xl:w-80 shrink-0 bg-white border border-slate-200 rounded-xl p-4 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <BrandLogo compact />
                <MonitorSmartphone className="w-4 h-4 text-slate-400" />
              </div>

              <div className="space-y-1">
                <h3 className="text-xs font-bold text-slate-900">Datos compartidos en tiempo real</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Cada registro creado en esta vista móvil impacta de inmediato en Personal, Organización, Gestión y Analítica.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="text-slate-500">Legajos activos</div>
                  <div className="text-lg font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                    {state.employees.length}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="text-slate-500">Turnos dotación</div>
                  <div className="text-lg font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                    {state.shiftAssignments.filter((s) => s.active).length}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="text-slate-500">Solicitudes compra</div>
                  <div className="text-lg font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                    {state.purchaseRequests.length}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="text-slate-500">Conteos físicos</div>
                  <div className="text-lg font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                    {state.inventoryCounts.length}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-slate-700">Últimos eventos trazables</h4>
                <div className="space-y-2 max-h-[340px] overflow-y-auto custom-scroll pr-1">
                  {state.traceabilityLog.slice(0, 8).map((ev) => (
                    <div
                      key={ev.id}
                      className="text-xs border-b border-slate-100 pb-2 last:border-b-0"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-slate-800">{ev.module}</span>
                        <span className="font-mono text-slate-400 tabular-nums">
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
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
};
