import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  Save,
  Send,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { getTodayIso } from '../../../data/seedData';
import { useStore } from '../../../data/store';
import {
  ChecklistField,
  ChecklistTemplate,
  DeviceAccessMode,
  Employee,
  RoleId,
} from '../../../types/domain';
import { SharedDevicePinGate } from '../SharedDevicePinGate';

interface AppChecklistsProps {
  accessMode: DeviceAccessMode;
  sharedEmployee: Employee | null;
  onIdentifiedSharedEmployee: (emp: Employee) => void;
  initialTab?: string;
  initialRecordId?: string;
  effectiveRole?: RoleId;
}

export const AppChecklists: React.FC<AppChecklistsProps> = ({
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
    saveChecklistExecution,
    verifyChecklistExecution,
    createManualChecklistAssignment,
  } = useStore();

  const role = effectiveRole || activeRole;
  const canSupervise =
    role === 'admin_vegen' ||
    role === 'supervisor_sector' ||
    role === 'deposito_rene' ||
    role === 'gerencia_pablo';

  const [tab, setTab] = useState<'mis_checklists' | 'verificacion' | 'reasignar'>(
    initialTab === 'verificacion' && canSupervise
      ? 'verificacion'
      : initialTab === 'reasignar' && canSupervise
      ? 'reasignar'
      : 'mis_checklists'
  );

  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(
    initialRecordId && state.checklistTemplates.some((t) => t.id === initialRecordId)
      ? initialRecordId
      : null
  );
  const [formValues, setFormValues] = useState<Record<string, string | number | boolean>>({});
  const [banner, setBanner] = useState('');
  const [error, setError] = useState('');

  // Supervisor verification notes map
  const [verifyNotes, setVerifyNotes] = useState<Record<string, string>>({});

  // Manual reassignment form
  const [reassignTemplateId, setReassignTemplateId] = useState(state.checklistTemplates[0]?.id || '');
  const [reassignEmployeeId, setReassignEmployeeId] = useState('emp-lucia');
  const [reassignShiftLabel, setReassignShiftLabel] = useState('08:00 - 16:00');
  const [reassignReason, setReassignReason] = useState('');

  const today = getTodayIso();
  const actingEmployee =
    accessMode === 'dispositivo_compartido' ? sharedEmployee : activeUser;

  // Determine automatically assigned checklists + manual reassignments for actingEmployee
  const assignedItems = useMemo(() => {
    if (!actingEmployee) return [];
    const shift = state.shiftAssignments.find(
      (s) => s.active && s.employeeId === actingEmployee.id
    );
    const manualForMe = state.manualChecklistAssignments.filter(
      (m) => m.date === today && m.assignedEmployeeId === actingEmployee.id
    );

    const list: {
      template: ChecklistTemplate;
      source: 'automatico' | 'reasignado';
      manualAssignmentId?: string;
      manualReason?: string;
      shiftLabel: string;
      shiftId?: string;
    }[] = [];

    // Automatic sector + position match (Admin VEGEN sees all active templates if in admin sector for demo evaluation)
    state.checklistTemplates.forEach((tpl) => {
      const isDirectMatch =
        tpl.sectorId === actingEmployee.sectorId &&
        (tpl.positions.length === 0 || tpl.positions.includes(actingEmployee.position));
      const isAdminDemoFallback = actingEmployee.roleId === 'admin_vegen';

      if (isDirectMatch || isAdminDemoFallback) {
        list.push({
          template: tpl,
          source: 'automatico',
          shiftLabel: shift ? `${shift.startTime} - ${shift.endTime}` : 'Turno del día',
          shiftId: shift?.id,
        });
      }
    });

    // Add manual reassignments
    manualForMe.forEach((m) => {
      const tpl = state.checklistTemplates.find((t) => t.id === m.templateId);
      if (tpl && !list.some((x) => x.template.id === tpl.id && x.manualAssignmentId === m.id)) {
        list.unshift({
          template: tpl,
          source: 'reasignado',
          manualAssignmentId: m.id,
          manualReason: m.reason,
          shiftLabel: m.shiftLabel,
        });
      }
    });

    return list;
  }, [actingEmployee, state.checklistTemplates, state.shiftAssignments, state.manualChecklistAssignments, today]);

  const openChecklist = (tpl: ChecklistTemplate) => {
    setBanner('');
    setError('');
    const existing = actingEmployee
      ? state.checklistExecutions.find(
          (e) =>
            e.date === today &&
            e.templateId === tpl.id &&
            e.performingEmployeeId === actingEmployee.id
        )
      : undefined;
    setFormValues(existing?.values || {});
    setActiveTemplateId(tpl.id);
  };

  const activeTemplate = activeTemplateId
    ? state.checklistTemplates.find((t) => t.id === activeTemplateId)
    : undefined;

  const existingExecutionForActive = useMemo(() => {
    if (!activeTemplate || !actingEmployee) return undefined;
    return state.checklistExecutions.find(
      (e) =>
        e.date === today &&
        e.templateId === activeTemplate.id &&
        e.performingEmployeeId === actingEmployee.id
    );
  }, [activeTemplate, actingEmployee, state.checklistExecutions, today]);

  const handleSave = (completionStatus: 'borrador' | 'enviado') => {
    if (!activeTemplate || !actingEmployee) return;
    setError('');

    if (completionStatus === 'enviado') {
      for (const f of activeTemplate.fields) {
        if (!f.required) continue;
        const v = formValues[f.id];
        if (f.type === 'checkbox') {
          if (v !== true) {
            setError(`Confirmá el ítem obligatorio: "${f.label}".`);
            return;
          }
        } else if (v === undefined || v === '' || v === null) {
          setError(`Completá el campo obligatorio: "${f.label}".`);
          return;
        }
      }
    }

    const matchMeta = assignedItems.find((x) => x.template.id === activeTemplate.id);
    const res = saveChecklistExecution({
      executionId: existingExecutionForActive?.id,
      templateId: activeTemplate.id,
      assignedEmployeeId: actingEmployee.id,
      performingEmployeeId: actingEmployee.id,
      shiftAssignmentId: matchMeta?.shiftId,
      shiftLabel: matchMeta?.shiftLabel || 'Turno del día',
      values: formValues,
      completionStatus,
      manualAssignmentId: matchMeta?.manualAssignmentId,
    });

    if (res.ok) {
      setBanner(
        completionStatus === 'enviado'
          ? `Checklist "${activeTemplate.title}" enviado para verificación del supervisor.`
          : `Borrador guardado para "${activeTemplate.title}".`
      );
      setActiveTemplateId(null);
    }
  };

  const handleManualReassign = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBanner('');
    const res = createManualChecklistAssignment({
      templateId: reassignTemplateId,
      assignedEmployeeId: reassignEmployeeId,
      shiftLabel: reassignShiftLabel,
      reason: reassignReason,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setBanner(
      'Checklist reasignado manualmente con trazabilidad completa. El puesto permanente del empleado no fue modificado.'
    );
    setReassignReason('');
  };

  const renderField = (field: ChecklistField) => {
    const val = formValues[field.id];
    const setVal = (next: string | number | boolean) =>
      setFormValues((prev) => ({ ...prev, [field.id]: next }));

    const tempOutOfRange =
      field.type === 'temperature' &&
      val !== undefined &&
      val !== '' &&
      ((field.min !== undefined && Number(val) < field.min) ||
        (field.max !== undefined && Number(val) > field.max));

    return (
      <div key={field.id} className="space-y-1.5 border-b border-slate-100 pb-3.5 last:border-b-0">
        {field.type === 'checkbox' ? (
          <label className="flex items-start gap-3 min-h-[44px] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(val)}
              onChange={(e) => setVal(e.target.checked)}
              className="w-5 h-5 mt-0.5 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 shrink-0"
            />
            <span className="text-xs font-medium text-slate-800 leading-snug">
              {field.label} {field.required && <span className="text-red-600">*</span>}
            </span>
          </label>
        ) : (
          <>
            <label className="text-xs font-semibold text-slate-700 block">
              {field.label} {field.required && <span className="text-red-600">*</span>}
              {field.unit && (
                <span className="text-slate-400 font-normal"> ({field.unit})</span>
              )}
              {field.type === 'temperature' && field.min !== undefined && field.max !== undefined && (
                <span className="text-slate-400 font-normal font-mono">
                  {' '}
                  · Rango {field.min}°C a {field.max}°C
                </span>
              )}
            </label>

            {(field.type === 'number' ||
              field.type === 'quantity' ||
              field.type === 'temperature') && (
              <input
                type="number"
                step="0.1"
                inputMode="decimal"
                value={val === undefined ? '' : String(val)}
                onChange={(e) => setVal(e.target.value)}
                placeholder={field.placeholder || '0'}
                className={`w-full min-h-[44px] px-3 rounded-xl border text-base font-mono tabular-nums focus:outline-none focus:ring-2 ${
                  tempOutOfRange
                    ? 'border-amber-500 bg-amber-50 focus:ring-amber-500'
                    : 'border-slate-200 focus:ring-emerald-600'
                }`}
              />
            )}

            {tempOutOfRange && (
              <div className="text-[11px] text-amber-700 flex items-center gap-1 font-medium">
                <AlertTriangle className="w-3.5 h-3.5" />
                Temperatura fuera del rango nominal ({field.min}°C–{field.max}°C). Agregá observación.
              </div>
            )}

            {field.type === 'time' && (
              <input
                type="time"
                value={val === undefined ? '' : String(val)}
                onChange={(e) => setVal(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            )}

            {field.type === 'text' && (
              <input
                type="text"
                value={val === undefined ? '' : String(val)}
                onChange={(e) => setVal(e.target.value)}
                placeholder={field.placeholder}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            )}

            {field.type === 'select' && (
              <select
                value={val === undefined ? '' : String(val)}
                onChange={(e) => setVal(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="">Seleccionar...</option>
                {field.options?.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            )}

            {field.type === 'observation' && (
              <textarea
                rows={2}
                value={val === undefined ? '' : String(val)}
                onChange={(e) => setVal(e.target.value)}
                placeholder={field.placeholder || 'Observaciones...'}
                className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            )}

            {field.type === 'evidence' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setVal(
                      `foto_control_${new Date()
                        .toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
                        .replace(':', '')}.jpg`
                    )
                  }
                  className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
                >
                  <Camera className="w-4 h-4" />
                  {val ? 'Actualizar evidencia' : 'Adjuntar evidencia demo'}
                </button>
                {val && (
                  <span className="text-xs font-mono text-emerald-700 truncate">{String(val)}</span>
                )}
              </div>
            )}
          </>
        )}
      </div>
    );
  };

  return (
    <div className="px-4 py-4 space-y-4">
      {canSupervise && !activeTemplate && (
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/80 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setTab('mis_checklists');
              setBanner('');
            }}
            className={`min-h-[40px] rounded-lg text-[11px] font-semibold transition-colors ${
              tab === 'mis_checklists' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600'
            }`}
          >
            Asignados
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('verificacion');
              setBanner('');
            }}
            className={`min-h-[40px] rounded-lg text-[11px] font-semibold transition-colors ${
              tab === 'verificacion' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600'
            }`}
          >
            Verificar ({state.checklistExecutions.filter((e) => e.verificationStatus === 'pendiente' && e.completionStatus === 'enviado').length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('reasignar');
              setBanner('');
            }}
            className={`min-h-[40px] rounded-lg text-[11px] font-semibold transition-colors ${
              tab === 'reasignar' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600'
            }`}
          >
            Reasignar
          </button>
        </div>
      )}

      {banner && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-start gap-2 text-xs text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
          <span>{banner}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 font-medium">
          {error}
        </div>
      )}

      {tab === 'mis_checklists' && (
        <>
          {accessMode === 'dispositivo_compartido' && !sharedEmployee ? (
            <SharedDevicePinGate
              title="Checklists asignados"
              subtitle="Identificate con tu PIN para ver únicamente los procedimientos de tu sector y turno."
              onIdentified={onIdentifiedSharedEmployee}
            />
          ) : activeTemplate ? (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  setActiveTemplateId(null);
                  setError('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                <ArrowLeft className="w-4 h-4" />
                Volver a mis checklists
              </button>

              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
                <div className="text-[11px] font-mono text-slate-500">
                  {activeTemplate.code} · {activeTemplate.version} · {activeTemplate.timing}
                </div>
                <h2 className="text-base font-bold text-slate-900">{activeTemplate.title}</h2>
                <p className="text-xs text-slate-500">{activeTemplate.description}</p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3.5">
                {activeTemplate.fields.map((field) => renderField(field))}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleSave('borrador')}
                  className="min-h-[48px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  Guardar borrador
                </button>
                <button
                  type="button"
                  onClick={() => handleSave('enviado')}
                  className="min-h-[48px] px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Send className="w-4 h-4" />
                  Enviar checklist
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-slate-600 px-1">
                Procedimientos asignados automáticamente según tu sector ({state.sectors.find((s) => s.id === actingEmployee?.sectorId)?.shortName}), puesto y turno.
              </p>

              {assignedItems.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-2">
                  <ClipboardCheck className="w-7 h-7 text-slate-300 mx-auto" />
                  <p className="text-xs font-semibold text-slate-700">
                    Sin procedimientos pendientes para tu puesto hoy
                  </p>
                </div>
              ) : (
                assignedItems.map((item) => {
                  const exec = actingEmployee
                    ? state.checklistExecutions.find(
                        (e) =>
                          e.date === today &&
                          e.templateId === item.template.id &&
                          e.performingEmployeeId === actingEmployee.id
                      )
                    : undefined;
                  return (
                    <button
                      key={`${item.template.id}-${item.manualAssignmentId || 'auto'}`}
                      type="button"
                      onClick={() => openChecklist(item.template)}
                      className="w-full text-left bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-4 space-y-1.5 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono text-slate-500">
                          {item.template.code} · {item.template.timing}
                        </span>
                        <span
                          className={`font-semibold ${
                            exec?.completionStatus === 'enviado'
                              ? 'text-emerald-700'
                              : exec?.completionStatus === 'borrador'
                              ? 'text-amber-700'
                              : item.source === 'reasignado'
                              ? 'text-blue-700'
                              : 'text-slate-600'
                          }`}
                        >
                          {exec?.completionStatus === 'enviado'
                            ? `Enviado (${exec.verificationStatus})`
                            : exec?.completionStatus === 'borrador'
                            ? 'Borrador'
                            : item.source === 'reasignado'
                            ? 'Reasignación manual'
                            : 'Pendiente'}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-slate-900">{item.template.title}</div>
                      <div className="text-xs text-slate-500">
                        Turno {item.shiftLabel} · {item.template.fields.length} puntos de control
                      </div>
                      {item.manualReason && (
                        <div className="text-[11px] text-blue-700 pt-1">
                          Motivo reasignación: {item.manualReason}
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </>
      )}

      {tab === 'verificacion' && (
        <div className="space-y-3">
          {state.checklistExecutions.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-xs text-slate-500">
              No hay ejecuciones registradas aún.
            </div>
          ) : (
            state.checklistExecutions.map((exec) => {
              const performer = state.employees.find((e) => e.id === exec.performingEmployeeId);
              const sec = state.sectors.find((s) => s.id === exec.sectorId);
              return (
                <div
                  key={exec.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900">{exec.templateTitle}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {performer ? `${performer.firstName} ${performer.lastName}` : exec.performingEmployeeId}{' '}
                        · {sec?.shortName} · Turno {exec.shiftLabel}
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-semibold shrink-0 ${
                        exec.verificationStatus === 'verificado'
                          ? 'text-emerald-700'
                          : exec.verificationStatus === 'rechazado'
                          ? 'text-red-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {exec.verificationStatus}
                    </span>
                  </div>

                  {/* Key recorded values */}
                  <div className="bg-slate-50 rounded-xl p-3 space-y-1 text-xs">
                    {Object.entries(exec.values).slice(0, 5).map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-2">
                        <span className="text-slate-500 truncate">{k.replace(/^f-/, '')}</span>
                        <span className="font-mono text-slate-900 text-right">
                          {typeof v === 'boolean' ? (v ? 'Sí' : 'No') : String(v)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {exec.completionStatus === 'enviado' && exec.verificationStatus === 'pendiente' && (
                    <div className="space-y-2 pt-1">
                      <input
                        type="text"
                        value={verifyNotes[exec.id] || ''}
                        onChange={(e) =>
                          setVerifyNotes((prev) => ({ ...prev, [exec.id]: e.target.value }))
                        }
                        placeholder="Observación de supervisión (opcional)..."
                        className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 text-xs"
                      />
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            verifyChecklistExecution({
                              executionId: exec.id,
                              status: 'verificado',
                              notes: verifyNotes[exec.id] || 'Verificado conforme.',
                            });
                            setBanner('Checklist verificado y archivado en trazabilidad.');
                          }}
                          className="min-h-[40px] px-2 rounded-lg bg-emerald-700 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1"
                        >
                          <FileCheck2 className="w-3.5 h-3.5" />
                          Verificar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            verifyChecklistExecution({
                              executionId: exec.id,
                              status: 'con_observaciones',
                              notes: verifyNotes[exec.id] || 'Discrepancia detectada en control.',
                            });
                            setBanner('Discrepancia registrada en el historial del checklist.');
                          }}
                          className="min-h-[40px] px-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold inline-flex items-center justify-center gap-1"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Observar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            verifyChecklistExecution({
                              executionId: exec.id,
                              status: 'rechazado',
                              notes: verifyNotes[exec.id] || 'Requiere repetir control.',
                            });
                            setBanner('Verificación rechazada.');
                          }}
                          className="min-h-[40px] px-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[11px] font-semibold inline-flex items-center justify-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Rechazar
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Audit history */}
                  <div className="border-t border-slate-100 pt-2 space-y-1">
                    <div className="text-[11px] font-semibold text-slate-500">Historial</div>
                    {exec.auditHistory.slice(0, 3).map((aud) => (
                      <div key={aud.id} className="text-[11px] text-slate-600">
                        <span className="font-mono text-slate-400">
                          {new Date(aud.timestamp).toLocaleTimeString('es-AR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>{' '}
                        · <strong>{aud.actorName}</strong>: {aud.action}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'reasignar' && (
        <form onSubmit={handleManualReassign} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3.5">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Reasignación manual de checklist</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Asigná un procedimiento puntual por necesidad operativa sin modificar el puesto permanente del empleado.
            </p>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Procedimiento</label>
            <select
              value={reassignTemplateId}
              onChange={(e) => setReassignTemplateId(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium"
            >
              {state.checklistTemplates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.code} — {t.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Empleado asignado</label>
            <select
              value={reassignEmployeeId}
              onChange={(e) => setReassignEmployeeId(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium"
            >
              {state.employees
                .filter((e) => e.employmentStatus !== 'inactivo')
                .map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.firstName} {emp.lastName} ({emp.position})
                  </option>
                ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Turno relacionado</label>
            <input
              type="text"
              value={reassignShiftLabel}
              onChange={(e) => setReassignShiftLabel(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Motivo operativo *</label>
            <textarea
              rows={2}
              required
              value={reassignReason}
              onChange={(e) => setReassignReason(e.target.value)}
              placeholder="Ej: Cobertura por ausencia del encargado de apertura..."
              className="w-full p-3 rounded-xl border border-slate-200 text-xs"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <UserPlus className="w-4 h-4" />
            Confirmar reasignación manual
          </button>
        </form>
      )}
    </div>
  );
};
