import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Boxes,
  CalendarClock,
  ClipboardCheck,
  Clock,
  Lock,
  Scale,
  ShoppingBag,
  UserPlus,
} from 'lucide-react';
import { ROLE_LABELS } from '../../data/seedData';
import { useStore } from '../../data/store';
import {
  DeepLinkTarget,
  DeviceAccessMode,
  Employee,
  MobileAppId,
} from '../../types/domain';
import { MobileAppShell } from './MobileAppShell';
import { AppAltaPersonal } from './apps/AppAltaPersonal';
import { AppChecklists } from './apps/AppChecklists';
import { AppCompras } from './apps/AppCompras';
import { AppDotacion } from './apps/AppDotacion';
import { AppFichaje } from './apps/AppFichaje';
import { AppInventarios } from './apps/AppInventarios';
import { AppMermas } from './apps/AppMermas';

interface AppsOperativasViewProps {
  activeAppId: MobileAppId | null;
  deepLinkContext: DeepLinkTarget | null;
  onOpenApp: (appId: MobileAppId | null, extra?: Partial<DeepLinkTarget>) => void;
  onNavigate: (target: DeepLinkTarget) => void;
}

interface AppCardDef {
  id: MobileAppId;
  title: string;
  description: string;
  intendedRole: string;
  icon: React.ComponentType<{ className?: string }>;
  iconTone: string;
  supportsSharedDevice: boolean;
}

const APP_CATALOG: AppCardDef[] = [
  {
    id: 'alta_personal',
    title: 'Alta de personal',
    description:
      'Registro guiado en 4 pasos de nuevos legajos, contratación y asignación a sector y supervisor.',
    intendedRole: 'RRHH · Ramiro',
    icon: UserPlus,
    iconTone: 'bg-emerald-50 text-emerald-700',
    supportsSharedDevice: false,
  },
  {
    id: 'dotacion',
    title: 'Dotación',
    description:
      'Programación de turnos recurrentes, temporales, nocturnos y vista semanal de cobertura por sector.',
    intendedRole: 'Dotación · Raquel',
    icon: CalendarClock,
    iconTone: 'bg-blue-50 text-blue-700',
    supportsSharedDevice: false,
  },
  {
    id: 'fichaje',
    title: 'Fichaje',
    description:
      'Ingreso y salida de turno con PIN demo en dispositivo compartido o individual, más verificación de supervisores.',
    intendedRole: 'Personal y Supervisores',
    icon: Clock,
    iconTone: 'bg-slate-100 text-slate-800',
    supportsSharedDevice: true,
  },
  {
    id: 'checklists',
    title: 'Checklists',
    description:
      'Ejecución diaria de procedimientos asignados por sector, puesto y turno, verificación y reasignación manual.',
    intendedRole: 'Personal y Supervisores',
    icon: ClipboardCheck,
    iconTone: 'bg-emerald-50 text-emerald-700',
    supportsSharedDevice: true,
  },
  {
    id: 'compras',
    title: 'Compras',
    description:
      'Solicitudes por sector, verificación física de René, decisión final de Pablo y órdenes por proveedor con PDF.',
    intendedRole: 'Sectores · René · Pablo',
    icon: ShoppingBag,
    iconTone: 'bg-amber-50 text-amber-700',
    supportsSharedDevice: true,
  },
  {
    id: 'inventarios',
    title: 'Inventarios',
    description:
      'Conteos físicos por ubicación, control de desvíos, conciliación autorizada e historial de movimientos.',
    intendedRole: 'Depósito · René',
    icon: Boxes,
    iconTone: 'bg-blue-50 text-blue-700',
    supportsSharedDevice: false,
  },
  {
    id: 'mermas',
    title: 'Mermas y desperdicios',
    description:
      'Carga rápida de mermas con cálculo de rendimiento y desperdicios con trazabilidad única de stock.',
    intendedRole: 'Personal operativo autorizado',
    icon: Scale,
    iconTone: 'bg-red-50 text-red-700',
    supportsSharedDevice: true,
  },
];

