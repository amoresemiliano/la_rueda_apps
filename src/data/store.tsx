import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppNotification,
  AppState,
  AttendanceRecord,
  ChecklistExecution,
  ContractModality,
  DeviceAccessMode,
  Employee,
  EmploymentStatus,
  InventoryCountRecord,
  ManualChecklistAssignment,
  MobileAppId,
  PurchaseOrder,
  PurchaseRequest,
  RoleId,
  SectorId,
  ShiftAssignment,
  ShiftAssignmentType,
  StockMovement,
  WasteCause,
  WasteLossKind,
  WasteLossRecord,
} from '../types/domain';
import { createInitialSeedState, getTodayIso } from './seedData';

const STORAGE_KEY = 'larueda1975_hub_state_v1';

function deduplicateActiveShifts(shifts: ShiftAssignment[]): ShiftAssignment[] {
  const active = shifts.filter((s) => s.active);
  const inactive = shifts.filter((s) => !s.active);

  // Prefer canonical seed shifts (sh-1..sh-12) and broader weekday schedules when removing exact/redundant duplicates
  const sortedActive = [...active].sort((a, b) => {
    const aIsSeed = /^sh-\d+$/.test(a.id) ? 0 : 1;
    const bIsSeed = /^sh-\d+$/.test(b.id) ? 0 : 1;
    if (aIsSeed !== bIsSeed) return aIsSeed - bIsSeed;
    return b.weekdays.length - a.weekdays.length;
  });

  const keptActive: ShiftAssignment[] = [];
  for (const candidate of sortedActive) {
    const isRedundant = keptActive.some(
      (existing) =>
        existing.employeeId === candidate.employeeId &&
        existing.sectorId === candidate.sectorId &&
        existing.startTime === candidate.startTime &&
        existing.endTime === candidate.endTime &&
        candidate.weekdays.every((d) => existing.weekdays.includes(d))
    );
    if (!isRedundant) {
      keptActive.push(candidate);
    }
  }

  return [...keptActive, ...inactive];
}

function loadPersistedState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSeedState();
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !Array.isArray(parsed.employees) || !Array.isArray(parsed.products)) {
      return createInitialSeedState();
    }
    // Non-destructive hydration for newly introduced demo persona (Johnny) & shifts
    const seed = createInitialSeedState();
    const hasJohnny = parsed.employees.some((e) => e.id === 'emp-johnny');
    const missingShifts = seed.shiftAssignments.filter(
      (sh) =>
        ['sh-9', 'sh-10', 'sh-11', 'sh-12'].includes(sh.id) &&
        !parsed.shiftAssignments.some((existing) => existing.id === sh.id)
    );
    const mergedShifts = deduplicateActiveShifts([
      ...parsed.shiftAssignments,
      ...missingShifts,
    ]);
    const johnny = seed.employees.find((e) => e.id === 'emp-johnny');
    return {
      ...parsed,
      employees: !hasJohnny && johnny ? [...parsed.employees, johnny] : parsed.employees,
      shiftAssignments: mergedShifts,
    };
  } catch {
    return createInitialSeedState();
  }
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

// Permission matrix aligned with La Rueda 1975 roles
export const APP_PERMISSIONS: Record<MobileAppId, RoleId[]> = {
  alta_personal: ['admin_vegen', 'rrhh_ramiro', 'gerencia_pablo'],
  dotacion: ['admin_vegen', 'dotacion_raquel', 'gerencia_pablo', 'rrhh_ramiro'],
  fichaje: [
    'admin_vegen',
    'supervisor_sector',
    'empleado_operativo',
    'deposito_rene',
    'dotacion_raquel',
    'rrhh_ramiro',
    'gerencia_pablo',
  ],
  checklists: [
    'admin_vegen',
    'supervisor_sector',
    'empleado_operativo',
    'deposito_rene',
    'gerencia_pablo',
  ],
  compras: [
    'admin_vegen',
    'empleado_operativo',
    'supervisor_sector',
    'deposito_rene',
    'gerencia_pablo',
  ],
  inventarios: ['admin_vegen', 'deposito_rene', 'gerencia_pablo', 'supervisor_sector'],
  mermas: [
    'admin_vegen',
    'empleado_operativo',
    'supervisor_sector',
    'deposito_rene',
    'gerencia_pablo',
  ],
};

export interface CreateEmployeeInput {
  firstName: string;
  lastName: string;
  legajo: string;
  dni: string;
  cuil: string;
  phone: string;
  email: string;
  hireDate: string;
  contractModality: ContractModality;
  employmentStatus: EmploymentStatus;
  weeklyHours: number;
  sectorId: SectorId;
  position: string;
  supervisorId: string | null;
  assignmentEffectiveDate: string;
  demoPin?: string;
  notes?: string;
}

export interface CreateShiftInput {
  employeeId: string;
  sectorId: SectorId;
  position: string;
  startTime: string;
  endTime: string;
  weekdays: number[];
  effectiveStartDate: string;
  effectiveEndDate?: string;
  assignmentType: ShiftAssignmentType;
  label: string;
  notes?: string;
}

