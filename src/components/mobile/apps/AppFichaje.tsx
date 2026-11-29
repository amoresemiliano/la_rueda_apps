import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  LogIn,
  LogOut,
  ShieldCheck,
  UserX,
} from 'lucide-react';
import {
  formatShiftWeekdays,
  getTodayIso,
  WEEKDAY_LABELS,
} from '../../../data/seedData';
import { useStore } from '../../../data/store';
import {
  AttendanceStatus,
  DeepLinkTarget,
  DeviceAccessMode,
  Employee,
  RoleId,
} from '../../../types/domain';
import { SharedDevicePinGate } from '../SharedDevicePinGate';

interface AppFichajeProps {
  accessMode: DeviceAccessMode;
  sharedEmployee: Employee | null;
  onIdentifiedSharedEmployee: (emp: Employee) => void;
  onClearSharedEmployee: () => void;
  initialTab?: string;
  effectiveRole?: RoleId;
  onNavigate: (target: DeepLinkTarget) => void;
}

const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, { label: string; color: string }> = {
  programado: { label: 'Programado', color: 'text-slate-600' },
  declarado_presente: { label: 'Declarado presente', color: 'text-amber-700' },
  verificado_presente: { label: 'Verificado presente', color: 'text-emerald-700' },
  ausente: { label: 'Ausente', color: 'text-red-700' },
  corregido: { label: 'Corregido / Discrepancia', color: 'text-amber-700' },
};