export const AppsOperativasView: React.FC<AppsOperativasViewProps> = ({
  activeAppId,
  deepLinkContext,
  onOpenApp,
  onNavigate,
}) => {
  const { state, activeUser, activeRole, canAccessApp } = useStore();
  const [accessMode, setAccessMode] = useState<DeviceAccessMode>('individual');
  const [sharedEmployee, setSharedEmployee] = useState<Employee | null>(null);

  // Default Fichaje to shared-device demo if opened by an operational role or Admin VEGEN,
  // while keeping user toggle freely controllable.
  useEffect(() => {
    if (!activeAppId) {
      setSharedEmployee(null);
      return;
    }
    const def = APP_CATALOG.find((a) => a.id === activeAppId);
    if (def && !def.supportsSharedDevice) {
      setAccessMode('individual');
      setSharedEmployee(null);
    }
  }, [activeAppId]);

  const getAppSummaryHint = (id: MobileAppId): string => {
    switch (id) {
      case 'alta_personal':
        return `${state.employees.length} legajos activos`;
      case 'dotacion':
        return `${state.shiftAssignments.filter((s) => s.active).length} turnos vigentes`;
      case 'fichaje': {
        const pending = state.attendanceRecords.filter(
          (r) => r.status === 'declarado_presente'
        ).length;
        return pending > 0 ? `${pending} pendiente de verificación` : 'Asistencia al día';
      }
      case 'checklists': {
        const pend = state.checklistExecutions.filter(
          (e) => e.completionStatus === 'enviado' && e.verificationStatus === 'pendiente'
        ).length;
        return pend > 0 ? `${pend} por verificar` : `${state.checklistTemplates.length} procedimientos`;
      }
      case 'compras': {
        const v = state.purchaseRequests.filter((r) => r.status === 'pendiente_verificacion').length;
        const a = state.purchaseRequests.filter((r) => r.status === 'pendiente_aprobacion').length;
        return `${v} por verificar · ${a} por aprobar`;
      }
      case 'inventarios': {
        const d = state.inventoryCounts.filter(
          (c) => c.reconciliationStatus === 'pendiente_ajuste'
        ).length;
        return d > 0 ? `${d} desvío pendiente` : `${state.products.length} productos`;
      }
      case 'mermas':
        return `${state.wasteLossRecords.length} registros trazados`;
    }
  };

  if (activeAppId) {
    const def = APP_CATALOG.find((a) => a.id === activeAppId)!;
    const allowed = canAccessApp(activeAppId);

    return (
      <MobileAppShell
        appId={activeAppId}
        appTitle={def.title}
        appSubtitle={def.intendedRole}
        accessMode={accessMode}
        onAccessModeChange={(mode) => {
          setAccessMode(mode);
          if (mode === 'individual') setSharedEmployee(null);
        }}
        sharedEmployee={sharedEmployee}
        onClearSharedEmployee={() => setSharedEmployee(null)}
        onBackToGallery={() => onOpenApp(null)}
      >
        {!allowed ? (
          <div className="px-4 py-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 inline-flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-slate-900">Acceso restringido por rol</h2>
            <p className="text-xs text-slate-600 leading-relaxed max-w-xs mx-auto">
              El perfil actual ({ROLE_LABELS[activeRole]}) no tiene permisos para operar{' '}
              <strong>{def.title}</strong>. Cambiá el rol demo si estás evaluando con Admin VEGEN.
            </p>
            <button
              type="button"
              onClick={() => onOpenApp(null)}
              className="min-h-[44px] px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold"
            >
              Volver a la galería
            </button>
          </div>
        ) : (
          <React.Fragment
            key={`${activeAppId}-${deepLinkContext?.mobileTab || ''}-${deepLinkContext?.recordId || ''}-${deepLinkContext?.employeeId || ''}`}
          >
            {activeAppId === 'alta_personal' && <AppAltaPersonal onNavigate={onNavigate} />}
            {activeAppId === 'dotacion' && (
              <AppDotacion preselectedEmployeeId={deepLinkContext?.employeeId} />
            )}
            {activeAppId === 'fichaje' && (
              <AppFichaje
                accessMode={accessMode}
                sharedEmployee={sharedEmployee}
                onIdentifiedSharedEmployee={setSharedEmployee}
                onClearSharedEmployee={() => setSharedEmployee(null)}
                initialTab={deepLinkContext?.mobileTab}
                onNavigate={onNavigate}
              />
            )}
            {activeAppId === 'checklists' && (
              <AppChecklists
                accessMode={accessMode}
                sharedEmployee={sharedEmployee}
                onIdentifiedSharedEmployee={setSharedEmployee}
                initialTab={deepLinkContext?.mobileTab}
                initialRecordId={deepLinkContext?.recordId}
              />
            )}
            {activeAppId === 'compras' && (
              <AppCompras
                accessMode={accessMode}
                sharedEmployee={sharedEmployee}
                onIdentifiedSharedEmployee={setSharedEmployee}
                initialTab={deepLinkContext?.mobileTab}
                initialRecordId={deepLinkContext?.recordId}
              />
            )}
            {activeAppId === 'inventarios' && <AppInventarios />}
            {activeAppId === 'mermas' && (
              <AppMermas
                accessMode={accessMode}
                sharedEmployee={sharedEmployee}
                onIdentifiedSharedEmployee={setSharedEmployee}
              />
            )}
          </React.Fragment>
        )}
      </MobileAppShell>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1 max-w-2xl">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Apps Operativas</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Siete experiencias móviles diseñadas para la operación diaria de La Rueda 1975 sobre la misma base de datos compartida del Management Hub.
          </p>
        </div>
        <div className="text-xs text-slate-500 whitespace-nowrap">
          Perfil activo:{' '}
          <strong className="text-slate-900">
            {activeUser.firstName} {activeUser.lastName}
          </strong>{' '}
          · {ROLE_LABELS[activeRole]}
        </div>
      </div>

      {/* 7-card gallery */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {APP_CATALOG.map((app) => {
          const Icon = app.icon;
          const allowed = canAccessApp(app.id);
          return (
            <article
              key={app.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-5 transition-colors hover:border-slate-300"
            >
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl inline-flex items-center justify-center shrink-0 ${app.iconTone}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="text-right text-xs text-slate-500">
                    <div>{app.intendedRole}</div>
                    <div className="font-mono text-[11px] text-slate-600 mt-0.5 tabular-nums">
                      {getAppSummaryHint(app.id)}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <h2 className="text-base font-bold text-slate-900">{app.title}</h2>
                  <p className="text-xs text-slate-600 leading-relaxed">{app.description}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500">
                  {app.supportsSharedDevice ? 'Individual o compartido (PIN)' : 'Acceso individual'}
                </span>
                {allowed ? (
                  <button
                    type="button"
                    onClick={() => onOpenApp(app.id)}
                    className="min-h-[42px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    Abrir app
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenApp(app.id)}
                    className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 text-slate-500 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Sin permiso
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
