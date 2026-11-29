import React, { useState } from 'react';
import { BarChart3, CalendarClock, ClipboardCheck, Smartphone, Users } from 'lucide-react';
import { WEEKDAY_LABELS } from '../../data/seedData';
import { useStore } from '../../data/store';
import { DeepLinkTarget, SectorId } from '../../types/domain';

interface OrganizacionViewProps {
  initialTab?: string;
  onNavigate: (target: DeepLinkTarget) => void;
}

export const OrganizacionView: React.FC<OrganizacionViewProps> = ({
  initialTab,
  onNavigate,
}) => {
  const { state } = useStore();
  const [tab, setTab] = useState<'estructura' | 'dotacion' | 'checklists'>(
    initialTab === 'dotacion' || initialTab === 'checklists' ? initialTab : 'estructura'
  );
  const [sectorFilter, setSectorFilter] = useState<SectorId | 'todos'>('todos');

  const openSectorTab = (secId: SectorId, targetTab: 'dotacion' | 'checklists') => {
    setSectorFilter(secId);
    setTab(targetTab);
  };

  const filteredShifts =
    sectorFilter === 'todos'
      ? state.shiftAssignments
      : state.shiftAssignments.filter((s) => s.sectorId === sectorFilter);

  const filteredChecklists =
    sectorFilter === 'todos'
      ? state.checklistExecutions
      : state.checklistExecutions.filter((c) => c.sectorId === sectorFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Organización</h1>
          <p className="text-sm text-slate-600 mt-1">
            Estructura de sectores, planificación de dotación y procedimientos sincronizados con la App y sus Pantallas.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          <div className="flex items-center p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setTab('estructura')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                tab === 'estructura' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Sectores
            </button>
            <button
              type="button"
              onClick={() => setTab('dotacion')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                tab === 'dotacion' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Dotación ({state.shiftAssignments.filter((s) => s.active).length})
            </button>
            <button
              type="button"
              onClick={() => setTab('checklists')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                tab === 'checklists' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Checklists ({state.checklistExecutions.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigate({ hubModule: 'analitica' })}
            className="min-h-[34px] px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <BarChart3 className="w-3.5 h-3.5 text-blue-700" />
            Analítica
          </button>
        </div>
      </div>

      {tab === 'estructura' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.sectors.map((sec) => {
            const members = state.employees.filter(
              (e) => e.sectorId === sec.id && e.employmentStatus !== 'inactivo'
            );
            const sectorShifts = state.shiftAssignments.filter(
              (s) => s.sectorId === sec.id && s.active
            ).length;
            const sectorChecklists = state.checklistTemplates.filter(
              (c) => c.sectorId === sec.id
            ).length;
            const sup = state.employees.find((e) => e.id === sec.supervisorEmployeeId);
            return (
              <div
                key={sec.id}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <button
                      type="button"
                      onClick={() => openSectorTab(sec.id, 'dotacion')}
                      className="text-left text-base font-bold text-slate-900 hover:text-emerald-700 transition-colors"
                    >
                      {sec.name}
                    </button>
                    <p className="text-xs text-slate-500 mt-0.5">{sec.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-mono font-bold text-slate-900 tabular-nums">
                      {members.length} / {sec.targetHeadcount}
                    </div>
                    <div className="text-[11px] text-slate-400">demo / obj.</div>
                  </div>
                </div>

                <div className="text-xs text-slate-600">
                  Supervisor:{' '}
                  {sup ? (
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({
                          hubModule: 'personal',
                          hubSubTab: 'legajos',
                          employeeId: sup.id,
                        })
                      }
                      className="font-semibold text-slate-900 hover:text-emerald-700 underline decoration-slate-300 underline-offset-2"
                    >
                      {sup.firstName} {sup.lastName}
                    </button>
                  ) : (
                    <strong>—</strong>
                  )}
                </div>

                <div className="text-xs text-slate-500">
                  Puestos del catálogo: {sec.positions.join(' · ')}
                </div>

                <div className="flex items-center gap-4 text-xs pt-0.5">
                  <button
                    type="button"
                    onClick={() => openSectorTab(sec.id, 'dotacion')}
                    className="font-semibold text-indigo-700 hover:underline"
                  >
                    Dotación ({sectorShifts})
                  </button>
                  <button
                    type="button"
                    onClick={() => openSectorTab(sec.id, 'checklists')}
                    className="font-semibold text-emerald-700 hover:underline"
                  >
                    Procedimientos ({sectorChecklists})
                  </button>
                </div>

                <div className="border-t border-slate-100 pt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                  {members.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        onNavigate({
                          hubModule: 'personal',
                          hubSubTab: 'legajos',
                          employeeId: m.id,
                        })
                      }
                      className="text-slate-700 hover:text-emerald-700 underline decoration-slate-300 underline-offset-2"
                    >
                      {m.firstName} {m.lastName} ({m.position})
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'dotacion' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Planificación de turnos vigentes
              </h2>
              <p className="text-xs text-slate-500">
                Sincronizado con la pantalla Planificación de dotación y consumido por Registro de turno.
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <select
                aria-label="Filtrar turnos por sector"
                value={sectorFilter}
                onChange={(e) => setSectorFilter(e.target.value as SectorId | 'todos')}
                className="min-h-[38px] px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
              >
                <option value="todos">Todos los sectores</option>
                {state.sectors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onNavigate({ app: 'dotacion' })}
                className="min-h-[38px] px-3.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <CalendarClock className="w-4 h-4" />
                Abrir en Pantallas
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Empleado</th>
                  <th className="py-2.5 px-4 font-semibold">Sector / Puesto</th>
                  <th className="py-2.5 px-4 font-semibold">Horario</th>
                  <th className="py-2.5 px-4 font-semibold">Días</th>
                  <th className="py-2.5 px-4 font-semibold">Tipo y vigencia</th>
                  <th className="py-2.5 px-4 font-semibold">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredShifts.map((sh) => {
                  const emp = state.employees.find((e) => e.id === sh.employeeId);
                  const sec = state.sectors.find((s) => s.id === sh.sectorId);
                  return (
                    <tr key={sh.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                        {emp ? (
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate({
                                hubModule: 'personal',
                                hubSubTab: 'legajos',
                                employeeId: emp.id,
                              })
                            }
                            className="hover:text-emerald-700 underline decoration-slate-300 underline-offset-2"
                          >
                            {emp.firstName} {emp.lastName}
                          </button>
                        ) : (
                          sh.employeeId
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {sec?.shortName} · {sh.position}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate({ hubModule: 'personal', hubSubTab: 'asistencia' })
                          }
                          className="hover:text-emerald-700 underline decoration-slate-300 underline-offset-2"
                        >
                          {sh.startTime} – {sh.endTime}
                          {sh.isOvernight ? ' (nocturno)' : ''}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {sh.weekdays.map((d) => WEEKDAY_LABELS[d].short).join(', ')}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {sh.assignmentType.replace(/_/g, ' ')} · desde {sh.effectiveStartDate}
                        {sh.effectiveEndDate ? ` hasta ${sh.effectiveEndDate}` : ''}
                      </td>
                      <td className="py-3 px-4 font-semibold">
                        <span className={sh.active ? 'text-emerald-700' : 'text-slate-400'}>
                          {sh.active ? 'Vigente' : 'Pausado'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {filteredShifts.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      Sin turnos asignados para el sector seleccionado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'checklists' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Ejecuciones de checklists y auditoría
                </h2>
                <p className="text-xs text-slate-500">
                  Alimentado automáticamente desde la pantalla Procedimientos.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  aria-label="Filtrar checklists por sector"
                  value={sectorFilter}
                  onChange={(e) => setSectorFilter(e.target.value as SectorId | 'todos')}
                  className="min-h-[38px] px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
                >
                  <option value="todos">Todos los sectores</option>
                  {state.sectors.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onNavigate({ app: 'checklists' })}
                  className="min-h-[38px] px-3.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <ClipboardCheck className="w-4 h-4" />
                  Abrir en Pantallas
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Procedimiento</th>
                    <th className="py-2.5 px-4 font-semibold">Sector / Turno</th>
                    <th className="py-2.5 px-4 font-semibold">Ejecutó</th>
                    <th className="py-2.5 px-4 font-semibold">Estado</th>
                    <th className="py-2.5 px-4 font-semibold">Verificación</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredChecklists.map((ex) => {
                    const perf = state.employees.find((e) => e.id === ex.performingEmployeeId);
                    const verif = state.employees.find((e) => e.id === ex.verifiedByEmployeeId);
                    const sec = state.sectors.find((s) => s.id === ex.sectorId);
                    return (
                      <tr key={ex.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate({ app: 'checklists', recordId: ex.id })
                            }
                            className="font-semibold text-slate-900 hover:text-emerald-700 text-left underline decoration-slate-300 underline-offset-2"
                          >
                            {ex.templateTitle}
                          </button>
                          <div className="text-[11px] font-mono text-slate-400">
                            {ex.templateVersion} · {ex.date}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-700">
                          {sec?.shortName} · {ex.shiftLabel}
                        </td>
                        <td className="py-3 px-4 text-slate-800">
                          {perf ? (
                            <button
                              type="button"
                              onClick={() =>
                                onNavigate({
                                  hubModule: 'personal',
                                  hubSubTab: 'legajos',
                                  employeeId: perf.id,
                                })
                              }
                              className="hover:text-emerald-700 underline decoration-slate-300 underline-offset-2"
                            >
                              {perf.firstName} {perf.lastName}
                            </button>
                          ) : (
                            ex.performingEmployeeId
                          )}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-700">
                          {ex.completionStatus}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`font-semibold ${
                              ex.verificationStatus === 'verificado'
                                ? 'text-emerald-700'
                                : ex.verificationStatus === 'rechazado'
                                ? 'text-red-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {ex.verificationStatus}
                          </span>
                          {verif && (
                            <div className="text-[11px] text-slate-500">
                              Por {verif.firstName} {verif.lastName}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredChecklists.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        Sin ejecuciones registradas para el sector seleccionado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {state.manualChecklistAssignments.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Users className="w-4 h-4 text-blue-700" />
                Reasignaciones manuales registradas ({state.manualChecklistAssignments.length})
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {state.manualChecklistAssignments.map((m) => {
                  const tpl = state.checklistTemplates.find((t) => t.id === m.templateId);
                  const emp = state.employees.find((e) => e.id === m.assignedEmployeeId);
                  const sup = state.employees.find((e) => e.id === m.assignedByEmployeeId);
                  return (
                    <div key={m.id} className="py-2 flex flex-wrap justify-between gap-2">
                      <div>
                        <strong>{tpl?.title}</strong> → {emp?.firstName} {emp?.lastName} ({m.shiftLabel})
                        <div className="text-[11px] text-slate-500">Motivo: {m.reason}</div>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Asignó {sup?.firstName} {sup?.lastName}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => onNavigate({ app: 'checklists', mobileTab: 'reasignar' })}
              className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1"
            >
              <Smartphone className="w-3.5 h-3.5" />
              Reasignar procedimiento en Pantallas
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