interface StoreContextValue {
  state: AppState;
  activeUser: Employee;
  activeRole: RoleId;
  setActiveUserById: (employeeId: string) => void;
  setActiveUserByRole: (roleId: RoleId) => void;
  canAccessApp: (appId: MobileAppId) => boolean;
  // Services
  createEmployee: (input: CreateEmployeeInput) => { ok: true; employee: Employee } | { ok: false; error: string };
  createShiftAssignment: (input: CreateShiftInput) => { ok: true; shift: ShiftAssignment } | { ok: false; error: string };
  toggleShiftActive: (shiftId: string) => void;
  registerClockIn: (params: {
    employeeId: string;
    shiftAssignmentId: string;
    deviceContext: DeviceAccessMode;
    eventSource?: string;
  }) => { ok: true; record: AttendanceRecord } | { ok: false; error: string };
  registerClockOut: (params: {
    employeeId: string;
    attendanceRecordId: string;
  }) => { ok: true; record: AttendanceRecord } | { ok: false; error: string };
  recordSupervisorAttendanceVerification: (params: {
    attendanceRecordId?: string;
    employeeId: string;
    shiftAssignmentId: string;
    outcome: 'verificado_presente' | 'ausente' | 'discrepancia' | 'correccion';
    notes: string;
    correctedEntryAt?: string;
    correctedExitAt?: string;
  }) => { ok: true; record: AttendanceRecord } | { ok: false; error: string };
  saveChecklistExecution: (params: {
    executionId?: string;
    templateId: string;
    assignedEmployeeId: string;
    performingEmployeeId: string;
    shiftAssignmentId?: string;
    shiftLabel: string;
    values: Record<string, string | number | boolean>;
    completionStatus: 'borrador' | 'enviado';
    manualAssignmentId?: string;
  }) => { ok: true; execution: ChecklistExecution } | { ok: false; error: string };
  verifyChecklistExecution: (params: {
    executionId: string;
    status: 'verificado' | 'rechazado' | 'con_observaciones';
    notes: string;
  }) => void;
  createManualChecklistAssignment: (params: {
    templateId: string;
    assignedEmployeeId: string;
    shiftLabel: string;
    reason: string;
  }) => { ok: true; assignment: ManualChecklistAssignment } | { ok: false; error: string };
  recordPhysicalCount: (params: {
    productId: string;
    countedQty: number;
    observation?: string;
    sourceType: 'inventario_rutina' | 'verificacion_compra';
    sourcePurchaseRequestId?: string;
    countedByEmployee?: Employee;
  }) => { ok: true; count: InventoryCountRecord } | { ok: false; error: string };
  reconcileInventoryCount: (countId: string, notes?: string) => void;
  submitPurchaseRequest: (params: {
    sectorId: SectorId;
    requestedByEmployee: Employee;
    generalNotes?: string;
    items: { productId: string; requestedQty: number; unit: string; requestNotes?: string }[];
  }) => { ok: true; request: PurchaseRequest } | { ok: false; error: string };
  submitPhysicalVerificationForRequest: (params: {
    requestId: string;
    counts: { itemId: string; verifiedStockQty: number; notes?: string }[];
  }) => { ok: true; request: PurchaseRequest } | { ok: false; error: string };
  submitPabloDecision: (params: {
    requestId: string;
    summaryNotes?: string;
    decisions: {
      itemId: string;
      approvedQty: number;
      decisionStatus: 'aprobado' | 'rechazado';
      reason?: string;
    }[];
  }) => { ok: true; request: PurchaseRequest } | { ok: false; error: string };
  createSupplierPurchaseOrder: (params: {
    requestId: string;
    supplierId: string;
    productIds: string[];
  }) => { ok: true; order: PurchaseOrder } | { ok: false; error: string };
  markOrderPdfGenerated: (orderId: string) => void;
  recordOrderDispatch: (orderId: string, channel: 'whatsapp' | 'email' | 'manual', note: string) => void;
  recordOrderGoodsReceipt: (orderId: string) => void;
  recordWasteOrYieldLoss: (params: {
    kind: WasteLossKind;
    productId: string;
    sectorId: SectorId;
    unit: string;
    initialQty?: number;
    usableQty?: number;
    lossQty?: number;
    processName?: string;
    wasteCause?: WasteCause;
    occurrenceDate: string;
    observation: string;
    evidenceNote?: string;
    responsibleEmployeeId: string;
    registeringEmployee?: Employee;
  }) => { ok: true; record: WasteLossRecord } | { ok: false; error: string };
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => loadPersistedState());
  const [activeUserId, setActiveUserId] = useState<string>('emp-admin');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const activeUser = useMemo(() => {
    return state.employees.find((e) => e.id === activeUserId) || state.employees[0];
  }, [state.employees, activeUserId]);

  const activeRole = activeUser.roleId;

  const setActiveUserById = (employeeId: string) => {
    if (state.employees.some((e) => e.id === employeeId)) {
      setActiveUserId(employeeId);
    }
  };

  const setActiveUserByRole = (roleId: RoleId) => {
    const match = state.employees.find((e) => e.roleId === roleId);
    if (match) setActiveUserId(match.id);
  };

  const canAccessApp = (appId: MobileAppId): boolean => {
    return APP_PERMISSIONS[appId].includes(activeRole);
  };

  const pushTrace = (prev: AppState, module: string, summary: string, recordRef: string, actorName?: string) => [
    {
      id: uid('tr'),
      timestamp: new Date().toISOString(),
      actorName: actorName || `${activeUser.firstName} ${activeUser.lastName}`,
      module,
      summary,
      recordRef,
    },
    ...prev.traceabilityLog.slice(0, 49),
  ];

  const createEmployee: StoreContextValue['createEmployee'] = (input) => {
    const normDni = input.dni.trim();
    const normLegajo = input.legajo.trim().toUpperCase();
    if (!input.firstName.trim() || !input.lastName.trim()) {
      return { ok: false, error: 'Nombre y apellido son obligatorios.' };
    }
    if (state.employees.some((e) => e.legajo.toUpperCase() === normLegajo)) {
      return { ok: false, error: `Ya existe un empleado con el legajo ${normLegajo}.` };
    }
    if (normDni && state.employees.some((e) => e.dni.replace(/\D/g, '') === normDni.replace(/\D/g, ''))) {
      return { ok: false, error: `Ya existe un legajo registrado con DNI ${normDni}.` };
    }

    const pin =
      input.demoPin && /^\d{4}$/.test(input.demoPin)
        ? input.demoPin
        : String(Math.floor(1000 + Math.random() * 8999));

    const newEmployee: Employee = {
      id: uid('emp'),
      legajo: normLegajo,
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      dni: normDni,
      cuil: input.cuil.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
      hireDate: input.hireDate,
      contractModality: input.contractModality,
      employmentStatus: input.employmentStatus,
      weeklyHours: input.weeklyHours || 44,
      sectorId: input.sectorId,
      position: input.position,
      supervisorId: input.supervisorId,
      assignmentEffectiveDate: input.assignmentEffectiveDate,
      roleId: 'empleado_operativo',
      demoPin: pin,
      createdBy: `${activeUser.firstName} ${activeUser.lastName}`,
      createdAt: new Date().toISOString(),
      notes: input.notes?.trim() || undefined,
    };

    const sectorName = state.sectors.find((s) => s.id === newEmployee.sectorId)?.shortName || newEmployee.sectorId;

    setState((prev) => ({
      ...prev,
      employees: [newEmployee, ...prev.employees],
      notifications: [
        {
          id: uid('notif'),
          title: 'Nuevo legajo disponible para dotación',
          body: `${newEmployee.firstName} ${newEmployee.lastName} (${newEmployee.legajo}) fue dado de alta en ${sectorName} — ${newEmployee.position}.`,
          timestamp: new Date().toISOString(),
          read: false,
          severity: 'info',
          targetRoles: ['dotacion_raquel', 'admin_vegen', 'rrhh_ramiro'],
          targetApp: 'dotacion',
          targetRecordId: newEmployee.id,
          categoryLabel: 'Alta de personal · Dotación',
        },
        ...prev.notifications,
      ],
      traceabilityLog: pushTrace(
        prev,
        'Alta de personal',
        `Creó el legajo ${newEmployee.legajo} — ${newEmployee.firstName} ${newEmployee.lastName} (${sectorName} / ${newEmployee.position}).`,
        newEmployee.legajo
      ),
    }));

    return { ok: true, employee: newEmployee };
  };

  const createShiftAssignment: StoreContextValue['createShiftAssignment'] = (input) => {
    const uniqueWeekdays = Array.from(new Set(input.weekdays)).sort((a, b) => a - b);
    if (!input.employeeId || !input.startTime || !input.endTime || uniqueWeekdays.length === 0) {
      return { ok: false, error: 'Completá empleado, horarios y al menos un día de la semana.' };
    }
    const emp = state.employees.find((e) => e.id === input.employeeId);
    if (!emp) return { ok: false, error: 'Empleado no encontrado.' };

    const duplicateShift = state.shiftAssignments.find(
      (s) =>
        s.active &&
        s.employeeId === input.employeeId &&
        s.startTime === input.startTime &&
        s.endTime === input.endTime &&
        s.weekdays.some((d) => uniqueWeekdays.includes(d))
    );
    if (duplicateShift) {
      return {
        ok: false,
        error: `${emp.firstName} ${emp.lastName} ya tiene un turno vigente de ${input.startTime}–${input.endTime} en al menos uno de esos días. Pausá el turno anterior o elegí otro horario o días.`,
      };
    }

    const isOvernight = input.endTime <= input.startTime;
    const shift: ShiftAssignment = {
      id: uid('sh'),
      employeeId: input.employeeId,
      sectorId: input.sectorId,
      position: input.position,
      startTime: input.startTime,
      endTime: input.endTime,
      isOvernight,
      weekdays: uniqueWeekdays,
      effectiveStartDate: input.effectiveStartDate,
      effectiveEndDate: input.effectiveEndDate || undefined,
      assignmentType: input.assignmentType,
      label: input.label.trim() || `Turno ${input.startTime}–${input.endTime}`,
      notes: input.notes?.trim() || undefined,
      createdBy: `${activeUser.firstName} ${activeUser.lastName}`,
      createdAt: new Date().toISOString(),
      active: true,
    };

    setState((prev) => ({
      ...prev,
      shiftAssignments: [shift, ...prev.shiftAssignments],
      notifications: [
        {
          id: uid('notif'),
          title: 'Turno asignado en dotación',
          body: `${emp.firstName} ${emp.lastName} asignado a ${shift.startTime}–${shift.endTime}${
            shift.isOvernight ? ' (nocturno)' : ''
          } en ${shift.position}.`,
          timestamp: new Date().toISOString(),
          read: false,
          severity: 'info',
          targetRoles: ['empleado_operativo', 'supervisor_sector', 'admin_vegen', 'dotacion_raquel'],
          targetApp: 'fichaje',
          targetRecordId: shift.id,
          categoryLabel: 'Dotación · Turno próximo',
        },
        ...prev.notifications,
      ],
      traceabilityLog: pushTrace(
        prev,
        'Dotación',
        `Programó turno ${shift.startTime}–${shift.endTime} para ${emp.firstName} ${emp.lastName} (${shift.assignmentType}).`,
        shift.id
      ),
    }));

    return { ok: true, shift };
  };

  const toggleShiftActive = (shiftId: string) => {
    setState((prev) => ({
      ...prev,
      shiftAssignments: prev.shiftAssignments.map((s) =>
        s.id === shiftId ? { ...s, active: !s.active } : s
      ),
    }));
  };

  const registerClockIn: StoreContextValue['registerClockIn'] = ({
    employeeId,
    shiftAssignmentId,
    deviceContext,
    eventSource,
  }) => {
    const today = getTodayIso();
    const emp = state.employees.find((e) => e.id === employeeId);
    const shift = state.shiftAssignments.find((s) => s.id === shiftAssignmentId);
    if (!emp || !shift) return { ok: false, error: 'Turno o empleado no encontrado.' };

    const existing = state.attendanceRecords.find(
      (r) => r.date === today && r.employeeId === employeeId && r.shiftAssignmentId === shiftAssignmentId
    );
    if (existing?.declaredEntryAt) {
      return {
        ok: false,
        error: 'Ya existe una entrada registrada para este turno hoy. Para ajustes, solicitá corrección a tu supervisor.',
      };
    }

    const nowIso = new Date().toISOString();
    const record: AttendanceRecord = {
      id: existing?.id || uid('att'),
      date: today,
      employeeId,
      shiftAssignmentId,
      sectorId: shift.sectorId,
      position: shift.position,
      scheduledStart: shift.startTime,
      scheduledEnd: shift.endTime,
      status: 'declarado_presente',
      declaredEntryAt: nowIso,
      deviceContext,
      eventSource:
        eventSource ||
        (deviceContext === 'dispositivo_compartido'
          ? 'App Fichaje — Dispositivo compartido (PIN demo)'
          : 'App Fichaje — Dispositivo individual'),
      verifications: existing?.verifications || [],
      hasDiscrepancy: existing?.hasDiscrepancy || false,
    };

    setState((prev) => {
      const others = prev.attendanceRecords.filter((r) => r.id !== record.id);
      return {
        ...prev,
        attendanceRecords: [record, ...others],
        notifications: [
          {
            id: uid('notif'),
            title: 'Verificación de asistencia pendiente',
            body: `${emp.firstName} ${emp.lastName} registró entrada (${shift.position} · ${shift.startTime}–${shift.endTime}).`,
            timestamp: nowIso,
            read: false,
            severity: 'warning',
            targetRoles: ['supervisor_sector', 'admin_vegen', 'deposito_rene'],
            targetApp: 'fichaje',
            targetRecordId: record.id,
            targetTab: 'supervision',
            categoryLabel: 'Fichaje · Pendiente de verificación',
          },
          ...prev.notifications,
        ],
        traceabilityLog: pushTrace(
          prev,
          'Fichaje',
          `${emp.firstName} ${emp.lastName} registró entrada declarada (${deviceContext}).`,
          record.id,
          `${emp.firstName} ${emp.lastName}`
        ),
      };
    });

    return { ok: true, record };
  };

  const registerClockOut: StoreContextValue['registerClockOut'] = ({ employeeId, attendanceRecordId }) => {
    const existing = state.attendanceRecords.find((r) => r.id === attendanceRecordId && r.employeeId === employeeId);
    if (!existing) return { ok: false, error: 'No se encontró un registro de entrada activo.' };
    if (existing.declaredExitAt) {
      return { ok: false, error: 'La salida de este turno ya fue registrada.' };
    }
    const emp = state.employees.find((e) => e.id === employeeId);
    const nowIso = new Date().toISOString();
    const updated: AttendanceRecord = {
      ...existing,
      declaredExitAt: nowIso,
    };

    setState((prev) => ({
      ...prev,
      attendanceRecords: prev.attendanceRecords.map((r) => (r.id === updated.id ? updated : r)),
      traceabilityLog: pushTrace(
        prev,
        'Fichaje',
        `${emp ? `${emp.firstName} ${emp.lastName}` : employeeId} registró salida del turno.`,
        updated.id,
        emp ? `${emp.firstName} ${emp.lastName}` : undefined
      ),
    }));

    return { ok: true, record: updated };
  };

  const recordSupervisorAttendanceVerification: StoreContextValue['recordSupervisorAttendanceVerification'] = ({
    attendanceRecordId,
    employeeId,
    shiftAssignmentId,
    outcome,
    notes,
    correctedEntryAt,
    correctedExitAt,
  }) => {
    const today = getTodayIso();
    const emp = state.employees.find((e) => e.id === employeeId);
    const shift = state.shiftAssignments.find((s) => s.id === shiftAssignmentId);
    if (!emp || !shift) return { ok: false, error: 'Empleado o turno no encontrado.' };

    const existing =
      (attendanceRecordId && state.attendanceRecords.find((r) => r.id === attendanceRecordId)) ||
      state.attendanceRecords.find(
        (r) => r.date === today && r.employeeId === employeeId && r.shiftAssignmentId === shiftAssignmentId
      );

    const nowIso = new Date().toISOString();
    const verification = {
      id: uid('ver'),
      verifiedByEmployeeId: activeUser.id,
      verifiedByName: `${activeUser.firstName} ${activeUser.lastName}`,
      verifiedAt: nowIso,
      outcome,
      notes: notes.trim() || 'Sin observaciones adicionales.',
      correctedEntryAt: correctedEntryAt || undefined,
      correctedExitAt: correctedExitAt || undefined,
    };

    const nextStatus =
      outcome === 'verificado_presente'
        ? 'verificado_presente'
        : outcome === 'ausente'
        ? 'ausente'
        : 'corregido';

    // Preserve declaredEntryAt & declaredExitAt intact; append traceable verification
    const record: AttendanceRecord = existing
      ? {
          ...existing,
          status: nextStatus,
          verifications: [verification, ...existing.verifications],
          hasDiscrepancy: existing.hasDiscrepancy || outcome === 'discrepancia' || outcome === 'correccion',
        }
      : {
          id: uid('att'),
          date: today,
          employeeId,
          shiftAssignmentId,
          sectorId: shift.sectorId,
          position: shift.position,
          scheduledStart: shift.startTime,
          scheduledEnd: shift.endTime,
          status: nextStatus,
          verifications: [verification],
          hasDiscrepancy: outcome === 'discrepancia' || outcome === 'correccion',
        };

    setState((prev) => {
      const others = prev.attendanceRecords.filter((r) => r.id !== record.id);
      return {
        ...prev,
        attendanceRecords: [record, ...others],
        traceabilityLog: pushTrace(
          prev,
          'Fichaje · Supervisión',
          `Registró verificación (${outcome}) para ${emp.firstName} ${emp.lastName}: ${verification.notes}`,
          record.id
        ),
      };
    });

    return { ok: true, record };
  };

  const saveChecklistExecution: StoreContextValue['saveChecklistExecution'] = (params) => {
    const template = state.checklistTemplates.find((t) => t.id === params.templateId);
    if (!template) return { ok: false, error: 'Procedimiento no encontrado.' };

    const performer = state.employees.find((e) => e.id === params.performingEmployeeId);
    const performerName = performer
      ? `${performer.firstName} ${performer.lastName}`
      : `${activeUser.firstName} ${activeUser.lastName}`;
    const nowIso = new Date().toISOString();
    const today = getTodayIso();

    const existing = params.executionId
      ? state.checklistExecutions.find((e) => e.id === params.executionId)
      : undefined;

    const auditEntry = {
      id: uid('aud'),
      timestamp: nowIso,
      actorId: params.performingEmployeeId,
      actorName: performerName,
      action: params.completionStatus === 'enviado' ? 'Checklist enviado' : 'Borrador guardado',
      detail: `Sector ${template.sectorId} · Turno ${params.shiftLabel}`,
    };

    const execution: ChecklistExecution = existing
      ? {
          ...existing,
          values: params.values,
          completionStatus: params.completionStatus,
          submittedAt: params.completionStatus === 'enviado' ? nowIso : existing.submittedAt,
          updatedAt: nowIso,
          auditHistory: [auditEntry, ...existing.auditHistory],
        }
      : {
          id: uid('exec'),
          templateId: template.id,
          templateVersion: template.version,
          templateTitle: template.title,
          date: today,
          shiftAssignmentId: params.shiftAssignmentId,
          shiftLabel: params.shiftLabel,
          sectorId: template.sectorId,
          assignedEmployeeId: params.assignedEmployeeId,
          performingEmployeeId: params.performingEmployeeId,
          registeredByUserId: activeUser.id,
          values: params.values,
          completionStatus: params.completionStatus,
          verificationStatus: 'pendiente',
          submittedAt: params.completionStatus === 'enviado' ? nowIso : undefined,
          updatedAt: nowIso,
          manualAssignmentId: params.manualAssignmentId,
          auditHistory: [auditEntry],
        };

    setState((prev) => {
      const others = prev.checklistExecutions.filter((e) => e.id !== execution.id);
      const nextNotifs: AppNotification[] =
        params.completionStatus === 'enviado'
          ? [
              {
                id: uid('notif'),
                title: 'Checklist enviado para verificación',
                body: `${performerName} completó "${template.title}". Pendiente de control de supervisor.`,
                timestamp: nowIso,
                read: false,
                severity: 'action',
                targetRoles: ['supervisor_sector', 'admin_vegen', 'deposito_rene'],
                targetApp: 'checklists',
                targetRecordId: execution.id,
                targetTab: 'verificacion',
                categoryLabel: 'Checklists · Verificación pendiente',
              },
              ...prev.notifications,
            ]
          : prev.notifications;

      return {
        ...prev,
        checklistExecutions: [execution, ...others],
        notifications: nextNotifs,
        traceabilityLog: pushTrace(
          prev,
          'Checklists',
          `${performerName} ${
            params.completionStatus === 'enviado' ? 'envió' : 'guardó borrador de'
          } "${template.title}" (${template.code} ${template.version}).`,
          execution.id,
          performerName
        ),
      };
    });

    return { ok: true, execution };
  };

  const verifyChecklistExecution: StoreContextValue['verifyChecklistExecution'] = ({
    executionId,
    status,
    notes,
  }) => {
    const nowIso = new Date().toISOString();
    const actorName = `${activeUser.firstName} ${activeUser.lastName}`;
    setState((prev) => {
      const target = prev.checklistExecutions.find((e) => e.id === executionId);
      if (!target) return prev;
      const updated: ChecklistExecution = {
        ...target,
        verificationStatus: status,
        verifiedByEmployeeId: activeUser.id,
        verifiedAt: nowIso,
        verificationNotes: notes.trim() || undefined,
        updatedAt: nowIso,
        auditHistory: [
          {
            id: uid('aud'),
            timestamp: nowIso,
            actorId: activeUser.id,
            actorName,
            action:
              status === 'verificado'
                ? 'Verificado por supervisor'
                : status === 'rechazado'
                ? 'Verificación rechazada'
                : 'Discrepancia / Observación reportada',
            detail: notes.trim() || 'Sin observaciones.',
          },
          ...target.auditHistory,
        ],
      };

      return {
        ...prev,
        checklistExecutions: prev.checklistExecutions.map((e) => (e.id === executionId ? updated : e)),
        traceabilityLog: pushTrace(
          prev,
          'Checklists · Supervisión',
          `Marcó "${target.templateTitle}" como ${status}.`,
          executionId
        ),
      };
    });
  };

  const createManualChecklistAssignment: StoreContextValue['createManualChecklistAssignment'] = ({
    templateId,
    assignedEmployeeId,
    shiftLabel,
    reason,
  }) => {
    const template = state.checklistTemplates.find((t) => t.id === templateId);
    const emp = state.employees.find((e) => e.id === assignedEmployeeId);
    if (!template || !emp) return { ok: false, error: 'Procedimiento o empleado inválido.' };
    if (!reason.trim()) return { ok: false, error: 'Indicá el motivo de la reasignación manual.' };

    const nowIso = new Date().toISOString();
    const assignment: ManualChecklistAssignment = {
      id: uid('masg'),
      date: getTodayIso(),
      templateId,
      assignedEmployeeId,
      sectorId: template.sectorId,
      shiftLabel: shiftLabel.trim() || 'Turno del día',
      assignedByEmployeeId: activeUser.id,
      assignedAt: nowIso,
      reason: reason.trim(),
    };

    setState((prev) => ({
      ...prev,
      manualChecklistAssignments: [assignment, ...prev.manualChecklistAssignments],
      notifications: [
        {
          id: uid('notif'),
          title: 'Checklist reasignado manualmente',
          body: `${activeUser.firstName} ${activeUser.lastName} asignó "${template.title}" a ${emp.firstName} ${emp.lastName}. Motivo: ${assignment.reason}`,
          timestamp: nowIso,
          read: false,
          severity: 'action',
          targetRoles: ['empleado_operativo', 'supervisor_sector', 'admin_vegen'],
          targetApp: 'checklists',
          targetRecordId: template.id,
          targetTab: 'mis_checklists',
          categoryLabel: 'Checklists · Reasignación manual',
        },
        ...prev.notifications,
      ],
      traceabilityLog: pushTrace(
        prev,
        'Checklists · Reasignación',
        `Reasignó manualmente "${template.title}" a ${emp.firstName} ${emp.lastName} (sin alterar puesto permanente).`,
        assignment.id
      ),
    }));

    return { ok: true, assignment };
  };

  // Single reusable inventory count service used by BOTH App Inventarios and App Compras Stage B!
  const recordPhysicalCount: StoreContextValue['recordPhysicalCount'] = ({
    productId,
    countedQty,
    observation,
    sourceType,
    sourcePurchaseRequestId,
    countedByEmployee,
  }) => {
    if (Number.isNaN(countedQty) || countedQty < 0) {
      return { ok: false, error: 'La cantidad física debe ser cero o mayor.' };
    }
    const product = state.products.find((p) => p.id === productId);
    if (!product) return { ok: false, error: 'Producto no encontrado.' };

    const actor = countedByEmployee || activeUser;
    const actorName = `${actor.firstName} ${actor.lastName}`;
    const nowIso = new Date().toISOString();
    const discrepancy = Number((countedQty - product.recordedStock).toFixed(2));
    const hasDiff = Math.abs(discrepancy) > 0.001;

    const count: InventoryCountRecord = {
      id: uid('cnt'),
      productId: product.id,
      storageLocationId: product.storageLocationId,
      expectedStock: product.recordedStock,
      countedQty,
      unit: product.unit,
      discrepancy,
      countedByEmployeeId: actor.id,
      countedByName: actorName,
      countedAt: nowIso,
      sourceType,
      sourcePurchaseRequestId,
      observation: observation?.trim() || undefined,
      reconciliationStatus: hasDiff ? 'pendiente_ajuste' : 'sin_diferencia',
    };

    // IMPORTANT: Never silently overwrite recordedStock when there is a discrepancy!
    setState((prev) => ({
      ...prev,
      inventoryCounts: [count, ...prev.inventoryCounts],
      products: prev.products.map((p) =>
        p.id === product.id
          ? {
              ...p,
              lastPhysicalCountAt: nowIso,
              lastPhysicalCountQty: countedQty,
              verificationStatus: hasDiff ? 'pendiente_conciliacion' : 'verificado',
            }
          : p
      ),
      traceabilityLog: pushTrace(
        prev,
        'Inventarios',
        `Conteo físico de ${product.name}: ${countedQty} ${product.unit} (registrado: ${product.recordedStock} ${product.unit}, dif: ${discrepancy > 0 ? '+' : ''}${discrepancy}).`,
        count.id,
        actorName
      ),
    }));

    return { ok: true, count };
  };

  const reconcileInventoryCount = (countId: string, notes?: string) => {
    const count = state.inventoryCounts.find((c) => c.id === countId);
    if (!count || count.reconciliationStatus !== 'pendiente_ajuste') return;
    const product = state.products.find((p) => p.id === count.productId);
    if (!product) return;

    const nowIso = new Date().toISOString();
    const actorName = `${activeUser.firstName} ${activeUser.lastName}`;
    const delta = Number((count.countedQty - product.recordedStock).toFixed(2));

    const movement: StockMovement = {
      id: uid('mov'),
      productId: product.id,
      storageLocationId: product.storageLocationId,
      type: 'ajuste_inventario',
      quantityDelta: delta,
      unit: product.unit,
      previousStock: product.recordedStock,
      resultingStock: count.countedQty,
      actorEmployeeId: activeUser.id,
      actorName,
      timestamp: nowIso,
      referenceId: count.id,
      sourceApp: 'App Inventarios',
      notes: notes?.trim() || `Conciliación autorizada de conteo físico ${count.id}.`,
    };

    setState((prev) => ({
      ...prev,
      inventoryCounts: prev.inventoryCounts.map((c) =>
        c.id === countId
          ? {
              ...c,
              reconciliationStatus: 'conciliado',
              reconciledByName: actorName,
              reconciledAt: nowIso,
            }
          : c
      ),
      products: prev.products.map((p) =>
        p.id === product.id
          ? {
              ...p,
              recordedStock: count.countedQty,
              lastPhysicalCountAt: count.countedAt,
              lastPhysicalCountQty: count.countedQty,
              verificationStatus: 'verificado',
            }
          : p
      ),
      stockMovements: [movement, ...prev.stockMovements],
      traceabilityLog: pushTrace(
        prev,
        'Inventarios · Conciliación',
        `Concilió ajuste de ${product.name} (${product.recordedStock} → ${count.countedQty} ${product.unit}).`,
        movement.id
      ),
    }));
  };

  const submitPurchaseRequest: StoreContextValue['submitPurchaseRequest'] = ({
    sectorId,
    requestedByEmployee,
    generalNotes,
    items,
  }) => {
    if (items.length === 0) {
      return { ok: false, error: 'Agregá al menos un producto a la solicitud.' };
    }
    const nowIso = new Date().toISOString();
    const seq = String(85 + state.purchaseRequests.length).padStart(4, '0');
    const code = `SOL-2026-${seq}`;
    const sectorName = state.sectors.find((s) => s.id === sectorId)?.shortName || sectorId;

    const request: PurchaseRequest = {
      id: uid('pr'),
      code,
      sectorId,
      requestedByEmployeeId: requestedByEmployee.id,
      requestedByName: `${requestedByEmployee.firstName} ${requestedByEmployee.lastName}`,
      submittedAt: nowIso,
      status: 'pendiente_verificacion',
      generalNotes: generalNotes?.trim() || undefined,
      items: items.map((it) => ({
        id: uid('pri'),
        productId: it.productId,
        requestedQty: it.requestedQty,
        unit: it.unit,
        requestNotes: it.requestNotes?.trim() || undefined,
      })),
      purchaseOrderIds: [],
    };

    setState((prev) => ({
      ...prev,
      purchaseRequests: [request, ...prev.purchaseRequests],
      notifications: [
        {
          id: uid('notif'),
          title: `Nueva solicitud de compra — ${sectorName}`,
          body: `${request.requestedByName} envió ${code} (${request.items.length} ítems). Pendiente de verificación física de René.`,
          timestamp: nowIso,
          read: false,
          severity: 'action',
          targetRoles: ['deposito_rene', 'admin_vegen'],
          targetApp: 'compras',
          targetRecordId: request.id,
          targetTab: 'verificacion',
          categoryLabel: 'Compras · Solicitud para René',
        },
        ...prev.notifications,
      ],
      traceabilityLog: pushTrace(
        prev,
        'Compras · Solicitud',
        `${request.requestedByName} envió ${code} (${sectorName}, ${request.items.length} productos).`,
        code,
        request.requestedByName
      ),
    }));

    return { ok: true, request };
  };

  // Addendum Stage B: René enters ONLY physically counted qty; creates real InventoryCountRecords!
  const submitPhysicalVerificationForRequest: StoreContextValue['submitPhysicalVerificationForRequest'] = ({
    requestId,
    counts,
  }) => {
    const request = state.purchaseRequests.find((r) => r.id === requestId);
    if (!request) return { ok: false, error: 'Solicitud no encontrada.' };

    const nowIso = new Date().toISOString();
    const actorName = `${activeUser.firstName} ${activeUser.lastName}`;
    const createdCounts: InventoryCountRecord[] = [];
    const productUpdates = new Map<
      string,
      { lastPhysicalCountAt: string; lastPhysicalCountQty: number; verificationStatus: 'verificado' | 'pendiente_conciliacion' }
    >();

    const updatedItems = request.items.map((item) => {
      const entry = counts.find((c) => c.itemId === item.id);
      if (!entry) return item;
      const product = state.products.find((p) => p.id === item.productId);
      if (!product) return item;

      const discrepancy = Number((entry.verifiedStockQty - product.recordedStock).toFixed(2));
      const hasDiff = Math.abs(discrepancy) > 0.001;
      const countRecord: InventoryCountRecord = {
        id: uid('cnt'),
        productId: product.id,
        storageLocationId: product.storageLocationId,
        expectedStock: product.recordedStock,
        countedQty: entry.verifiedStockQty,
        unit: product.unit,
        discrepancy,
        countedByEmployeeId: activeUser.id,
        countedByName: actorName,
        countedAt: nowIso,
        sourceType: 'verificacion_compra',
        sourcePurchaseRequestId: request.code,
        observation: entry.notes?.trim() || `Verificación física por solicitud ${request.code}.`,
        reconciliationStatus: hasDiff ? 'pendiente_ajuste' : 'sin_diferencia',
      };

      createdCounts.push(countRecord);
      productUpdates.set(product.id, {
        lastPhysicalCountAt: nowIso,
        lastPhysicalCountQty: entry.verifiedStockQty,
        verificationStatus: hasDiff ? 'pendiente_conciliacion' : 'verificado',
      });

      return {
        ...item,
        verifiedStockQty: entry.verifiedStockQty,
        verifiedCountRecordId: countRecord.id,
        verificationNotes: entry.notes?.trim() || undefined,
        verifiedAt: nowIso,
        decisionStatus: 'pendiente' as const,
      };
    });

    const updatedRequest: PurchaseRequest = {
      ...request,
      status: 'pendiente_aprobacion',
      items: updatedItems,
      verifiedByEmployeeId: activeUser.id,
      verifiedByName: actorName,
      verifiedAt: nowIso,
    };

    setState((prev) => ({
      ...prev,
      purchaseRequests: prev.purchaseRequests.map((r) => (r.id === requestId ? updatedRequest : r)),
      inventoryCounts: [...createdCounts, ...prev.inventoryCounts],
      products: prev.products.map((p) => {
        const upd = productUpdates.get(p.id);
        return upd ? { ...p, ...upd } : p;
      }),
      notifications: [
        {
          id: uid('notif'),
          title: `Verificación física completada — ${request.code}`,
          body: `${actorName} registró los conteos físicos de ${request.code}. Lista para decisión final de Pablo.`,
          timestamp: nowIso,
          read: false,
          severity: 'warning',
          targetRoles: ['gerencia_pablo', 'admin_vegen'],
          targetApp: 'compras',
          targetRecordId: request.id,
          targetTab: 'aprobacion',
          categoryLabel: 'Compras · Listo para Pablo',
        },
        ...prev.notifications,
      ],
      traceabilityLog: pushTrace(
        prev,
        'Compras · Verificación física',
        `${actorName} verificó físicamente ${createdCounts.length} productos en ${request.code} y generó registros en Inventarios.`,
        request.code
      ),
    }));

    return { ok: true, request: updatedRequest };
  };

  // Addendum Stage C: Pablo decides final purchase quantity (can be 0, less, equal, or more than requested)
  const submitPabloDecision: StoreContextValue['submitPabloDecision'] = ({
    requestId,
    summaryNotes,
    decisions,
  }) => {
    const request = state.purchaseRequests.find((r) => r.id === requestId);
    if (!request) return { ok: false, error: 'Solicitud no encontrada.' };

    const nowIso = new Date().toISOString();
    const actorName = `${activeUser.firstName} ${activeUser.lastName}`;

    const updatedItems = request.items.map((item) => {
      const dec = decisions.find((d) => d.itemId === item.id);
      if (!dec) return item;
      return {
        ...item,
        approvedQty: dec.decisionStatus === 'rechazado' ? 0 : Math.max(0, dec.approvedQty),
        decisionStatus: dec.decisionStatus,
        decisionReason: dec.reason?.trim() || undefined,
      };
    });

    const hasAnyApprovedPositive = updatedItems.some(
      (i) => i.decisionStatus === 'aprobado' && (i.approvedQty || 0) > 0
    );

    const updatedRequest: PurchaseRequest = {
      ...request,
      status: hasAnyApprovedPositive ? 'aprobada' : 'rechazada',
      items: updatedItems,
      decidedByEmployeeId: activeUser.id,
      decidedByName: actorName,
      decidedAt: nowIso,
      decisionSummaryNotes: summaryNotes?.trim() || undefined,
    };

    setState((prev) => ({
      ...prev,
      purchaseRequests: prev.purchaseRequests.map((r) => (r.id === requestId ? updatedRequest : r)),
      notifications: [
        {
          id: uid('notif'),
          title: hasAnyApprovedPositive
            ? `Compra aprobada por Gerencia — ${request.code}`
            : `Solicitud cerrada sin compra — ${request.code}`,
          body: hasAnyApprovedPositive
            ? `${actorName} definió cantidades finales en ${request.code}. René puede emitir las órdenes por proveedor.`
            : `${actorName} resolvió no realizar compras para ${request.code}.`,
          timestamp: nowIso,
          read: false,
          severity: hasAnyApprovedPositive ? 'success' : 'info',
          targetRoles: ['deposito_rene', 'admin_vegen', 'gerencia_pablo'],
          targetApp: 'compras',
          targetRecordId: request.id,
          targetTab: 'ordenes',
          categoryLabel: 'Compras · Decisión de Pablo',
        },
        ...prev.notifications,
      ],
      traceabilityLog: pushTrace(
        prev,
        'Compras · Aprobación Pablo',
        `${actorName} resolvió ${request.code} (${updatedRequest.status}).`,
        request.code
      ),
    }));

    return { ok: true, request: updatedRequest };
  };

  // Addendum Stage D: René generates supplier Purchase Order using APPROVED quantities only
  const createSupplierPurchaseOrder: StoreContextValue['createSupplierPurchaseOrder'] = ({
    requestId,
    supplierId,
    productIds,
  }) => {
    const request = state.purchaseRequests.find((r) => r.id === requestId);
    const supplier = state.suppliers.find((s) => s.id === supplierId);
    if (!request || !supplier) return { ok: false, error: 'Solicitud o proveedor inválido.' };

    const selectedItems = request.items.filter(
      (i) => productIds.includes(i.productId) && i.decisionStatus === 'aprobado' && (i.approvedQty || 0) > 0
    );
    if (selectedItems.length === 0) {
      return { ok: false, error: 'No hay ítems aprobados con cantidad mayor a cero para incluir.' };
    }

    const nowIso = new Date().toISOString();
    const seq = String(142 + state.purchaseOrders.length).padStart(4, '0');
    const code = `OC-2026-${seq}`;

    const orderItems = selectedItems.map((it) => {
      const prod = state.products.find((p) => p.id === it.productId);
      return {
        productId: it.productId,
        productName: prod?.name || it.productId,
        unit: it.unit,
        requestedQty: it.requestedQty,
        verifiedStockQty: it.verifiedStockQty ?? prod?.recordedStock ?? 0,
        approvedQty: it.approvedQty || 0,
        unitCostArs: prod?.unitCostArs || 0,
        sourceRequestId: request.code,
      };
    });

    const totalEstimatedArs = orderItems.reduce((sum, i) => sum + i.approvedQty * i.unitCostArs, 0);
    const countIds = selectedItems
      .map((i) => i.verifiedCountRecordId)
      .filter((id): id is string => Boolean(id));

    const order: PurchaseOrder = {
      id: uid('po'),
      code,
      supplierId: supplier.id,
      supplierName: supplier.name,
      createdByEmployeeId: activeUser.id,
      createdByName: `${activeUser.firstName} ${activeUser.lastName}`,
      createdAt: nowIso,
      status: 'borrador',
      sourceRequestIds: [request.code],
      sourceInventoryCountIds: countIds,
      approvedByName: request.decidedByName || 'Pablo Echeverría',
      approvedAt: request.decidedAt || nowIso,
      items: orderItems,
      totalEstimatedArs,
    };

    setState((prev) => ({
      ...prev,
      purchaseOrders: [order, ...prev.purchaseOrders],
      purchaseRequests: prev.purchaseRequests.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: 'orden_generada',
              purchaseOrderIds: [...r.purchaseOrderIds, order.code],
            }
          : r
      ),
      notifications: [
        {
          id: uid('notif'),
          title: `Orden de compra pendiente de despacho — ${code}`,
          body: `Orden ${code} para ${supplier.name} lista para descargar PDF y enviar al proveedor.`,
          timestamp: nowIso,
          read: false,
          severity: 'info',
          targetRoles: ['deposito_rene', 'admin_vegen'],
          targetApp: 'compras',
          targetRecordId: order.id,
          targetTab: 'ordenes',
          categoryLabel: 'Compras · Orden de compra',
        },
        ...prev.notifications,
      ],
      traceabilityLog: pushTrace(
        prev,
        'Compras · Orden de compra',
        `Generó ${code} para ${supplier.name} (${orderItems.length} ítems según cantidades aprobadas por ${order.approvedByName}).`,
        code
      ),
    }));

    return { ok: true, order };
  };

  const markOrderPdfGenerated = (orderId: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      purchaseOrders: prev.purchaseOrders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              pdfGeneratedAt: nowIso,
              status: o.status === 'borrador' ? 'pdf_generado' : o.status,
            }
          : o
      ),
    }));
  };

  const recordOrderDispatch = (orderId: string, channel: 'whatsapp' | 'email' | 'manual', note: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const order = prev.purchaseOrders.find((o) => o.id === orderId);
      if (!order) return prev;
      return {
        ...prev,
        purchaseOrders: prev.purchaseOrders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: 'enviada_manualmente',
                dispatchChannel: channel,
                dispatchedAt: nowIso,
                dispatchNote: note.trim() || `Marcada manualmente como enviada vía ${channel}.`,
              }
            : o
        ),
        traceabilityLog: pushTrace(
          prev,
          'Compras · Despacho',
          `Registró envío manual de ${order.code} vía ${channel}.`,
          order.code
        ),
      };
    });
  };

  const recordOrderGoodsReceipt = (orderId: string) => {
    const order = state.purchaseOrders.find((o) => o.id === orderId);
    if (!order || order.status === 'recibida_completa') return;

    const nowIso = new Date().toISOString();
    const actorName = `${activeUser.firstName} ${activeUser.lastName}`;
    const newMovements: StockMovement[] = [];
    const stockDeltaMap = new Map<string, number>();

    order.items.forEach((item) => {
      const product = state.products.find((p) => p.id === item.productId);
      if (!product) return;
      const prevStock = product.recordedStock;
      const nextStock = Number((prevStock + item.approvedQty).toFixed(2));
      stockDeltaMap.set(product.id, nextStock);
      newMovements.push({
        id: uid('mov'),
        productId: product.id,
        storageLocationId: product.storageLocationId,
        type: 'entrada_compra',
        quantityDelta: item.approvedQty,
        unit: product.unit,
        previousStock: prevStock,
        resultingStock: nextStock,
        actorEmployeeId: activeUser.id,
        actorName,
        timestamp: nowIso,
        referenceId: order.code,
        sourceApp: 'App Compras',
        notes: `Recepción de mercadería de ${order.supplierName} (${order.code}).`,
      });
    });

    setState((prev) => ({
      ...prev,
      purchaseOrders: prev.purchaseOrders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'recibida_completa',
              receivedAt: nowIso,
              receivedByName: actorName,
              items: o.items.map((it) => ({ ...it, receivedQty: it.approvedQty })),
            }
          : o
      ),
      products: prev.products.map((p) =>
        stockDeltaMap.has(p.id)
          ? { ...p, recordedStock: stockDeltaMap.get(p.id)! }
          : p
      ),
      stockMovements: [...newMovements, ...prev.stockMovements],
      traceabilityLog: pushTrace(
        prev,
        'Compras · Recepción',
        `Registró recepción completa de ${order.code} e ingresó stock en Inventarios.`,
        order.code
      ),
    }));
  };

  // App 7: Mermas y Desperdicios with single traceable stock deduction (never double-deducts)
  const recordWasteOrYieldLoss: StoreContextValue['recordWasteOrYieldLoss'] = (params) => {
    const product = state.products.find((p) => p.id === params.productId);
    if (!product) return { ok: false, error: 'Producto no encontrado.' };

    const regActor = params.registeringEmployee || activeUser;
    const respActor = state.employees.find((e) => e.id === params.responsibleEmployeeId) || regActor;

    let lossQty = 0;
    let lossPercentage: number | undefined;
    let yieldPercentage: number | undefined;

    if (params.kind === 'merma') {
      const init = params.initialQty ?? 0;
      const usable = params.usableQty ?? 0;
      if (init <= 0 || usable < 0 || usable > init) {
        return { ok: false, error: 'Verificá la cantidad inicial y la cantidad útil (útil no puede superar a la inicial).' };
      }
      lossQty = Number((init - usable).toFixed(3));
      lossPercentage = Number(((lossQty / init) * 100).toFixed(1));
      yieldPercentage = Number(((usable / init) * 100).toFixed(1));
    } else {
      lossQty = Number((params.lossQty ?? 0).toFixed(3));
      if (lossQty <= 0) return { ok: false, error: 'Ingresá una cantidad válida mayor a cero.' };
    }

    const nowIso = new Date().toISOString();
    const seq = String(42 + state.wasteLossRecords.length).padStart(4, '0');
    const code = params.kind === 'merma' ? `MER-2026-${seq}` : `DES-2026-${seq}`;
    const movementId = uid('mov');

    const prevStock = product.recordedStock;
    const nextStock = Number(Math.max(0, prevStock - lossQty).toFixed(2));
    const estimatedCostArs = Math.round(lossQty * product.unitCostArs);

    const record: WasteLossRecord = {
      id: uid('wl'),
      code,
      kind: params.kind,
      productId: product.id,
      sectorId: params.sectorId,
      unit: params.unit,
      initialQty: params.kind === 'merma' ? params.initialQty : undefined,
      usableQty: params.kind === 'merma' ? params.usableQty : undefined,
      lossQty,
      lossPercentage,
      yieldPercentage,
      processName: params.kind === 'merma' ? params.processName : undefined,
      wasteCause: params.kind === 'desperdicio' ? params.wasteCause : undefined,
      occurrenceDate: params.occurrenceDate,
      observation: params.observation.trim(),
      evidenceNote: params.evidenceNote?.trim() || undefined,
      registeredByEmployeeId: regActor.id,
      registeredByName: `${regActor.firstName} ${regActor.lastName}`,
      responsibleEmployeeId: respActor.id,
      responsibleEmployeeName: `${respActor.firstName} ${respActor.lastName}`,
      registeredAt: nowIso,
      sourceApp: 'app_mermas',
      estimatedCostArs,
      linkedStockMovementId: movementId,
    };

    const movement: StockMovement = {
      id: movementId,
      productId: product.id,
      storageLocationId: product.storageLocationId,
      type: params.kind === 'merma' ? 'egreso_merma' : 'egreso_desperdicio',
      quantityDelta: -lossQty,
      unit: product.unit,
      previousStock: prevStock,
      resultingStock: nextStock,
      actorEmployeeId: regActor.id,
      actorName: record.registeredByName,
      timestamp: nowIso,
      referenceId: code,
      sourceApp: 'App Mermas y desperdicios',
      notes:
        params.kind === 'merma'
          ? `Merma en ${params.processName || 'proceso'} (rendimiento ${yieldPercentage}%). Responsable: ${record.responsibleEmployeeName}.`
          : `Desperdicio (${params.wasteCause || 'Otro'}). Responsable: ${record.responsibleEmployeeName}.`,
    };

    setState((prev) => {
      // Guard against duplicate stock deduction for the same code
      const alreadyDeducted = prev.stockMovements.some((m) => m.referenceId === code);
      return {
        ...prev,
        wasteLossRecords: [record, ...prev.wasteLossRecords],
        stockMovements: alreadyDeducted ? prev.stockMovements : [movement, ...prev.stockMovements],
        products: alreadyDeducted
          ? prev.products
          : prev.products.map((p) => (p.id === product.id ? { ...p, recordedStock: nextStock } : p)),
        traceabilityLog: pushTrace(
          prev,
          'Mermas y desperdicios',
          `Registró ${params.kind} ${code} de ${product.name}: -${lossQty} ${params.unit} (movimiento único ${movementId}).`,
          code,
          record.registeredByName
        ),
      };
    });

    return { ok: true, record };
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const resetDemoData = () => {
    const fresh = createInitialSeedState();
    setState(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  };

  return (
    <StoreContext.Provider
      value={{
        state,
        activeUser,
        activeRole,
        setActiveUserById,
        setActiveUserByRole,
        canAccessApp,
        createEmployee,
        createShiftAssignment,
        toggleShiftActive,
        registerClockIn,
        registerClockOut,
        recordSupervisorAttendanceVerification,
        saveChecklistExecution,
        verifyChecklistExecution,
        createManualChecklistAssignment,
        recordPhysicalCount,
        reconcileInventoryCount,
        submitPurchaseRequest,
        submitPhysicalVerificationForRequest,
        submitPabloDecision,
        createSupplierPurchaseOrder,
        markOrderPdfGenerated,
        recordOrderDispatch,
        recordOrderGoodsReceipt,
        recordWasteOrYieldLoss,
        markNotificationRead,
        markAllNotificationsRead,
        resetDemoData,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore debe usarse dentro de StoreProvider');
  return ctx;
}
