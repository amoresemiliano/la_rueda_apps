import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Boxes,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  KeyRound,
  LogOut,
  Scale,
  ShieldAlert,
  ShoppingBag,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { getTodayIso, ROLE_LABELS } from '../../data/seedData';
import { APP_PERMISSIONS, useStore } from '../../data/store';
import {
  DeepLinkTarget,
  Employee,
  MobileAppId,
  RoleId,
} from '../../types/domain';
import { BrandLogo } from '../BrandLogo';
import { AppAltaPersonal } from './apps/AppAltaPersonal';
import { AppChecklists } from './apps/AppChecklists';
import { AppCompras } from './apps/AppCompras';
import { AppDotacion } from './apps/AppDotacion';
import { AppFichaje } from './apps/AppFichaje';
import { AppInventarios } from './apps/AppInventarios';
import { AppMermas } from './apps/AppMermas';

interface UnifiedMobileAccessProps {
  onNavigate: (target: DeepLinkTarget) => void;
}

interface ToolCardMeta {
  id: MobileAppId;
  title: string;
  subtitleByRole: (role: RoleId, sectorName: string) => string;
  icon: React.ComponentType<{ className?: string }>;
  iconTone: string;
  defaultTabByRole?: (role: RoleId) => string | undefined;
}

const UNIFIED_TOOLS: ToolCardMeta[] = [
  {
    id: 'fichaje',
    title: 'Mi jornada y asistencia',
    subtitleByRole: (role, sector) =>
      role === 'supervisor_sector'
        ? `Tu turno y verificación de asistencia en ${sector}`
        : role === 'admin_vegen' || role === 'gerencia_pablo' || role === 'rrhh_ramiro'
        ? 'Tu turno y supervisión de asistencia'
        : 'Detalle de tu turno, entrada y salida',
    icon: Clock,
    iconTone: 'bg-emerald-50 text-emerald-700',
    defaultTabByRole: (role) => (role === 'supervisor_sector' ? 'supervision' : 'fichar'),
  },
  {
    id: 'alta_personal',
    title: 'Alta de personal',
    subtitleByRole: () => 'Incorporación guiada de nuevos legajos y altas de RRHH',
    icon: UserPlus,
    iconTone: 'bg-teal-50 text-teal-700',
  },
  {
    id: 'dotacion',
    title: 'Planificación de dotación',
    subtitleByRole: () => 'Turnos recurrentes, coberturas y agenda semanal',
    icon: CalendarClock,
    iconTone: 'bg-indigo-50 text-indigo-700',
  },
  {
    id: 'checklists',
    title: 'Procedimientos',
    subtitleByRole: (role, sector) =>
      role === 'supervisor_sector' || role === 'deposito_rene'
        ? `Checklists de ${sector}, asignación manual y verificación`
        : 'Checklists asignados a tu sector y turno',
    icon: ClipboardCheck,
    iconTone: 'bg-slate-100 text-slate-800',
  },
  {
    id: 'compras',
    title: 'Solicitudes de compra',
    subtitleByRole: (role) =>
      role === 'gerencia_pablo'
        ? 'Aprobación gerencial de cantidades finales'
        : role === 'deposito_rene'
        ? 'Verificación física de stock y órdenes a proveedores'
        : 'Pedido de reposición de insumos del sector',
    icon: ShoppingBag,
    iconTone: 'bg-amber-50 text-amber-700',
  },
  {
    id: 'inventarios',
    title: 'Stock e inventarios',
    subtitleByRole: () => 'Conteos físicos, desvíos y conciliación de depósito',
    icon: Boxes,
    iconTone: 'bg-blue-50 text-blue-700',
  },
  {
    id: 'mermas',
    title: 'Mermas y desperdicios',
    subtitleByRole: () => 'Registro trazable de mermas de proceso y desperdicios',
    icon: Scale,
    iconTone: 'bg-orange-50 text-orange-700',
  },
];

const FEATURED_DEMO_IDS = [
  'emp-lucia',
  'emp-johnny',
  'emp-ramiro',
  'emp-raquel',
  'emp-rene',
  'emp-pablo',
];

