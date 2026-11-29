import React, { useEffect, useState } from 'react';
import {
  Boxes,
  CalendarClock,
  ClipboardCheck,
  Clock,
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
  onNavigate,
}) => {
  const { state, activeUser } = useStore();
  const [screenEmployeeMap, setScreenEmployeeMap] = useState<
    Partial<Record<MobileAppId, Employee>>
  >({});

  // Scroll cleanly into view when navigated via deep-link from Inicio, Organización, Gestión, Personal or Alertas
  useEffect(() => {
    const targetApp = deepLinkContext?.app || activeAppId;
    if (!targetApp) return;

    const timer = window.setTimeout(() => {
      const el = document.getElementById(`phone-app-${targetApp}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [activeAppId, deepLinkContext]);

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
    const isDeepLinked = (deepLinkContext?.app || activeAppId) === screenId;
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
        {SCREEN_ORDER.map((screenId) => {
          const isHighlighted = (deepLinkContext?.app || activeAppId) === screenId;
          return (
            <EmbeddedPhonePreview
              key={screenId}
              id={screenId}
              identity={identities[screenId]}
              isHighlighted={isHighlighted}
            >
              {renderEmbeddedScreenContent(screenId)}
            </EmbeddedPhonePreview>
          );
        })}
      </div>
    </div>
  );
};