export const AppFichaje: React.FC<AppFichajeProps> = ({
  accessMode,
  sharedEmployee,
  onIdentifiedSharedEmployee,
  onClearSharedEmployee,
  initialTab,
  effectiveRole,
  onNavigate,
}) => {
  const {
    state,
    activeUser,
    activeRole,
    registerClockIn,
    registerClockOut,
    recordSupervisorAttendanceVerification,
  } = useStore();

  const role = effectiveRole || activeRole;
  const canSupervise =
    role === 'admin_vegen' ||
    role === 'supervisor_sector' ||
    role === 'deposito_rene' ||
    role === 'gerencia_pablo' ||
    role === 'rrhh_ramiro';

  const [tab, setTab] = useState<'fichar' | 'supervision'>(
    initialTab === 'supervision' && canSupervise ? 'supervision' : 'fichar'
  );
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Supervisor action form state
  const [verifyingTarget, setVerifyingTarget] = useState<{
    attendanceRecordId?: string;
    employeeId: string;
    shiftAssignmentId: string;
    employeeName: string;
    outcome: 'verificado_presente' | 'ausente' | 'discrepancia' | 'correccion';
  } | null>(null);
  const [verifyNotes, setVerifyNotes] = useState('');
  const [correctedTime, setCorrectedTime] = useState('');

  const today = getTodayIso();
  const todayWeekday = new Date().getDay();

  // Acting employee for clock-in/out
  const actingEmployee =
    accessMode === 'dispositivo_compartido' ? sharedEmployee : activeUser;

  const employeeShift = useMemo(() => {
    if (!actingEmployee) return undefined;
    return (
      state.shiftAssignments.find(
        (s) => s.active && s.employeeId === actingEmployee.id && s.weekdays.includes(todayWeekday)
      ) ||
      state.shiftAssignments.find((s) => s.active && s.employeeId === actingEmployee.id)
    );
  }, [actingEmployee, state.shiftAssignments, todayWeekday]);

  const todayRecord = useMemo(() => {
    if (!actingEmployee || !employeeShift) return undefined;
    return state.attendanceRecords.find(
      (r) =>
        r.date === today &&
        r.employeeId === actingEmployee.id &&
        r.shiftAssignmentId === employeeShift.id
    );
  }, [actingEmployee, employeeShift, state.attendanceRecords, today]);

  const applicableChecklists = useMemo(() => {
    if (!actingEmployee) return [];
    const manualIds = new Set(
      state.manualChecklistAssignments
        .filter((m) => m.date === today && m.assignedEmployeeId === actingEmployee.id)
        .map((m) => m.templateId)
    );
    return state.checklistTemplates.filter(
      (tpl) =>
        manualIds.has(tpl.id) ||
        (tpl.sectorId === actingEmployee.sectorId &&
          (tpl.positions.length === 0 || tpl.positions.includes(actingEmployee.position)))
    );
  }, [actingEmployee, state.checklistTemplates, state.manualChecklistAssignments, today]);

  const handleClockIn = () => {
    if (!actingEmployee || !employeeShift) return;
    setFeedback(null);
    const res = registerClockIn({
      employeeId: actingEmployee.id,
      shiftAssignmentId: employeeShift.id,
      deviceContext: accessMode,
    });
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error });
    } else {
      setFeedback({
        type: 'ok',
        text: `Entrada registrada a las ${new Date(
          res.record.declaredEntryAt!
        ).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}.`,
      });
    }
  };

  const handleClockOut = () => {
    if (!actingEmployee || !todayRecord) return;
    setFeedback(null);
    const res = registerClockOut({
      employeeId: actingEmployee.id,
      attendanceRecordId: todayRecord.id,
    });
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error });
    } else {
      setFeedback({
        type: 'ok',
        text: `Salida registrada a las ${new Date(
          res.record.declaredExitAt!
        ).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}.`,
      });
    }
  };

  // Scheduled shifts for supervisor verification view
  const scheduledTodayList = useMemo(() => {
    return state.shiftAssignments
      .filter((s) => s.active)
      .map((shift) => {
        const emp = state.employees.find((e) => e.id === shift.employeeId);
        const rec = state.attendanceRecords.find(
          (r) =>
            r.date === today &&
            r.employeeId === shift.employeeId &&
            r.shiftAssignmentId === shift.id
        );
        return { shift, emp, rec };
      })
      .filter((item) => Boolean(item.emp));
  }, [state.shiftAssignments, state.employees, state.attendanceRecords, today]);

  const handleSaveVerification = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyingTarget) return;
    const res = recordSupervisorAttendanceVerification({
      attendanceRecordId: verifyingTarget.attendanceRecordId,
      employeeId: verifyingTarget.employeeId,
      shiftAssignmentId: verifyingTarget.shiftAssignmentId,
      outcome: verifyingTarget.outcome,
      notes: verifyNotes,
      correctedEntryAt: correctedTime ? `${today}T${correctedTime}:00.000Z` : undefined,
    });
    if (res.ok) {
      setVerifyingTarget(null);
      setVerifyNotes('');
      setCorrectedTime('');
      setFeedback({
        type: 'ok',
        text: `Verificación registrada para ${verifyingTarget.employeeName}. Se preservó el evento original en el historial.`,
      });
    }
  };

  return (
    <div className="px-4 py-4 space-y-4">
      {canSupervise && (
        <div className="grid grid-cols-2 gap-1 p-1 bg-emerald-50 border border-emerald-200/80 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setTab('fichar');
              setFeedback(null);
            }}
            className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors ${
              tab === 'fichar' ? 'bg-emerald-700 text-white shadow-xs' : 'text-emerald-900/75'
            }`}
          >
            Registro de turno
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('supervision');
              setFeedback(null);
            }}
            className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors ${
              tab === 'supervision' ? 'bg-emerald-700 text-white shadow-xs' : 'text-emerald-900/75'
            }`}
          >
            Supervisión ({scheduledTodayList.length})
          </button>
        </div>
      )}

      {tab === 'fichar' ? (
        accessMode === 'dispositivo_compartido' && !sharedEmployee ? (
          <SharedDevicePinGate
            title="Fichaje en dispositivo compartido"
            subtitle="Ingresá tu PIN de 4 dígitos para consultar tu turno y registrar entrada o salida."
            onIdentified={(emp) => {
              setFeedback(null);
              onIdentifiedSharedEmployee(emp);
            }}
          />
        ) : actingEmployee ? (
          <div className="space-y-4">
            {/* Employee & Shift Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
              <div>
                <div className="text-xs text-slate-500">Personal identificado</div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">
                  {actingEmployee.firstName} {actingEmployee.lastName}
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  {state.sectors.find((s) => s.id === actingEmployee.sectorId)?.name} ·{' '}
                  {actingEmployee.position}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3">
                {employeeShift ? (
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="text-xs text-slate-500">
                        {employeeShift.weekdays.includes(todayWeekday)
                          ? `Turno de hoy (${WEEKDAY_LABELS[todayWeekday].full})`
                          : 'Turno habitual asignado'}
                      </div>
                      <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                        {employeeShift.startTime}–{employeeShift.endTime}
                        {employeeShift.isOvernight ? ' (nocturno)' : ''}
                      </div>
                      <div className="text-xs font-medium text-slate-700">
                        {formatShiftWeekdays(employeeShift.weekdays)}
                      </div>
                      <div className="text-[11px] text-slate-500">{employeeShift.label}</div>
                    </div>
                    <Clock className="w-6 h-6 text-slate-400 shrink-0 mt-0.5" />
                  </div>
                ) : (
                  <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3">
                    No tenés un turno activo asignado en Dotación todavía. Solicitá a Raquel que programe tu turno.
                  </div>
                )}
              </div>

              {todayRecord && (
                <div className="border-t border-slate-100 pt-3 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Estado actual</span>
                    <span className={`font-semibold ${ATTENDANCE_STATUS_LABELS[todayRecord.status].color}`}>
                      {ATTENDANCE_STATUS_LABELS[todayRecord.status].label}
                    </span>
                  </div>
                  {todayRecord.declaredEntryAt && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Entrada declarada</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {new Date(todayRecord.declaredEntryAt).toLocaleTimeString('es-AR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  )}
                  {todayRecord.declaredExitAt && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Salida declarada</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {new Date(todayRecord.declaredExitAt).toLocaleTimeString('es-AR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {feedback && (
              <div
                role="status"
                className={`rounded-xl px-3.5 py-3 text-xs font-medium flex items-start gap-2 border ${
                  feedback.type === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                {feedback.type === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            {/* Primary Clock-In / Clock-Out action */}
            {employeeShift && !todayRecord?.declaredEntryAt && (
              <button
                type="button"
                onClick={handleClockIn}
                className="w-full min-h-[54px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] text-white text-base font-bold inline-flex items-center justify-center gap-2 transition-all"
              >
                <LogIn className="w-5 h-5" />
                Registrar entrada
              </button>
            )}

            {todayRecord?.declaredEntryAt && !todayRecord.declaredExitAt && (
              <button
                type="button"
                onClick={handleClockOut}
                className="w-full min-h-[52px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Registrar salida del turno
              </button>
            )}

            {/* Post clock-in checklists check */}
            {todayRecord?.declaredEntryAt && (
              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-900">
                    Procedimientos asignados al turno
                  </h3>
                  <ClipboardCheck className="w-4 h-4 text-emerald-700" />
                </div>

                {applicableChecklists.length > 0 ? (
                  <div className="space-y-2">
                    {applicableChecklists.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() =>
                          onNavigate({
                            app: 'checklists',
                            recordId: tpl.id,
                            mobileTab: 'mis_checklists',
                          })
                        }
                        className="w-full text-left p-3 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
                      >
                        <div className="text-xs font-bold text-slate-900">{tpl.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {tpl.code} · {tpl.timing} · {tpl.estimatedMinutes} min
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-600">
                    No tenés checklists pendientes para este turno. Registro completado correctamente.
                  </p>
                )}
              </div>
            )}

            {accessMode === 'dispositivo_compartido' && (
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  onClearSharedEmployee();
                }}
                className="w-full min-h-[46px] px-4 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Finalizar y volver a pantalla de PIN
              </button>
            )}
          </div>
        ) : null
      ) : (
        /* Supervisor Verification View */
        <div className="space-y-3">
          {feedback && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-800 font-medium">
              {feedback.text}
            </div>
          )}

          {verifyingTarget && (
            <form
              onSubmit={handleSaveVerification}
              className="bg-white border border-slate-300 rounded-2xl p-4 space-y-3 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Verificación — {verifyingTarget.employeeName}
                </h3>
                <button
                  type="button"
                  onClick={() => setVerifyingTarget(null)}
                  className="text-xs text-slate-500 hover:text-slate-900"
                >
                  Cancelar
                </button>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Resultado</label>
                <select
                  value={verifyingTarget.outcome}
                  onChange={(e) =>
                    setVerifyingTarget({
                      ...verifyingTarget,
                      outcome: e.target.value as typeof verifyingTarget.outcome,
                    })
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium"
                >
                  <option value="verificado_presente">Confirmar presencia real</option>
                  <option value="discrepancia">Reportar discrepancia (preserva declaración)</option>
                  <option value="correccion">Registrar corrección justificada</option>
                  <option value="ausente">Reportar ausencia</option>
                </select>
              </div>

              {(verifyingTarget.outcome === 'discrepancia' ||
                verifyingTarget.outcome === 'correccion') && (
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Hora efectiva observada (opcional)
                  </label>
                  <input
                    type="time"
                    value={correctedTime}
                    onChange={(e) => setCorrectedTime(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 text-sm font-mono"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Observación / justificación *
                </label>
                <textarea
                  rows={2}
                  required
                  value={verifyNotes}
                  onChange={(e) => setVerifyNotes(e.target.value)}
                  placeholder="Detalle trazable del control de supervisión..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
              >
                Guardar verificación trazable
              </button>
            </form>
          )}

          <div className="space-y-2.5">
            {scheduledTodayList.map(({ shift, emp, rec }) => {
              if (!emp) return null;
              const status: AttendanceStatus = rec?.status || 'programado';
              const meta = ATTENDANCE_STATUS_LABELS[status];
              const sec = state.sectors.find((s) => s.id === shift.sectorId);
              return (
                <div
                  key={shift.id}
                  className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate">
                        {emp.firstName} {emp.lastName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {sec?.shortName} · {shift.position} ·{' '}
                        <span className="font-mono tabular-nums text-slate-700">
                          {shift.startTime}–{shift.endTime}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {formatShiftWeekdays(shift.weekdays)}
                      </div>
                    </div>
                    <span className={`text-[11px] font-semibold shrink-0 ${meta.color}`}>
                      {meta.label}
                    </span>
                  </div>

                  {rec?.declaredEntryAt && (
                    <div className="text-xs text-slate-700 bg-slate-50 rounded-lg px-3 py-2 space-y-0.5">
                      <div>
                        Declaró entrada:{' '}
                        <strong className="font-mono tabular-nums">
                          {new Date(rec.declaredEntryAt).toLocaleTimeString('es-AR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </strong>
                        {rec.declaredExitAt && (
                          <>
                            {' '}
                            · Salida:{' '}
                            <strong className="font-mono tabular-nums">
                              {new Date(rec.declaredExitAt).toLocaleTimeString('es-AR', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </strong>
                          </>
                        )}
                      </div>
                      {rec.verifications.length > 0 && (
                        <div className="text-[11px] text-slate-600">
                          Última verificación ({rec.verifications[0].verifiedByName}):{' '}
                          {rec.verifications[0].notes}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setVerifyingTarget({
                          attendanceRecordId: rec?.id,
                          employeeId: emp.id,
                          shiftAssignmentId: shift.id,
                          employeeName: `${emp.firstName} ${emp.lastName}`,
                          outcome: 'verificado_presente',
                        });
                        setVerifyNotes('Presencia confirmada en puesto.');
                      }}
                      className="min-h-[38px] px-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-semibold inline-flex items-center justify-center gap-1"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Confirmar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setVerifyingTarget({
                          attendanceRecordId: rec?.id,
                          employeeId: emp.id,
                          shiftAssignmentId: shift.id,
                          employeeName: `${emp.firstName} ${emp.lastName}`,
                          outcome: 'discrepancia',
                        });
                        setVerifyNotes('');
                      }}
                      className="min-h-[38px] px-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-semibold inline-flex items-center justify-center gap-1"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Discrepancia
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setVerifyingTarget({
                          attendanceRecordId: rec?.id,
                          employeeId: emp.id,
                          shiftAssignmentId: shift.id,
                          employeeName: `${emp.firstName} ${emp.lastName}`,
                          outcome: 'ausente',
                        });
                        setVerifyNotes('No se presentó al inicio del turno.');
                      }}
                      className="min-h-[38px] px-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-semibold inline-flex items-center justify-center gap-1"
                    >
                      <UserX className="w-3.5 h-3.5" />
                      Ausente
                    </button>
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