export const UnifiedMobileAccess: React.FC<UnifiedMobileAccessProps> = ({ onNavigate }) => {
  const {
    state,
    activeUser,
    activeRole,
    registerClockIn,
    registerClockOut,
  } = useStore();

  const isAdminEvaluator = activeRole === 'admin_vegen';

  // Admin-only synthetic persona selector for shared PIN 0000 simulation
  const [selectedDemoEmpId, setSelectedDemoEmpId] = useState<string>('emp-lucia');
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');

  // Active identified session inside Unified Mobile Access (strictly isolated on shared device)
  const [identifiedEmpId, setIdentifiedEmpId] = useState<string | null>(null);
  const [activeToolId, setActiveToolId] = useState<MobileAppId | null>(null);
  const [entryNotice, setEntryNotice] = useState<string | null>(null);
  const [exitNotice, setExitNotice] = useState<string | null>(null);
  const [noShiftAcknowledged, setNoShiftAcknowledged] = useState(false);

  const today = getTodayIso();
  const todayWeekday = new Date().getDay();

  const identifiedEmployee = useMemo(
    () => (identifiedEmpId ? state.employees.find((e) => e.id === identifiedEmpId) || null : null),
    [identifiedEmpId, state.employees]
  );

  // Determine scheduled shift for any employee (supports overnight & weekly schedules)
  const findShiftForEmployee = (empId: string) => {
    return (
      state.shiftAssignments.find(
        (s) => s.active && s.employeeId === empId && s.weekdays.includes(todayWeekday)
      ) || state.shiftAssignments.find((s) => s.active && s.employeeId === empId)
    );
  };

  const currentShift = useMemo(
    () => (identifiedEmployee ? findShiftForEmployee(identifiedEmployee.id) : undefined),
    [identifiedEmployee, state.shiftAssignments, todayWeekday]
  );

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

  // Clear five-state attendance presentation
  const attendancePresentation = useMemo(() => {
    if (!currentShift && !todayAttendance) {
      return {
        label: 'Sin turno programado',
        tone: 'text-amber-700',
        detail: 'No tenés un turno asignado en Dotación para hoy.',
      };
    }
    if (!todayAttendance || !todayAttendance.declaredEntryAt) {
      if (todayAttendance?.status === 'ausente') {
        return {
          label: 'Incidencia de asistencia',
          tone: 'text-red-700',
          detail: 'Ausencia registrada por supervisión.',
        };
      }
      return {
        label: 'Sin ingreso registrado',
        tone: 'text-slate-600',
        detail: currentShift ? `Turno ${currentShift.startTime}–${currentShift.endTime}` : '',
      };
    }
    if (todayAttendance.hasDiscrepancy || todayAttendance.status === 'corregido') {
      return {
        label: 'Incidencia de asistencia',
        tone: 'text-amber-700',
        detail: `Entrada declarada ${new Date(todayAttendance.declaredEntryAt).toLocaleTimeString(
          'es-AR',
          { hour: '2-digit', minute: '2-digit' }
        )} · Observación de supervisión registrada`,
      };
    }
    if (todayAttendance.declaredExitAt) {
      return {
        label: 'Salida registrada',
        tone: 'text-slate-800',
        detail: `Entrada ${new Date(todayAttendance.declaredEntryAt).toLocaleTimeString('es-AR', {
          hour: '2-digit',
          minute: '2-digit',
        })} · Salida ${new Date(todayAttendance.declaredExitAt).toLocaleTimeString('es-AR', {
          hour: '2-digit',
          minute: '2-digit',
        })}`,
      };
    }
    if (todayAttendance.status === 'verificado_presente') {
      return {
        label: 'Jornada iniciada · Verificada',
        tone: 'text-emerald-700',
        detail: `Entrada ${new Date(todayAttendance.declaredEntryAt).toLocaleTimeString('es-AR', {
          hour: '2-digit',
          minute: '2-digit',
        })} · Confirmada por supervisor`,
      };
    }
    return {
      label: 'Jornada iniciada · Pendiente de verificación',
      tone: 'text-amber-700',
      detail: `Entrada declarada ${new Date(todayAttendance.declaredEntryAt).toLocaleTimeString(
        'es-AR',
        { hour: '2-digit', minute: '2-digit' }
      )}`,
    };
  }, [currentShift, todayAttendance]);

  // Role & assignment driven authorized tools (NEVER hardcoded by employee name)
  const authorizedTools = useMemo(() => {
    if (!identifiedEmployee) return [];
    const role = identifiedEmployee.roleId;

    const hasApplicableChecklists =
      role === 'supervisor_sector' ||
      role === 'admin_vegen' ||
      role === 'gerencia_pablo' ||
      role === 'deposito_rene' ||
      state.manualChecklistAssignments.some(
        (m) => m.date === today && m.assignedEmployeeId === identifiedEmployee.id
      ) ||
      state.checklistTemplates.some(
        (tpl) =>
          tpl.sectorId === identifiedEmployee.sectorId &&
          (tpl.positions.length === 0 || tpl.positions.includes(identifiedEmployee.position))
      );

    return UNIFIED_TOOLS.filter((tool) => {
      if (!APP_PERMISSIONS[tool.id].includes(role)) return false;
      if (tool.id === 'checklists' && !hasApplicableChecklists) return false;
      return true;
    });
  }, [identifiedEmployee, state.checklistTemplates, state.manualChecklistAssignments, today]);

  const handleIdentify = (enteredPin: string) => {
    setPinError('');
    setEntryNotice(null);
    setExitNotice(null);
    setNoShiftAcknowledged(false);

    const clean = enteredPin.trim();
    if (clean.length < 4) {
      setPinError('Ingresá tu PIN de 4 dígitos.');
      return;
    }

    // Resolve employee: direct synthetic employee PIN OR demo PIN 0000 using admin selector / active user
    let targetEmp: Employee | undefined;
    if (clean !== '0000') {
      targetEmp = state.employees.find(
        (e) => e.demoPin === clean && e.employmentStatus !== 'inactivo'
      );
    } else {
      targetEmp = isAdminEvaluator
        ? state.employees.find((e) => e.id === selectedDemoEmpId) || activeUser
        : activeUser;
    }

    if (!targetEmp) {
      setPinError('PIN no reconocido. Usá 0000 para la identidad demo seleccionada.');
      return;
    }

    setIdentifiedEmpId(targetEmp.id);
    setActiveToolId(null);
    setPin('');

    // First valid access for a scheduled shift triggers clock-in WITHOUT duplicating if already present
    const shift = findShiftForEmployee(targetEmp.id);
    if (shift) {
      const existing = state.attendanceRecords.find(
        (r) =>
          r.date === today &&
          r.employeeId === targetEmp!.id &&
          r.shiftAssignmentId === shift.id
      );

      if (!existing?.declaredEntryAt) {
        const res = registerClockIn({
          employeeId: targetEmp.id,
          shiftAssignmentId: shift.id,
          deviceContext: 'dispositivo_compartido',
          eventSource: 'Acceso Unificado — PIN demo',
        });
        if (res.ok && res.record.declaredEntryAt) {
          setEntryNotice(
            `Entrada registrada automáticamente a las ${new Date(
              res.record.declaredEntryAt
            ).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })} (pendiente de verificación).`
          );
        }
      } else {
        setEntryNotice(
          `Jornada ya iniciada a las ${new Date(existing.declaredEntryAt).toLocaleTimeString(
            'es-AR',
            { hour: '2-digit', minute: '2-digit' }
          )}. No se creó un ingreso duplicado.`
        );
      }
    }
  };

  const handleRegisterExit = () => {
    if (!identifiedEmployee || !todayAttendance) return;
    setExitNotice(null);
    const res = registerClockOut({
      employeeId: identifiedEmployee.id,
      attendanceRecordId: todayAttendance.id,
    });
    if (res.ok && res.record.declaredExitAt) {
      setExitNotice(
        `Salida registrada a las ${new Date(res.record.declaredExitAt).toLocaleTimeString(
          'es-AR',
          { hour: '2-digit', minute: '2-digit' }
        )}. Visible en Personal → Asistencia.`
      );
    }
  };

  // Logout clears active identity cleanly WITHOUT automatically registering shift exit
  const handleLogout = () => {
    setIdentifiedEmpId(null);
    setActiveToolId(null);
    setPin('');
    setPinError('');
    setEntryNotice(null);
    setExitNotice(null);
    setNoShiftAcknowledged(false);
  };

  const featuredDemoEmployees = useMemo(() => {
    return FEATURED_DEMO_IDS.map((id) => state.employees.find((e) => e.id === id)).filter(
      (e): e is Employee => Boolean(e)
    );
  }, [state.employees]);

  const activeSector = identifiedEmployee
    ? state.sectors.find((s) => s.id === identifiedEmployee.sectorId)
    : undefined;

  const activeToolMeta = activeToolId
    ? UNIFIED_TOOLS.find((t) => t.id === activeToolId)
    : undefined;

  const renderActiveTool = () => {
    if (!activeToolId || !identifiedEmployee) return null;
    const toolRole = identifiedEmployee.roleId;

    switch (activeToolId) {
      case 'alta_personal':
        return <AppAltaPersonal onNavigate={onNavigate} />;
      case 'dotacion':
        return <AppDotacion />;
      case 'fichaje':
        return (
          <AppFichaje
            accessMode="dispositivo_compartido"
            sharedEmployee={identifiedEmployee}
            onIdentifiedSharedEmployee={(emp) => setIdentifiedEmpId(emp.id)}
            onClearSharedEmployee={handleLogout}
            initialTab={activeToolMeta?.defaultTabByRole?.(toolRole)}
            effectiveRole={toolRole}
            onNavigate={onNavigate}
          />
        );
      case 'checklists':
        return (
          <AppChecklists
            accessMode="dispositivo_compartido"
            sharedEmployee={identifiedEmployee}
            onIdentifiedSharedEmployee={(emp) => setIdentifiedEmpId(emp.id)}
            effectiveRole={toolRole}
          />
        );
      case 'compras':
        return (
          <AppCompras
            accessMode="dispositivo_compartido"
            sharedEmployee={identifiedEmployee}
            onIdentifiedSharedEmployee={(emp) => setIdentifiedEmpId(emp.id)}
            effectiveRole={toolRole}
          />
        );
      case 'inventarios':
        return <AppInventarios effectiveRole={toolRole} />;
      case 'mermas':
        return (
          <AppMermas
            accessMode="dispositivo_compartido"
            sharedEmployee={identifiedEmployee}
            onIdentifiedSharedEmployee={(emp) => setIdentifiedEmpId(emp.id)}
          />
        );
    }
  };

  return (
    <div className="flex flex-col lg:flex-row items-start justify-center gap-8">
      {/* Unified Mobile Device Frame (full width on mobile, centered phone mockup on desktop) */}
      <div className="w-full max-w-[390px] mx-auto lg:mx-0 shrink-0">
        <div className="rounded-[34px] border-[6px] border-[#16191D] bg-[#16191D] shadow-sm overflow-hidden">
          <div className="bg-[#16191D] py-1.5 flex items-center justify-center select-none">
            <div className="w-16 h-1.5 rounded-full bg-slate-700/80" />
          </div>

          <div className="min-h-[620px] h-[640px] bg-[#F8F9FA] rounded-[27px] overflow-hidden flex flex-col text-slate-900">
            {/* STATE 1: MINIMAL UNIFIED PIN ENTRY SCREEN (no metrics, no app previews) */}
            {!identifiedEmployee ? (
              <div className="flex-1 flex flex-col justify-between px-6 py-8 bg-white">
                <div className="space-y-8 my-auto">
                  <div className="flex flex-col items-center text-center space-y-3">
                    <BrandLogo />
                    <div className="pt-2 space-y-1">
                      <h2 className="text-xl font-bold tracking-tight text-slate-900">
                        Ingresá tu PIN
                      </h2>
                      <p className="text-xs text-slate-500">
                        Acceso operativo unificado
                      </p>
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleIdentify(pin);
                    }}
                    className="space-y-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <label
                          htmlFor="unified-pin-input"
                          className="font-semibold text-slate-700 inline-flex items-center gap-1.5"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                          PIN de 4 dígitos
                        </label>
                        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                          PIN demo: 0000
                        </span>
                      </div>

                      <input
                        id="unified-pin-input"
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
                        className="w-full min-h-[54px] px-4 rounded-xl border border-slate-300 bg-slate-50/50 text-center font-mono text-2xl tracking-[0.55em] text-slate-900 placeholder:text-slate-300 focus:outline-none focus:bg-white focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>

                    {pinError && (
                      <div
                        role="alert"
                        className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 flex items-center gap-2 text-xs text-red-700"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{pinError}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      className="w-full min-h-[50px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold transition-colors"
                    >
                      Ingresar
                    </button>

                    <button
                      type="button"
                      onClick={() => handleIdentify('0000')}
                      className="w-full min-h-[40px] px-3 rounded-xl text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                    >
                      Ingresar con PIN de demostración
                    </button>
                  </form>
                </div>

                <div className="pt-4 border-t border-slate-100 text-center text-[11px] text-slate-400 leading-relaxed">
                  Identificación simulada para evaluación. En producción utilizará credenciales individuales verificadas en servidor.
                </div>
              </div>
            ) : activeToolId ? (
              /* STATE 3: AUTHORIZED OPERATIONAL TOOL INSIDE UNIFIED SHELL */
              <>
                <header className="bg-white border-b border-slate-200 px-3 py-2.5 flex items-center justify-between gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveToolId(null)}
                    className="min-h-[38px] px-2 -ml-1 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Inicio
                  </button>
                  <div className="text-xs font-bold text-slate-900 truncate">
                    {activeToolMeta?.title}
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    title="Finalizar sesión"
                    className="min-h-[36px] px-2 rounded-lg text-[11px] font-semibold text-red-700 hover:bg-red-50 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Salir
                  </button>
                </header>
                <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scroll pb-4">
                  {renderActiveTool()}
                </div>
              </>
            ) : (
              /* STATE 2: ROLE-BASED EMPLOYEE MOBILE HOME */
              <>
                <header className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-2 shrink-0">
                  <BrandLogo compact />
                  <span className="text-[11px] text-slate-500 font-medium truncate">
                    {activeSector?.shortName}
                  </span>
                </header>

                <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scroll px-4 py-4 space-y-4">
                  {/* Employee identity & role */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                    <div>
                      <div className="text-base font-bold text-slate-900 leading-tight">
                        {identifiedEmployee.firstName} {identifiedEmployee.lastName}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        {activeSector?.name} · {identifiedEmployee.position}
                      </div>
                    </div>

                    {/* Attendance status block */}
                    <div className="border-t border-slate-100 pt-3 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-500">Estado de jornada</span>
                        <span className={`font-semibold text-right ${attendancePresentation.tone}`}>
                          {attendancePresentation.label}
                        </span>
                      </div>
                      {attendancePresentation.detail && (
                        <div className="text-[11px] text-slate-600 font-mono tabular-nums">
                          {attendancePresentation.detail}
                        </div>
                      )}

                      {entryNotice && (
                        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-[11px] text-emerald-800 flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-700" />
                          <span>{entryNotice}</span>
                        </div>
                      )}

                      {exitNotice && (
                        <div className="rounded-xl bg-slate-100 border border-slate-200 px-3 py-2 text-[11px] text-slate-800 flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-700" />
                          <span>{exitNotice}</span>
                        </div>
                      )}

                      {/* Explicit exception workflow when no shift is scheduled today */}
                      {!currentShift && !todayAttendance && (
                        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-2 text-[11px] text-amber-900">
                          <div className="flex items-start gap-2">
                            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                            <span>
                              No existe un turno programado en Dotación para hoy. El sistema no inventa un ingreso automático; consultá con planificación si corresponde registrar cobertura.
                            </span>
                          </div>
                          {!noShiftAcknowledged && (
                            <button
                              type="button"
                              onClick={() => setNoShiftAcknowledged(true)}
                              className="text-xs font-semibold text-amber-900 underline underline-offset-2"
                            >
                              Entendido, continuar a mis herramientas autorizadas
                            </button>
                          )}
                        </div>
                      )}

                      {/* Explicit Registrar salida action (only when clocked in and not yet clocked out) */}
                      {todayAttendance?.declaredEntryAt && !todayAttendance.declaredExitAt && (
                        <button
                          type="button"
                          onClick={handleRegisterExit}
                          className="w-full min-h-[44px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          Registrar salida
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Authorized operational tools generated from role & assignments */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-1 text-xs">
                      <h3 className="font-bold text-slate-900">Herramientas habilitadas</h3>
                      <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                        {authorizedTools.length} disponibles
                      </span>
                    </div>

                    <div className="space-y-2">
                      {authorizedTools.map((tool) => {
                        const Icon = tool.icon;
                        return (
                          <button
                            key={tool.id}
                            type="button"
                            onClick={() => setActiveToolId(tool.id)}
                            className="w-full text-left bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-3.5 flex items-center justify-between gap-3 transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0 ${tool.iconTone}`}
                              >
                                <Icon className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-900 truncate">
                                  {tool.title}
                                </div>
                                <div className="text-[11px] text-slate-500 leading-snug line-clamp-2">
                                  {tool.subtitleByRole(
                                    identifiedEmployee.roleId,
                                    activeSector?.shortName || ''
                                  )}
                                </div>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Shared-device explicit logout — does NOT register shift exit */}
                  <div className="pt-2 space-y-2">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full min-h-[46px] px-4 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      Finalizar sesión
                    </button>
                    <p className="text-[11px] text-slate-500 text-center leading-snug px-2">
                      Finalizar sesión limpia el dispositivo compartido sin registrar la salida del turno.
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Administrator-only Synthetic Employee Selector for Testing Unified Access */}
      {isAdminEvaluator && (
        <aside className="w-full lg:w-[360px] bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shrink-0">
          <div className="space-y-1 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <UserCheck className="w-4 h-4 text-emerald-700" />
              Selector de identidad demo (Admin VEGEN)
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Como el PIN compartido <span className="font-mono font-semibold">0000</span> no distingue personas, elegí qué perfil sintético simular al ingresar. Los permisos se calculan por rol y sector.
            </p>
          </div>

          <div className="space-y-2">
            {featuredDemoEmployees.map((emp) => {
              const sec = state.sectors.find((s) => s.id === emp.sectorId);
              const isSelected = selectedDemoEmpId === emp.id;
              return (
                <button
                  key={emp.id}
                  type="button"
                  onClick={() => {
                    setSelectedDemoEmpId(emp.id);
                    if (identifiedEmpId) {
                      handleLogout();
                    }
                  }}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition-colors ${
                    isSelected
                      ? 'border-emerald-700 bg-emerald-50/70'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      {emp.firstName} {emp.lastName}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      {sec?.shortName}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    {emp.position} · {ROLE_LABELS[emp.roleId]}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5 pt-1 border-t border-slate-100">
            <label
              htmlFor="unified-all-employees"
              className="text-xs font-semibold text-slate-700 block"
            >
              Otro colaborador del padrón ({state.employees.length})
            </label>
            <select
              id="unified-all-employees"
              value={selectedDemoEmpId}
              onChange={(e) => {
                setSelectedDemoEmpId(e.target.value);
                if (identifiedEmpId) handleLogout();
              }}
              className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800"
            >
              {state.employees
                .filter((e) => e.employmentStatus !== 'inactivo')
                .map((emp) => {
                  const sec = state.sectors.find((s) => s.id === emp.sectorId);
                  return (
                    <option key={emp.id} value={emp.id}>
                      {emp.firstName} {emp.lastName} — {sec?.shortName} ({emp.position})
                    </option>
                  );
                })}
            </select>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-start gap-2 text-[11px] text-slate-600 leading-relaxed">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              Cambiar de identidad finaliza la sesión activa en el teléfono para asegurar que ningún colaborador herede la sesión anterior. Todos los eventos impactan en Personal, Organización, Gestión y Analítica.
            </span>
          </div>
        </aside>
      )}
    </div>
  );
};
