import React, { useState } from 'react';
import {
  ArrowLeft,
  Boxes,
  CalendarClock,
  ClipboardCheck,
  Clock,
  LayoutGrid,
  Scale,
  ShoppingBag,
  UserPlus,
} from 'lucide-react';
import { useStore } from '../../data/store';
import { DeepLinkTarget, Employee, MobileAppId } from '../../types/domain';
import { AppVisualIdentity, EmbeddedPhonePreview } from './EmbeddedPhonePreview';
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
  onBack?: () => void;
  returnLabel?: string;
}

const SCREEN_ORDER: MobileAppId[] = [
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
  onOpenApp,
  onNavigate,
  onBack,
  returnLabel,
}) => {
  const { state, activeUser } = useStore();
  const [screenEmployeeMap, setScreenEmployeeMap] = useState<
    Partial<Record<MobileAppId, Employee>>
  >({});

  const focusedAppId: MobileAppId | null = deepLinkContext?.app || activeAppId || null;

  const resolveDemoEmployeeForScreen = (screenId: MobileAppId): Employee => {
    if (screenEmployeeMap[screenId]) return screenEmployeeMap[screenId]!;
    if (
      (screenId === 'fichaje' || screenId === 'checklists') &&
      activeUser.roleId === 'admin_vegen'
    ) {
      return state.employees.find((e) => e.id === 'emp-lucia') || activeUser;
    }
    return activeUser;
  };

  const identities: Record<MobileAppId, AppVisualIdentity> = {
    alta_personal: {
      areaLabel: 'RRHH',
      title: 'Alta de personal',
      description: 'Incorporación guiada de legajos y asignación inicial.',
      icon: UserPlus,
      accentText: 'text-teal-700',
      accentSurface: 'bg-teal-50',
      topAccentBar: 'bg-teal-700',
    },
    dotacion: {
      areaLabel: 'Planificación',
      title: 'Planificación de dotación',
      description: 'Turnos recurrentes, nocturnos y cobertura semanal.',
      icon: CalendarClock,
      accentText: 'text-indigo-700',
      accentSurface: 'bg-indigo-50',
      topAccentBar: 'bg-indigo-700',
    },
    fichaje: {
      areaLabel: 'Operación',
      title: 'Registro de turno',
      description: 'Entrada, salida y verificación de asistencia.',
      icon: Clock,
      accentText: 'text-emerald-700',
      accentSurface: 'bg-emerald-50',
      topAccentBar: 'bg-emerald-700',
    },
    checklists: {
      areaLabel: 'Procedimientos',
      title: 'Procedimientos',
      description: 'Controles diarios de apertura, servicio y cierre.',
      icon: ClipboardCheck,
      accentText: 'text-slate-700',
      accentSurface: 'bg-slate-100',
      topAccentBar: 'bg-slate-800',
    },
    compras: {
      areaLabel: 'Compras',
      title: 'Solicitudes de compra',
      description: 'Solicitud, conteo físico, aprobación y orden PDF.',
      icon: ShoppingBag,
      accentText: 'text-amber-700',
      accentSurface: 'bg-amber-50',
      topAccentBar: 'bg-amber-600',
    },
    inventarios: {
      areaLabel: 'Depósito',
      title: 'Stock e inventarios',
      description: 'Conteos físicos por ubicación y conciliación.',
      icon: Boxes,
      accentText: 'text-blue-700',
      accentSurface: 'bg-blue-50',
      topAccentBar: 'bg-blue-700',
    },
    mermas: {
      areaLabel: 'Trazabilidad',
      title: 'Mermas y desperdicios',
      description: 'Registro trazable de mermas de proceso y pérdidas.',
      icon: Scale,
      accentText: 'text-orange-700',
      accentSurface: 'bg-orange-50',
      topAccentBar: 'bg-orange-700',
    },
  };

  const renderEmbeddedScreenContent = (screenId: MobileAppId) => {
    const isDeepLinked = focusedAppId === screenId;
    const resolvedEmployee = resolveDemoEmployeeForScreen(screenId);
    const keySuffix = isDeepLinked
      ? `${deepLinkContext?.mobileTab || ''}-${deepLinkContext?.recordId || ''}-${deepLinkContext?.employeeId || ''}`
      : 'default';

    switch (screenId) {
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
              setScreenEmployeeMap((prev) => ({ ...prev, fichaje: emp }))
            }
            onClearSharedEmployee={() =>
              setScreenEmployeeMap((prev) => {
                const next = { ...prev };
                delete next.fichaje;
                return next;
              })
            }
            initialTab={isDeepLinked ? deepLinkContext?.mobileTab : 'fichar'}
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
              setScreenEmployeeMap((prev) => ({ ...prev, checklists: emp }))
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
              setScreenEmployeeMap((prev) => ({ ...prev, compras: emp }))
            }
            initialTab={isDeepLinked ? deepLinkContext?.mobileTab : 'solicitud'}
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
              setScreenEmployeeMap((prev) => ({ ...prev, mermas: emp }))
            }
          />
        );
    }
  };

  // CONTEXTUAL SINGLE-SCREEN VIEW (when opened from Inicio, Organización, Gestión, Personal, or Alertas)
  if (focusedAppId) {
    const identity = identities[focusedAppId];
    const Icon = identity.icon;

    return (
      <div className="space-y-4">
        {/* Focused Navigation Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => (onBack ? onBack() : onOpenApp(null))}
              className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0"
            >
              <ArrowLeft className="w-4 h-4 text-slate-600" />
              <span>{returnLabel ? `Volver a ${returnLabel}` : 'Volver'}</span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 truncate">
                  {identity.title}
                </h1>
                <span className={`text-xs font-semibold shrink-0 ${identity.accentText}`}>
                  · {identity.areaLabel}
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate">{identity.description}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenApp(null)}
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Ver las 7 pantallas
          </button>
        </div>

        {/* Single Centered Screen: Framed on Desktop, Seamless Full-Width on Mobile */}
        <div className="sm:rounded-3xl sm:bg-[#F4F3F0] sm:border sm:border-slate-200/80 sm:px-6 sm:py-6 flex justify-center">
          <div className="w-full sm:max-w-[400px]">
            <div className="rounded-2xl sm:rounded-[34px] border border-slate-200 sm:border-[6px] sm:border-[#16191D] bg-[#16191D] sm:shadow-lg overflow-hidden">
              <div className="hidden sm:flex bg-[#16191D] py-1.5 items-center justify-center select-none">
                <div className="w-16 h-1.5 rounded-full bg-slate-700/80" />
              </div>

              <div className="min-h-[calc(100dvh-230px)] sm:min-h-[540px] sm:h-[min(650px,calc(100vh-205px))] bg-[#F8F9FA] rounded-2xl sm:rounded-[27px] overflow-hidden flex flex-col text-slate-900">
                <div className={`h-1 w-full shrink-0 ${identity.topAccentBar}`} />

                <header className="bg-white border-b border-slate-200 px-3.5 py-2.5 flex items-center gap-2.5 shrink-0">
                  <div
                    className={`w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 ${identity.accentSurface} ${identity.accentText}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="text-xs font-bold text-slate-900 truncate">
                    {identity.title}
                  </div>
                </header>

                <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scroll pb-4">
                  {renderEmbeddedScreenContent(focusedAppId)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // FULL 7-SCREEN GALLERY VIEW (Sidebar "Pantallas")
  return (
    <div className="space-y-6">
      <div className="space-y-1 border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Pantallas
        </h1>
        <p className="text-sm text-slate-600">
          Siete experiencias móviles especializadas.
        </p>
      </div>

      {/* 4 columns on wide desktop (row 1: 4 screens, row 2: 3 screens), adapting cleanly downward */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8 items-start">
        {SCREEN_ORDER.map((screenId) => (
          <EmbeddedPhonePreview
            key={screenId}
            id={screenId}
            identity={identities[screenId]}
          >
            {renderEmbeddedScreenContent(screenId)}
          </EmbeddedPhonePreview>
        ))}
      </div>
    </div>
  );
};
