import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Boxes,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  LogOut,
  Scale,
  ShoppingBag,
  UserPlus,
} from 'lucide-react';
import {
  formatShiftWeekdays,
  getTodayIso,
  WEEKDAY_LABELS,
} from '../../data/seedData';
import { APP_PERMISSIONS, useStore } from '../../data/store';
import {
  DeepLinkTarget,
  Employee,
  MobileAppId,
  RoleId,
} from '../../types/domain';
import { AppAltaPersonal } from './apps/AppAltaPersonal';
import { AppChecklists } from './apps/AppChecklists';
import { AppCompras } from './apps/AppCompras';
import { AppDotacion } from './apps/AppDotacion';
import { AppFichaje } from './apps/AppFichaje';
import { AppInventarios } from './apps/AppInventarios';
import { AppMermas } from './apps/AppMermas';

interface RoleBasedMobileAccessProps {
  onNavigate: (target: DeepLinkTarget) => void;
}

interface DemoIdentityOption {
  employeeId: string;
  dropdownLabel: string;
  roleTitle: string;
}

interface RoleToolConfig {
  id: MobileAppId;
  titleByRole: (role: RoleId, sectorShortName: string) => string;
  subtitleByRole: (role: RoleId, sectorShortName: string) => string;
  icon: React.ComponentType<{ className?: string }>;
  iconTone: string;
  defaultTabByRole?: (role: RoleId) => string | undefined;
}

const LA_RUEDA_LOGO_SRC = '/assets/aistudio/Logo-lr_185e152d.png';
const LA_RUEDA_BG_SRC = '/assets/aistudio/La-Rueda-1975-11-29-2026_04_52_PM_d87f1ab9.png';

const DEMO_IDENTITIES: DemoIdentityOption[] = [
  {
    employeeId: 'emp-admin',
    dropdownLabel: 'Admin VEGEN — Administrador',
    roleTitle: 'Administrador',
  },
  {
    employeeId: 'emp-pablo',
    dropdownLabel: 'Pablo Echeverría — Gerente general',
    roleTitle: 'Gerente general',
  },
  {
    employeeId: 'emp-ramiro',
    dropdownLabel: 'Ramiro Quiroga — Responsable de RRHH',
    roleTitle: 'Responsable de RRHH',
  },
  {
    employeeId: 'emp-raquel',
    dropdownLabel: 'Raquel Benítez — Coordinadora de dotación',
    roleTitle: 'Coordinadora de dotación',
  },
  {
    employeeId: 'emp-rene',
    dropdownLabel: 'René Alarcón — Encargado de depósito',
    roleTitle: 'Encargado de depósito',
  },
  {
    employeeId: 'emp-johnny',
    dropdownLabel: 'Johnny Salgado — Supervisor de salón',
    roleTitle: 'Supervisor de salón',
  },
  {
    employeeId: 'emp-lucia',
    dropdownLabel: 'Lucía Fernández — Ayudante de cocina',
    roleTitle: 'Ayudante de cocina',
  },
];

// Role-focused operational modules (strictly validated against APP_PERMISSIONS from store.tsx)
const ROLE_TOOL_SCOPE: Record<RoleId, MobileAppId[]> = {
  admin_vegen: [
    'fichaje',
    'dotacion',
    'alta_personal',
    'compras',
    'inventarios',
    'checklists',
    'mermas',
  ],
  gerencia_pablo: ['fichaje', 'compras', 'inventarios', 'mermas', 'dotacion'],
  rrhh_ramiro: ['fichaje', 'alta_personal'],
  dotacion_raquel: ['fichaje', 'dotacion'],
  deposito_rene: ['fichaje', 'compras', 'inventarios'],
  empleado_operativo: ['fichaje', 'checklists'],
  supervisor_sector: ['fichaje', 'checklists', 'compras', 'mermas'],
};

