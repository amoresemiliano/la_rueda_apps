import React, { useEffect, useState } from 'react';
import {
  Boxes,
  CalendarClock,
  ClipboardCheck,
  Clock,
  LayoutGrid,
  Scale,
  ShoppingBag,
  Smartphone,
  UserPlus,
} from 'lucide-react';
import { useStore } from '../../data/store';
import { DeepLinkTarget, Employee, MobileAppId } from '../../types/domain';
import { AppVisualIdentity, EmbeddedPhonePreview } from './EmbeddedPhonePreview';
import { UnifiedMobileAccess } from './UnifiedMobileAccess';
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

type GalleryViewMode = 'galeria_7_apps' | 'acceso_unificado';

const APP_ORDER: MobileAppId[] = [
  'alta_personal',
  'dotacion',
  'fichaje',
  'checklists',
  'compras',
  'inventarios',
  'mermas',
];

export const AppsOperativasView: React.FC<AppsOperativasViewProps> = ({
  activeAppId,
  deepLinkContext,
  onNavigate,
}) => {
  const { state, activeUser } = useStore();
  const [viewMode, setViewMode] = useState<GalleryViewMode>('galeria_7_apps');

  // Track unlocked state independently for each of the 7 embedded mobile apps in Tab A
  const [unlockedApps, setUnlockedApps] = useState<Record<MobileAppId, boolean>>({
    alta_personal: false,
    dotacion: false,
    fichaje: false,
    checklists: false,
    compras: false,
    inventarios: false,
    mermas: false,
  });

  // Track identified employee per app if user entered a specific employee demo PIN
  const [appEmployeeMap, setAppEmployeeMap] = useState<Partial<Record<MobileAppId, Employee>>>({});

  // When navigated via deep-link from Notifications or Hub buttons, focus that app in Tab A without merging tabs
  useEffect(() => {
    const targetApp = deepLinkContext?.app || activeAppId;
    if (!targetApp) return;

    setViewMode('galeria_7_apps');
    setUnlockedApps((prev) => ({ ...prev, [targetApp]: true }));
    setTimeout(() => {
      const el = document.getElementById(`phone-app-${targetApp}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 50);
  }, [activeAppId, deepLinkContext]);

  const resolveDemoEmployeeForApp = (appId: MobileAppId, pinEntered?: string): Employee => {
    if (pinEntered && pinEntered !== '0000') {
      const byPin = state.employees.find(
        (e) => e.demoPin === pinEntered && e.employmentStatus !== 'inactivo'
      );
      if (byPin) return byPin;
    }
    if (appEmployeeMap[appId]) return appEmployeeMap[appId]!;
    if (
      (appId === 'fichaje' || appId === 'checklists') &&
      activeUser.roleId === 'admin_vegen'
    ) {
      return state.employees.find((e) => e.id === 'emp-lucia') || activeUser;
    }
    return activeUser;
  };

  const handleUnlockApp = (appId: MobileAppId, pinEntered: string) => {
    const clean = pinEntered.trim();
    const matchedEmployee = state.employees.find(
      (e) => e.demoPin === clean && e.employmentStatus !== 'inactivo'
    );

    if (clean === '0000' || matchedEmployee) {
      if (matchedEmployee && clean !== '0000') {
        setAppEmployeeMap((prev) => ({ ...prev, [appId]: matchedEmployee }));
      }
      setUnlockedApps((prev) => ({ ...prev, [appId]: true }));
      return { ok: true };
    }

    return { ok: false, error: 'PIN no válido. Ingresá 0000.' };
  };

  const handleLockApp = (appId: MobileAppId) => {
    setUnlockedApps((prev) => ({ ...prev, [appId]: false }));
    setAppEmployeeMap((prev) => {
      const next = { ...prev };
      delete next[appId];
      return next;
    });
  };

  // Tab A identities: simplified copy, zero operational metrics on login screens
  const identities: Record<MobileAppId, AppVisualIdentity> = {
    alta_personal: {
      areaLabel: 'RRHH',
      title: 'Alta de personal',
      description: 'Incorporación guiada de nuevos colaboradores, contrato y asignación inicial.',
      openingTitle: 'Alta guiada de legajos',
      icon: UserPlus,
      accentBg: 'bg-teal-700',
      accentText: 'text-teal-700',
      accentSurface: 'bg-teal-50/70',
      accentBorder: 'border-teal-200/80',
      buttonBg: 'bg-teal-700 hover:bg-teal-800',
      focusRing: 'focus:ring-teal-600',
      topAccentBar: 'bg-teal-700',
      renderOpeningCue: () => (
        <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] text-teal-900">
          <div className="bg-white/90 border border-teal-200/70 rounded-lg py-1.5 font-semibold">
            1. Datos
          </div>
          <div className="bg-white/70 border border-teal-100 rounded-lg py-1.5 text-teal-800/80">
            2. Contrato
          </div>
          <div className="bg-white/70 border border-teal-100 rounded-lg py-1.5 text-teal-800/80">
            3. Sector
          </div>
          <div className="bg-white/70 border border-teal-100 rounded-lg py-1.5 text-teal-800/80">
            4. Alta
          </div>
        </div>
      ),
    },

    dotacion: {
      areaLabel: 'Planificación',
      title: 'Planificación de dotación',
      description: 'Asignación de turnos recurrentes, temporales, nocturnos y cobertura semanal.',
      openingTitle: 'Turnos y cobertura semanal',
      icon: CalendarClock,
      accentBg: 'bg-indigo-700',
      accentText: 'text-indigo-700',
      accentSurface: 'bg-indigo-50/70',
      accentBorder: 'border-indigo-200/80',
      buttonBg: 'bg-indigo-700 hover:bg-indigo-800',
      focusRing: 'focus:ring-indigo-600',
      topAccentBar: 'bg-indigo-700',
      renderOpeningCue: () => (
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-mono">
          {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d, idx) => (
            <div
              key={d}
              className={`rounded-md py-1 font-semibold ${
                idx < 5
                  ? 'bg-indigo-700/12 text-indigo-900 border border-indigo-200/70'
                  : 'bg-white/80 text-indigo-700/70 border border-indigo-100'
              }`}
            >
              {d}
            </div>
          ))}
        </div>
      ),
    },

    fichaje: {
      areaLabel: 'Operación',
      title: 'Registro de turno',
      description: 'Registro rápido de entrada y salida con verificación de supervisión.',
      openingTitle: 'Entrada y salida de turno',
      icon: Clock,
      accentBg: 'bg-emerald-700',
      accentText: 'text-emerald-700',
      accentSurface: 'bg-emerald-50/80',
      accentBorder: 'border-emerald-200/80',
      buttonBg: 'bg-emerald-700 hover:bg-emerald-800',
      focusRing: 'focus:ring-emerald-600',
      topAccentBar: 'bg-emerald-700',
      renderOpeningCue: () => (
        <div className="grid grid-cols-2 gap-2 text-center text-[11px]">
          <div className="bg-white/95 border border-emerald-200/80 rounded-xl py-1.5 font-semibold text-emerald-800">
            Entrada
          </div>
          <div className="bg-white/85 border border-emerald-100 rounded-xl py-1.5 font-medium text-slate-700">
            Salida
          </div>
        </div>
      ),
    },

    checklists: {
      areaLabel: 'Procedimientos',
      title: 'Procedimientos',
      description: 'Ejecución diaria de controles de apertura, servicio y cierre según puesto.',
      openingTitle: 'Checklists asignados',
      icon: ClipboardCheck,
      accentBg: 'bg-slate-800',
      accentText: 'text-emerald-800',
      accentSurface: 'bg-slate-100/90',
      accentBorder: 'border-slate-300/80',
      buttonBg: 'bg-slate-900 hover:bg-slate-800',
      focusRing: 'focus:ring-emerald-700',
      topAccentBar: 'bg-slate-800',
      renderOpeningCue: () => (
        <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
          {['Apertura', 'Servicio', 'Cierre'].map((phase) => (
            <div
              key={phase}
              className="bg-white border border-slate-200 rounded-lg py-1.5 font-semibold text-slate-700"
            >
              {phase}
            </div>
          ))}
        </div>
      ),
    },

    compras: {
      areaLabel: 'Compras',
      title: 'Solicitudes de compra',
      description: 'Circuito móvil de solicitud, verificación física, aprobación y emisión de orden.',
      openingTitle: 'Abastecimiento y órdenes',
      icon: ShoppingBag,
      accentBg: 'bg-amber-700',
      accentText: 'text-amber-700',
      accentSurface: 'bg-amber-50/80',
      accentBorder: 'border-amber-200/80',
      buttonBg: 'bg-amber-700 hover:bg-amber-800',
      focusRing: 'focus:ring-amber-600',
      topAccentBar: 'bg-amber-600',
      renderOpeningCue: () => (
        <div className="grid grid-cols-4 gap-1 text-center text-[10px]">
          {['Solicitud', 'Verif.', 'Aprob.', 'Orden'].map((stage, i) => (
            <div
              key={stage}
              className={`rounded-lg py-1.5 border ${
                i === 0
                  ? 'bg-white border-amber-300 text-amber-900 font-semibold'
                  : 'bg-white/70 border-amber-100 text-amber-800/80'
              }`}
            >
              {stage}
            </div>
          ))}
        </div>
      ),
    },

    inventarios: {
      areaLabel: 'Depósito',
      title: 'Stock e inventarios',
      description: 'Conteos físicos por ubicación, control de stock y conciliación de desvíos.',
      openingTitle: 'Conteo físico y stock',
      icon: Boxes,
      accentBg: 'bg-blue-700',
      accentText: 'text-blue-700',
      accentSurface: 'bg-blue-50/80',
      accentBorder: 'border-blue-200/80',
      buttonBg: 'bg-blue-700 hover:bg-blue-800',
      focusRing: 'focus:ring-blue-600',
      topAccentBar: 'bg-blue-700',
      renderOpeningCue: () => (
        <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
          {['Conteo', 'Desvíos', 'Ajustes'].map((step) => (
            <div
              key={step}
              className="bg-white/95 border border-blue-200/70 rounded-lg py-1.5 font-semibold text-blue-900"
            >
              {step}
            </div>
          ))}
        </div>
      ),
    },

    mermas: {
      areaLabel: 'Trazabilidad',
      title: 'Mermas y desperdicios',
      description: 'Registro directo de mermas de proceso y desperdicios con impacto trazable.',
      openingTitle: 'Registro de pérdidas',
      icon: Scale,
      accentBg: 'bg-orange-700',
      accentText: 'text-orange-700',
      accentSurface: 'bg-orange-50/80',
      accentBorder: 'border-orange-200/80',
      buttonBg: 'bg-orange-700 hover:bg-orange-800',
      focusRing: 'focus:ring-orange-600',
      topAccentBar: 'bg-orange-700',
      renderOpeningCue: () => (
        <div className="grid grid-cols-2 gap-2 text-center text-[11px]">
          <div className="bg-white/95 border border-orange-200/80 rounded-xl py-1.5 font-semibold text-orange-900">
            Merma
          </div>
          <div className="bg-white/95 border border-red-200/80 rounded-xl py-1.5 font-semibold text-red-800">
            Desperdicio
          </div>
        </div>
      ),
    },
  };

  const renderEmbeddedAppContent = (appId: MobileAppId) => {
    const isDeepLinked = (deepLinkContext?.app || activeAppId) === appId;
    const resolvedEmployee = resolveDemoEmployeeForApp(appId);
    const keySuffix = isDeepLinked
      ? `${deepLinkContext?.mobileTab || ''}-${deepLinkContext?.recordId || ''}-${deepLinkContext?.employeeId || ''}`
      : 'default';

    switch (appId) {
      case 'alta_personal':
        return <AppAltaPersonal key={`alta-${keySuffix}`} onNavigate={onNavigate} />;
      case 'dotacion':
        return (
          <AppDotacion
            key={`dot-${keySuffix}`}
            preselectedEmployeeId={isDeepLinked ? deepLinkContext?.employeeId : undefined}
          />
        );
      case 'fichaje':
        return (
          <AppFichaje
            key={`fic-${keySuffix}-${resolvedEmployee.id}`}
            accessMode="dispositivo_compartido"
            sharedEmployee={resolvedEmployee}
            onIdentifiedSharedEmployee={(emp) =>
              setAppEmployeeMap((prev) => ({ ...prev, fichaje: emp }))
            }
            onClearSharedEmployee={() => handleLockApp('fichaje')}
            initialTab={isDeepLinked ? deepLinkContext?.mobileTab : undefined}
            onNavigate={onNavigate}
          />
        );
      case 'checklists':
        return (
          <AppChecklists
            key={`chk-${keySuffix}-${resolvedEmployee.id}`}
            accessMode="dispositivo_compartido"
            sharedEmployee={resolvedEmployee}
            onIdentifiedSharedEmployee={(emp) =>
              setAppEmployeeMap((prev) => ({ ...prev, checklists: emp }))
            }
            initialTab={isDeepLinked ? deepLinkContext?.mobileTab : undefined}
            initialRecordId={isDeepLinked ? deepLinkContext?.recordId : undefined}
          />
        );
      case 'compras':
        return (
          <AppCompras
            key={`cmp-${keySuffix}`}
            accessMode="individual"
            sharedEmployee={resolvedEmployee}
            onIdentifiedSharedEmployee={(emp) =>
              setAppEmployeeMap((prev) => ({ ...prev, compras: emp }))
            }
            initialTab={isDeepLinked ? deepLinkContext?.mobileTab : undefined}
            initialRecordId={isDeepLinked ? deepLinkContext?.recordId : undefined}
          />
        );
      case 'inventarios':
        return <AppInventarios key={`inv-${keySuffix}`} />;
      case 'mermas':
        return (
          <AppMermas
            key={`mer-${keySuffix}`}
            accessMode="individual"
            sharedEmployee={resolvedEmployee}
            onIdentifiedSharedEmployee={(emp) =>
              setAppEmployeeMap((prev) => ({ ...prev, mermas: emp }))
            }
          />
        );
    }
  };

  return (
    <div className="space-y-8">
      {/* Header + Two Independent UX Model Tabs */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1 max-w-2xl">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Apps Operativas
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {viewMode === 'galeria_7_apps'
              ? 'Galería visual de las siete aplicaciones móviles especializadas sobre los datos compartidos del Management Hub.'
              : 'Punto único de ingreso por PIN con registro automático de jornada y herramientas filtradas por rol y sector.'}
          </p>
        </div>

        {/* Two Clearly Labeled Tabs — Preserving Both Models Side by Side */}
        <div
          role="tablist"
          aria-label="Modelos de experiencia móvil"
          className="inline-flex items-center p-1 bg-slate-200/80 rounded-xl self-start md:self-auto shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'galeria_7_apps'}
            onClick={() => setViewMode('galeria_7_apps')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
              viewMode === 'galeria_7_apps'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Galería de 7 Apps
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'acceso_unificado'}
            onClick={() => setViewMode('acceso_unificado')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
              viewMode === 'acceso_unificado'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            Acceso Unificado
          </button>
        </div>
      </div>

      {/* TAB A — GALERÍA DE 7 APPS (Preserved & Visually Simplified) */}
      {viewMode === 'galeria_7_apps' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-12 items-start">
          {APP_ORDER.map((appId) => {
            const isHighlighted = (deepLinkContext?.app || activeAppId) === appId;
            return (
              <EmbeddedPhonePreview
                key={appId}
                id={appId}
                identity={identities[appId]}
                isUnlocked={unlockedApps[appId]}
                isHighlighted={isHighlighted}
                onUnlock={(pin) => handleUnlockApp(appId, pin)}
                onLock={() => handleLockApp(appId)}
              >
                {renderEmbeddedAppContent(appId)}
              </EmbeddedPhonePreview>
            );
          })}
        </div>
      )}

      {/* TAB B — ACCESO UNIFICADO (New Single-Entry Mobile Experience) */}
      {viewMode === 'acceso_unificado' && (
        <UnifiedMobileAccess onNavigate={onNavigate} />
      )}
    </div>
  );
};