const TOOL_CATALOG: RoleToolConfig[] = [
  {
    id: 'fichaje',
    titleByRole: (role) =>
      role === 'supervisor_sector' ? 'Mi jornada y supervisión' : 'Fichaje / Mi jornada',
    subtitleByRole: (role, sector) =>
      role === 'supervisor_sector'
        ? `Tu turno y verificación en ${sector}`
        : role === 'admin_vegen' || role === 'gerencia_pablo'
        ? 'Asistencia y supervisión de turnos'
        : 'Entrada, salida y detalle de tu turno',
    icon: Clock,
    iconTone: 'bg-emerald-50 text-emerald-700',
    defaultTabByRole: (role) => (role === 'supervisor_sector' ? 'supervision' : 'fichar'),
  },
  {
    id: 'dotacion',
    titleByRole: () => 'Dotación',
    subtitleByRole: () => 'Turnos recurrentes y cobertura semanal',
    icon: CalendarClock,
    iconTone: 'bg-indigo-50 text-indigo-700',
  },
  {
    id: 'alta_personal',
    titleByRole: () => 'Alta de personal',
    subtitleByRole: () => 'Incorporación guiada y legajos',
    icon: UserPlus,
    iconTone: 'bg-teal-50 text-teal-700',
  },
  {
    id: 'checklists',
    titleByRole: (role, sector) =>
      role === 'empleado_operativo'
        ? `Checklist de ${sector.toLowerCase()}`
        : role === 'supervisor_sector'
        ? `Procedimientos de ${sector}`
        : 'Procedimientos',
    subtitleByRole: (role, sector) =>
      role === 'supervisor_sector'
        ? `Verificación diaria y asignación en ${sector}`
        : 'Controles de apertura, servicio y cierre',
    icon: ClipboardCheck,
    iconTone: 'bg-slate-100 text-slate-800',
  },
  {
    id: 'compras',
    titleByRole: (role) =>
      role === 'gerencia_pablo'
        ? 'Compras / Aprobación'
        : role === 'deposito_rene'
        ? 'Compras y pedidos'
        : 'Solicitudes de compra',
    subtitleByRole: (role) =>
      role === 'gerencia_pablo'
        ? 'Aprobación gerencial de cantidades'
        : role === 'deposito_rene'
        ? 'Verificación física y órdenes a proveedores'
        : 'Pedidos de reposición del sector',
    icon: ShoppingBag,
    iconTone: 'bg-amber-50 text-amber-700',
    defaultTabByRole: (role) =>
      role === 'gerencia_pablo'
        ? 'aprobacion'
        : role === 'deposito_rene'
        ? 'verificacion'
        : 'solicitud',
  },
  {
    id: 'inventarios',
    titleByRole: () => 'Inventarios',
    subtitleByRole: () => 'Conteos físicos y control de stock',
    icon: Boxes,
    iconTone: 'bg-blue-50 text-blue-700',
  },
  {
    id: 'mermas',
    titleByRole: () => 'Mermas y desperdicios',
    subtitleByRole: () => 'Registro trazable de mermas y pérdidas',
    icon: Scale,
    iconTone: 'bg-orange-50 text-orange-700',
  },
];

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const RoleBasedMobileAccess: React.FC<RoleBasedMobileAccessProps> = ({ onNavigate }) => {
  const { state, activeUser, activeRole, registerClockIn, registerClockOut } = useStore();

  const isAdminEvaluator = activeRole === 'admin_vegen';

  const [selectedEmpId, setSelectedEmpId] = useState<string>('emp-lucia');
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [identifiedEmpId, setIdentifiedEmpId] = useState<string | null>(null);
  const [activeToolId, setActiveToolId] = useState<MobileAppId | null>(null);
  const [activeToolContext, setActiveToolContext] = useState<{
    mobileTab?: string;
    recordId?: string;
    employeeId?: string;
  } | null>(null);
  const [transientFeedback, setTransientFeedback] = useState<string | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const [bgFailed, setBgFailed] = useState(false);

  const today = getTodayIso();
  const todayWeekday = new Date().getDay();

  // Auto-dismiss transient confirmation messages so they never clutter the home screen
  useEffect(() => {
    if (!transientFeedback) return;
    const timer = window.setTimeout(() => setTransientFeedback(null), 4000);
    return () => window.clearTimeout(timer);
  }, [transientFeedback]);

  const identifiedEmployee = useMemo(
    () => (identifiedEmpId ? state.employees.find((e) => e.id === identifiedEmpId) || null : null),
    [identifiedEmpId, state.employees]
  );

  const selectedIdentityMeta = useMemo(
    () => DEMO_IDENTITIES.find((item) => item.employeeId === (identifiedEmpId || selectedEmpId)),
    [identifiedEmpId, selectedEmpId]
  );

  // Only resolve an existing scheduled shift — never invent one
  const findShiftForEmployee = (empId: string) => {
    return (
      state.shiftAssignments.find(
        (s) => s.active && s.employeeId === empId && s.weekdays.includes(todayWeekday)
      ) || state.shiftAssignments.find((s) => s.active && s.employeeId === empId)
    );
  };

  const employeeActiveShifts = useMemo(() => {
    if (!identifiedEmployee) return [];
    return state.shiftAssignments.filter(
      (s) => s.active && s.employeeId === identifiedEmployee.id
    );
  }, [identifiedEmployee, state.shiftAssignments]);

  const currentShift = useMemo(
    () => (identifiedEmployee ? findShiftForEmployee(identifiedEmployee.id) : undefined),
    [identifiedEmployee, state.shiftAssignments, todayWeekday]
  );

  const shiftAppliesToday = Boolean(currentShift && currentShift.weekdays.includes(todayWeekday));

  const todayAttendance = useMemo(() => {
    if (!identifiedEmployee) return undefined;
    if (currentShift) {
      return state.attendanceRecords.find(
        (r) =>
          r.date === today &&
          r.employeeId === identifiedEmployee.id &&
          r.shiftAssignmentId === currentShift.id
      );
    }
    return state.attendanceRecords.find(
      (r) => r.date === today && r.employeeId === identifiedEmployee.id
    );
  }, [identifiedEmployee, currentShift, state.attendanceRecords, today]);

  const attendanceSummary = useMemo(() => {
    if (!currentShift && !todayAttendance) {
      return {
        entryTime: null as string | null,
        exitTime: null as string | null,
        statusLabel: 'Sin turno programado',
        statusTone: 'text-[#6B4F3B]',
      };
    }
    if (!todayAttendance || !todayAttendance.declaredEntryAt) {
      if (todayAttendance?.status === 'ausente') {
        return {
          entryTime: null,
          exitTime: null,
          statusLabel: 'Incidencia de asistencia',
          statusTone: 'text-red-700',
        };
      }
      return {
        entryTime: null,
        exitTime: null,
        statusLabel: 'Sin ingreso registrado',
        statusTone: 'text-[#6B4F3B]',
      };
    }

    const entryTime = formatTime(todayAttendance.declaredEntryAt);
    const exitTime = todayAttendance.declaredExitAt
      ? formatTime(todayAttendance.declaredExitAt)
      : null;

    if (todayAttendance.hasDiscrepancy || todayAttendance.status === 'corregido') {
      return {
        entryTime,
        exitTime,
        statusLabel: 'Incidencia de asistencia',
        statusTone: 'text-[#9A4E22]',
      };
    }
    if (exitTime) {
      return {
        entryTime,
        exitTime,
        statusLabel: 'Salida registrada',
        statusTone: 'text-[#27170F]',
      };
    }
    if (todayAttendance.status === 'verificado_presente') {
      return {
        entryTime,
        exitTime: null,
        statusLabel: 'Verificada',
        statusTone: 'text-emerald-800',
      };
    }
    return {
      entryTime,
      exitTime: null,
      statusLabel: 'Pendiente de verificación',
      statusTone: 'text-[#9A4E22]',
    };
  }, [currentShift, todayAttendance]);

  const authorizedTools = useMemo(() => {
    if (!identifiedEmployee) return [];
    const role = identifiedEmployee.roleId;
    const scopedIds = ROLE_TOOL_SCOPE[role] || ['fichaje'];

    return scopedIds
      .filter((id) => APP_PERMISSIONS[id].includes(role))
      .map((id) => TOOL_CATALOG.find((t) => t.id === id))
      .filter((t): t is RoleToolConfig => Boolean(t));
  }, [identifiedEmployee]);

  const handleLogout = () => {
    setIdentifiedEmpId(null);
    setActiveToolId(null);
    setActiveToolContext(null);
    setPin('');
    setPinError('');
    setTransientFeedback(null);
  };

  // Keep operational tool navigation strictly INSIDE the unified App session (never jump out to Pantallas)
  const handleInternalNavigate = (target: DeepLinkTarget) => {
    if (target.app && identifiedEmployee) {
      if (APP_PERMISSIONS[target.app].includes(identifiedEmployee.roleId)) {
        setActiveToolId(target.app);
        setActiveToolContext({
          mobileTab: target.mobileTab,
          recordId: target.recordId,
          employeeId: target.employeeId,
        });
      }
      return;
    }
    if (target.hubModule) {
      onNavigate(target);
    }
  };

  const handleIdentify = (enteredPin: string) => {
    setPinError('');
    setTransientFeedback(null);

    const clean = enteredPin.trim();
    if (clean.length < 4) {
      setPinError('Ingresá un PIN de 4 dígitos.');
      return;
    }

    let targetEmp: Employee | undefined;
    if (clean === '0000') {
      targetEmp = isAdminEvaluator
        ? state.employees.find((e) => e.id === selectedEmpId) || activeUser
        : activeUser;
    } else {
      targetEmp = state.employees.find(
        (e) => e.demoPin === clean && e.employmentStatus !== 'inactivo'
      );
    }

    if (!targetEmp) {
      setPinError('PIN inválido. Usá 0000.');
      return;
    }

    setIdentifiedEmpId(targetEmp.id);
    setActiveToolId(null);
    setActiveToolContext(null);
    setPin('');

    // Silent duplicate prevention: clock in only on first valid access for an active shift
    const shift = findShiftForEmployee(targetEmp.id);
    if (shift) {
      const existing = state.attendanceRecords.find(
        (r) =>
          r.date === today &&
          r.employeeId === targetEmp!.id &&
          r.shiftAssignmentId === shift.id
      );

      if (!existing?.declaredEntryAt) {
        registerClockIn({
          employeeId: targetEmp.id,
          shiftAssignmentId: shift.id,
          deviceContext: 'dispositivo_compartido',
          eventSource: 'App — PIN demo',
        });
      }
    }
  };

  const handleRegisterExit = () => {
    if (!identifiedEmployee || !todayAttendance) return;
    const res = registerClockOut({
      employeeId: identifiedEmployee.id,
      attendanceRecordId: todayAttendance.id,
    });
    if (res.ok && res.record.declaredExitAt) {
      setTransientFeedback(`Salida registrada (${formatTime(res.record.declaredExitAt)}).`);
    }
  };

  const activeSector = identifiedEmployee
    ? state.sectors.find((s) => s.id === identifiedEmployee.sectorId)
    : undefined;

  const activeToolMeta = activeToolId
    ? TOOL_CATALOG.find((t) => t.id === activeToolId)
    : undefined;

  const renderActiveTool = () => {
    if (!activeToolId || !identifiedEmployee) return null;
    const toolRole = identifiedEmployee.roleId;
    const ctxKey = `${activeToolId}-${activeToolContext?.mobileTab || ''}-${activeToolContext?.recordId || ''}-${activeToolContext?.employeeId || ''}`;

    switch (activeToolId) {
      case 'alta_personal':
        return <AppAltaPersonal key={ctxKey} onNavigate={handleInternalNavigate} />;
      case 'dotacion':
        return (
          <AppDotacion
            key={ctxKey}
            preselectedEmployeeId={activeToolContext?.employeeId}
          />
        );
      case 'fichaje':
        return (
          <AppFichaje
            key={ctxKey}
            accessMode="dispositivo_compartido"
            sharedEmployee={identifiedEmployee}
            onIdentifiedSharedEmployee={(emp) => setIdentifiedEmpId(emp.id)}
            onClearSharedEmployee={handleLogout}
            initialTab={activeToolContext?.mobileTab || activeToolMeta?.defaultTabByRole?.(toolRole)}
            effectiveRole={toolRole}
            onNavigate={handleInternalNavigate}
          />
        );
      case 'checklists':
        return (
          <AppChecklists
            key={ctxKey}
            accessMode="dispositivo_compartido"
            sharedEmployee={identifiedEmployee}
            onIdentifiedSharedEmployee={(emp) => setIdentifiedEmpId(emp.id)}
            initialTab={activeToolContext?.mobileTab}
            initialRecordId={activeToolContext?.recordId}
            effectiveRole={toolRole}
          />
        );
      case 'compras':
        return (
          <AppCompras
            key={ctxKey}
            accessMode="dispositivo_compartido"
            sharedEmployee={identifiedEmployee}
            onIdentifiedSharedEmployee={(emp) => setIdentifiedEmpId(emp.id)}
            initialTab={activeToolContext?.mobileTab || activeToolMeta?.defaultTabByRole?.(toolRole)}
            initialRecordId={activeToolContext?.recordId}
            effectiveRole={toolRole}
          />
        );
      case 'inventarios':
        return <AppInventarios key={ctxKey} effectiveRole={toolRole} />;
      case 'mermas':
        return (
          <AppMermas
            key={ctxKey}
            accessMode="dispositivo_compartido"
            sharedEmployee={identifiedEmployee}
            onIdentifiedSharedEmployee={(emp) => setIdentifiedEmpId(emp.id)}
          />
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Neutral Management Header */}
      <div className="space-y-0.5 max-w-2xl border-b border-slate-200 pb-3">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          App
        </h1>
        <p className="text-sm text-slate-600">
          Aplicación móvil única por PIN con herramientas habilitadas según rol y sector.
        </p>
      </div>

      {/* Neutral Outer Workspace on Desktop; Seamless Full-Width on Mobile */}
      <div className="sm:rounded-3xl sm:bg-[#F4F3F0] sm:border sm:border-slate-200/80 sm:px-6 sm:py-5">
        <div className="flex flex-col-reverse lg:flex-row items-center lg:items-start justify-center gap-5 lg:gap-8">
          {/* SMARTPHONE PREVIEW (Full-screen without outer frame on actual mobile; framed & viewport-fitted on desktop) */}
          <div className="w-full sm:max-w-[376px] shrink-0">
            <div className="rounded-2xl sm:rounded-[34px] border border-slate-200 sm:border-[6px] sm:border-[#1A1512] bg-[#1A1512] sm:shadow-lg overflow-hidden">
              {/* Hardware speaker bar only on tablet/desktop preview */}
              <div className="hidden sm:flex bg-[#1A1512] py-1.5 items-center justify-center select-none">
                <div className="w-16 h-1.5 rounded-full bg-[#3A2E28]" />
              </div>

              <div className="min-h-[calc(100dvh-220px)] sm:min-h-[500px] sm:h-[min(600px,calc(100vh-195px))] sm:max-h-[620px] rounded-2xl sm:rounded-[27px] overflow-hidden flex flex-col">
                {/* STATE 1: RESTAURANT-BRANDED MINIMAL PIN SCREEN (EXACTLY 5 ELEMENTS) */}
                {!identifiedEmployee ? (
                  <div className="relative flex-1 flex flex-col justify-center px-7 py-8 bg-[#27170F] text-[#F7F0E6] overflow-hidden">
                    {/* Restaurant-inspired dark wood / ember backdrop INSIDE the phone */}
                    <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
                      {!bgFailed && (
                        <img
                          src={LA_RUEDA_BG_SRC}
                          alt=""
                          aria-hidden="true"
                          referrerPolicy="no-referrer"
                          onError={() => setBgFailed(true)}
                          className="w-full h-full object-cover object-left scale-110 opacity-35 blur-[2px]"
                        />
                      )}
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(39, 23, 15, 0.86) 0%, rgba(32, 28, 25, 0.84) 55%, rgba(24, 15, 10, 0.94) 100%)',
                        }}
                      />
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            'radial-gradient(circle at 50% 24%, rgba(212, 106, 50, 0.22) 0%, transparent 56%)',
                        }}
                      />
                    </div>

                    <div className="relative z-10 space-y-7">
                      {/* 1. Brand Name + 2. Authentic Logo + 3. Prompt Title */}
                      <div className="flex flex-col items-center text-center space-y-4">
                        <div className="text-2xl font-bold tracking-tight text-[#F7F0E6]">
                          La Rueda 1975
                        </div>

                        {!logoFailed ? (
                          <img
                            src={LA_RUEDA_LOGO_SRC}
                            alt="Logo La Rueda 1975"
                            referrerPolicy="no-referrer"
                            onError={() => setLogoFailed(true)}
                            className="w-24 h-24 object-contain drop-shadow-md"
                          />
                        ) : (
                          <div className="w-20 h-20 rounded-full border border-[#AD7548]/60 bg-[#201C19] text-[#F7F0E6] flex items-center justify-center text-xs font-bold">
                            LR 1975
                          </div>
                        )}

                        <h2 className="text-base font-semibold tracking-wide text-[#E7D8C5] pt-1">
                          Ingresá tu PIN
                        </h2>
                      </div>

                      {/* 4. Four-Digit PIN Input + 5. Primary Ingresar Button */}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleIdentify(pin);
                        }}
                        className="space-y-4"
                      >
                        <div>
                          <label htmlFor="app-gestion-pin-input" className="sr-only">
                            PIN de 4 dígitos
                          </label>
                          <input
                            id="app-gestion-pin-input"
                            type="password"
                            inputMode="numeric"
                            autoComplete="off"
                            maxLength={4}
                            value={pin}
                            onChange={(e) => {
                              setPinError('');
                              setPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                            }}
                            placeholder="••••"
                            className="w-full min-h-[56px] px-4 rounded-xl border border-[#AD7548]/45 bg-[#FFFDF9] text-center font-mono text-2xl tracking-[0.55em] text-[#27170F] placeholder:text-[#AD7548]/50 focus:outline-none focus:border-[#D46A32] focus:ring-2 focus:ring-[#D46A32]/50 transition-colors"
                          />
                        </div>

                        {pinError && (
                          <div
                            role="alert"
                            className="rounded-xl bg-[#3B1914]/90 border border-red-400/40 px-3 py-2 flex items-center gap-2 text-xs text-red-100"
                          >
                            <AlertCircle className="w-4 h-4 shrink-0 text-red-300" />
                            <span>{pinError}</span>
                          </div>
                        )}

                        <button
                          type="submit"
                          className="w-full min-h-[50px] px-4 rounded-xl bg-[#D46A32] hover:bg-[#BE5B27] active:scale-[0.99] text-[#FFFDF9] text-sm font-bold transition-all"
                        >
                          Ingresar
                        </button>
                      </form>
                    </div>
                  </div>
                ) : activeToolId ? (
                  /* STATE 3: AUTHORIZED OPERATIONAL WORKFLOW (EXISTING APP PRESERVED) */
                  <div className="flex-1 flex flex-col bg-[#F8F9FA] text-slate-900 overflow-hidden">
                    <header className="bg-[#FFFDF9] border-b border-[#E7D8C5] px-3 py-2.5 flex items-center justify-between gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveToolId(null);
                          setActiveToolContext(null);
                        }}
                        className="min-h-[40px] px-2 -ml-1 rounded-lg text-xs font-semibold text-[#27170F] hover:bg-[#F7F0E6] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                      >
                        <ArrowLeft className="w-4 h-4 text-[#AD7548]" />
                        Inicio
                      </button>
                      <div className="text-xs font-bold text-[#27170F] truncate">
                        {activeToolMeta?.titleByRole(
                          identifiedEmployee.roleId,
                          activeSector?.shortName || ''
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={handleLogout}
                        title="Finalizar sesión"
                        className="min-h-[40px] px-2 rounded-lg text-[11px] font-semibold text-[#9A3412] hover:bg-[#F7F0E6] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Salir
                      </button>
                    </header>
                    <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scroll pb-4">
                      {renderActiveTool()}
                    </div>
                  </div>
                ) : (
                  /* STATE 2: SIMPLIFIED ROLE-BASED EMPLOYEE MOBILE HOME */
                  <div className="flex-1 flex flex-col bg-[#F7F0E6] text-[#27170F] overflow-hidden">
                    <header className="bg-[#FFFDF9] border-b border-[#E7D8C5] px-4 py-3 flex items-center justify-between gap-2 shrink-0">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {!logoFailed && (
                          <img
                            src={LA_RUEDA_LOGO_SRC}
                            alt="La Rueda 1975"
                            referrerPolicy="no-referrer"
                            onError={() => setLogoFailed(true)}
                            className="w-7 h-7 object-contain shrink-0"
                          />
                        )}
                        <span className="text-xs font-bold tracking-tight text-[#27170F] truncate">
                          La Rueda 1975
                        </span>
                      </div>
                      <span className="text-[11px] font-medium text-[#7A5842] truncate">
                        {activeSector?.shortName}
                      </span>
                    </header>

                    <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scroll px-4 py-4 space-y-4">
                      {/* Essential Identity, Schedule & Attendance Card */}
                      <div className="bg-[#FFFDF9] border border-[#E7D8C5] rounded-2xl p-4 space-y-3">
                        <div className="space-y-0.5">
                          <div className="text-base font-bold text-[#27170F] leading-tight">
                            {identifiedEmployee.firstName} {identifiedEmployee.lastName}
                          </div>
                          <div className="text-xs font-medium text-[#5A4030]">
                            {selectedIdentityMeta?.roleTitle || identifiedEmployee.position}
                          </div>
                          <div className="text-xs text-[#7A5842]">
                            {activeSector?.name}
                          </div>
                          {currentShift && (
                            <div className="pt-1.5 space-y-0.5 text-xs text-[#5A4030]">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[#7A5842]">
                                  Hoy ({WEEKDAY_LABELS[todayWeekday].full})
                                </span>
                                <span className="font-mono font-semibold text-[#27170F] tabular-nums">
                                  {shiftAppliesToday
                                    ? `${currentShift.startTime}–${currentShift.endTime}${
                                        currentShift.isOvernight ? ' (noct.)' : ''
                                      }`
                                    : 'Franco / sin turno'}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#6B4F3B] leading-snug">
                                Turno habitual: {formatShiftWeekdays(currentShift.weekdays)} ·{' '}
                                <span className="font-mono tabular-nums">
                                  {currentShift.startTime}–{currentShift.endTime}
                                </span>
                              </div>
                              {employeeActiveShifts.length > 1 &&
                                employeeActiveShifts
                                  .filter((s) => s.id !== currentShift.id)
                                  .map((extraShift) => (
                                    <div
                                      key={extraShift.id}
                                      className="text-[11px] text-[#7A5842] leading-snug"
                                    >
                                      Adicional: {formatShiftWeekdays(extraShift.weekdays)} ·{' '}
                                      <span className="font-mono tabular-nums">
                                        {extraShift.startTime}–{extraShift.endTime}
                                      </span>
                                    </div>
                                  ))}
                            </div>
                          )}
                        </div>

                        <div className="border-t border-[#E7D8C5]/80 pt-3 space-y-2">
                          {attendanceSummary.entryTime && (
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-[#7A5842]">Entrada</span>
                              <span className="font-mono font-semibold text-[#27170F] tabular-nums">
                                {attendanceSummary.entryTime}
                              </span>
                            </div>
                          )}

                          {attendanceSummary.exitTime && (
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-[#7A5842]">Salida</span>
                              <span className="font-mono font-semibold text-[#27170F] tabular-nums">
                                {attendanceSummary.exitTime}
                              </span>
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="text-[#7A5842]">Estado</span>
                            <span className={`font-semibold text-right ${attendanceSummary.statusTone}`}>
                              {attendanceSummary.statusLabel}
                            </span>
                          </div>

                          {transientFeedback && (
                            <div className="rounded-xl bg-[#F3F8F4] border border-emerald-200 px-3 py-2 text-xs text-emerald-900 flex items-center gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
                              <span>{transientFeedback}</span>
                            </div>
                          )}

                          {todayAttendance?.declaredEntryAt && !todayAttendance.declaredExitAt && (
                            <button
                              type="button"
                              onClick={handleRegisterExit}
                              className="w-full min-h-[44px] mt-1 px-4 rounded-xl bg-[#27170F] hover:bg-[#3A2418] text-[#F7F0E6] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                            >
                              <LogOut className="w-4 h-4 text-[#D46A32]" />
                              Registrar salida
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Authorized Tools */}
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between px-1 text-xs">
                          <h3 className="font-bold text-[#27170F]">Herramientas habilitadas</h3>
                          <span className="text-[11px] text-[#7A5842] font-mono tabular-nums">
                            {authorizedTools.length}
                          </span>
                        </div>

                        <div className="space-y-2">
                          {authorizedTools.map((tool) => {
                            const Icon = tool.icon;
                            const sectorName = activeSector?.shortName || '';
                            return (
                              <button
                                key={tool.id}
                                type="button"
                                onClick={() => {
                                  setActiveToolContext(null);
                                  setActiveToolId(tool.id);
                                }}
                                className="w-full min-h-[62px] text-left bg-[#FFFDF9] border border-[#E7D8C5] hover:border-[#AD7548] hover:bg-white rounded-2xl px-3.5 py-3 flex items-center justify-between gap-3 transition-colors"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div
                                    className={`w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0 ${tool.iconTone}`}
                                  >
                                    <Icon className="w-5 h-5" />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-[#27170F] truncate">
                                      {tool.titleByRole(identifiedEmployee.roleId, sectorName)}
                                    </div>
                                    <div className="text-[11px] text-[#6B4F3B] leading-snug line-clamp-1">
                                      {tool.subtitleByRole(identifiedEmployee.roleId, sectorName)}
                                    </div>
                                  </div>
                                </div>
                                <ChevronRight className="w-4 h-4 text-[#AD7548] shrink-0" />
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Shared-Device Session Logout (Separate from Shift Exit) */}
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full min-h-[46px] px-4 rounded-xl border border-[#AD7548]/45 bg-[#FFFDF9] hover:bg-[#EFE2D0] text-[#27170F] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                        >
                          <LogOut className="w-4 h-4 text-[#9A3412]" />
                          Finalizar sesión
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* COMPACT ADMINISTRATOR-ONLY DEMO IDENTITY SELECTOR (NEUTRAL CARD) */}
          {isAdminEvaluator && (
            <aside className="w-full max-w-[392px] lg:w-[320px] shrink-0 lg:mt-6">
              <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3.5">
                <h2 className="text-sm font-bold tracking-tight text-slate-900">
                  Selector de identidad demo
                </h2>

                <p className="text-xs text-slate-600 leading-relaxed">
                  Seleccioná un perfil e ingresá con PIN 0000 para explorar sus herramientas autorizadas.
                </p>

                <div>
                  <label htmlFor="role-demo-identity-select" className="sr-only">
                    Perfil demo
                  </label>
                  <select
                    id="role-demo-identity-select"
                    value={selectedEmpId}
                    onChange={(e) => {
                      setSelectedEmpId(e.target.value);
                      if (identifiedEmpId) {
                        handleLogout();
                      }
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#F8F9FA] border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#D46A32] focus:ring-2 focus:ring-[#D46A32]/25 transition-colors"
                  >
                    {DEMO_IDENTITIES.map((option) => (
                      <option key={option.employeeId} value={option.employeeId}>
                        {option.dropdownLabel}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
};
