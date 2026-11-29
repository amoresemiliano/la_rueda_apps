import React, { useMemo, useState } from 'react';
import { BarChart3, Clock, Search, UserPlus } from 'lucide-react';
import {
  CONTRACT_LABELS,
  EMPLOYMENT_STATUS_LABELS,
  formatShiftSchedule,
} from '../../data/seedData';
import { useStore } from '../../data/store';
import { DeepLinkTarget, SectorId } from '../../types/domain';

interface PersonalViewProps {
  initialTab?: string;
  highlightedEmployeeId?: string;
  onNavigate: (target: DeepLinkTarget) => void;
}

export const PersonalView: React.FC<PersonalViewProps> = ({
  initialTab,
  highlightedEmployeeId,
  onNavigate,
}) => {
  const { state } = useStore();
  const [tab, setTab] = useState<'legajos' | 'asistencia'>(
    initialTab === 'asistencia' ? 'asistencia' : 'legajos'
  );
  const [search, setSearch] = useState('');
  const [sectorFilter, setSectorFilter] = useState<SectorId | 'todos'>('todos');
  const [selectedEmpId, setSelectedEmpId] = useState<string | null>(
    highlightedEmployeeId || null
  );

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.employees.filter((e) => {
      if (sectorFilter !== 'todos' && e.sectorId !== sectorFilter) return false;
      if (
        q &&
        !`${e.firstName} ${e.lastName}`.toLowerCase().includes(q) &&
        !e.legajo.toLowerCase().includes(q) &&
        !e.position.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.employees, search, sectorFilter]);

  const selectedEmployee = selectedEmpId
    ? state.employees.find((e) => e.id === selectedEmpId)
    : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Personal</h1>
          <p className="text-sm text-slate-600 mt-1">
            Legajos unificados y trazabilidad completa de asistencia declarada vs. verificación de supervisores.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setTab('legajos')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                tab === 'legajos' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Legajos ({state.employees.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('asistencia')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                tab === 'asistencia' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Asistencia ({state.attendanceRecords.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigate({ app: 'alta_personal' })}
            className="min-h-[38px] px-3.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Alta de personal
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ hubModule: 'analitica' })}
            className="min-h-[38px] px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <BarChart3 className="w-3.5 h-3.5 text-blue-700" />
            Analítica
          </button>
        </div>
      </div>

      {tab === 'legajos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className={`${selectedEmployee ? 'lg:col-span-8' : 'lg:col-span-12'} bg-white border border-slate-200 rounded-xl overflow-hidden`}>
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar por nombre, legajo o puesto..."
                  className="w-full min-h-[38px] pl-9 pr-3 rounded-lg border border-slate-200 text-xs"
                />
              </div>
              <select
                aria-label="Filtrar legajos por sector"
                value={sectorFilter}
                onChange={(e) => setSectorFilter(e.target.value as SectorId | 'todos')}
                className="min-h-[38px] px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium"
              >
                <option value="todos">Todos los sectores</option>
                {state.sectors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Legajo</th>
                    <th className="py-2.5 px-4 font-semibold">Empleado</th>
                    <th className="py-2.5 px-4 font-semibold">Sector / Puesto</th>
                    <th className="py-2.5 px-4 font-semibold">Modalidad</th>
                    <th className="py-2.5 px-4 font-semibold">Estado</th>
                    <th className="py-2.5 px-4 font-semibold">Ingreso</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEmployees.map((emp) => {
                    const sec = state.sectors.find((s) => s.id === emp.sectorId);
                    const isSelected = emp.id === selectedEmpId;
                    return (
                      <tr
                        key={emp.id}
                        onClick={() => setSelectedEmpId(emp.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3 px-4 font-mono font-semibold text-slate-800 whitespace-nowrap">
                          {emp.legajo}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">
                            {emp.firstName} {emp.lastName}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">DNI {emp.dni}</div>
                        </td>
                        <td className="py-3 px-4 text-slate-700">
                          {sec?.shortName} · {emp.position}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {CONTRACT_LABELS[emp.contractModality]}
                        </td>
                        <td className="py-3 px-4 font-semibold">
                          <span
                            className={
                              emp.employmentStatus === 'activo'
                                ? 'text-emerald-700'
                                : emp.employmentStatus === 'periodo_prueba'
                                ? 'text-amber-700'
                                : 'text-slate-500'
                            }
                          >
                            {EMPLOYMENT_STATUS_LABELS[emp.employmentStatus]}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                          {emp.hireDate}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {selectedEmployee && (
            <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="text-xs font-mono text-slate-500">{selectedEmployee.legajo}</div>
                  <h2 className="text-base font-bold text-slate-900">
                    {selectedEmployee.firstName} {selectedEmployee.lastName}
                  </h2>
                  <div className="text-xs text-slate-600">
                    {state.sectors.find((s) => s.id === selectedEmployee.sectorId)?.name} ·{' '}
                    {selectedEmployee.position}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEmpId(null)}
                  className="text-xs text-slate-500 hover:text-slate-900"
                >
                  Cerrar
                </button>
              </div>

              <dl className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-500">DNI / CUIL</dt>
                  <dd className="font-mono text-slate-800">
                    {selectedEmployee.dni} · {selectedEmployee.cuil}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Contacto</dt>
                  <dd className="text-slate-800 text-right">{selectedEmployee.phone || '—'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Modalidad</dt>
                  <dd className="text-slate-800 text-right">
                    {CONTRACT_LABELS[selectedEmployee.contractModality]}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Carga semanal</dt>
                  <dd className="font-mono text-slate-800">{selectedEmployee.weeklyHours} hs</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Alta registrada por</dt>
                  <dd className="text-slate-800">{selectedEmployee.createdBy}</dd>
                </div>
              </dl>

              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="text-xs font-semibold text-slate-700">
                  Días y horarios asignados
                </div>
                {(() => {
                  const empShifts = state.shiftAssignments.filter(
                    (sh) => sh.active && sh.employeeId === selectedEmployee.id
                  );
                  if (empShifts.length === 0) {
                    return (
                      <div className="text-xs text-slate-500">
                        Sin turnos activos en Dotación.
                      </div>
                    );
                  }
                  return (
                    <div className="space-y-1.5">
                      {empShifts.map((sh) => {
                        const sec = state.sectors.find((s) => s.id === sh.sectorId);
                        return (
                          <div
                            key={sh.id}
                            className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-2 text-xs space-y-0.5"
                          >
                            <div className="font-semibold text-slate-900">
                              {formatShiftSchedule(sh)}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {sec?.shortName} · {sh.position} · desde {sh.effectiveStartDate}
                              {sh.effectiveEndDate ? ` hasta ${sh.effectiveEndDate}` : ''}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              <div className="pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({ app: 'dotacion', employeeId: selectedEmployee.id })
                  }
                  className="w-full min-h-[40px] rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                >
                  Programar turno en Dotación
                </button>
              </div>
            </aside>
          )}
        </div>
      )}

      {tab === 'asistencia' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Registro trazable de asistencia (Declaración vs. Verificación)
              </h2>
              <p className="text-xs text-slate-500">
                Los eventos declarados por empleados nunca se sobrescriben; las verificaciones y discrepancias de supervisores quedan registradas por separado.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ app: 'fichaje', mobileTab: 'supervision' })}
              className="min-h-[38px] px-3.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Clock className="w-3.5 h-3.5" />
              Abrir Registro de turno
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Fecha / Empleado</th>
                  <th className="py-2.5 px-4 font-semibold">Sector / Turno</th>
                  <th className="py-2.5 px-4 font-semibold">Declarado por empleado</th>
                  <th className="py-2.5 px-4 font-semibold">Verificación supervisor</th>
                  <th className="py-2.5 px-4 font-semibold">Estado final</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.attendanceRecords.map((rec) => {
                  const emp = state.employees.find((e) => e.id === rec.employeeId);
                  const sec = state.sectors.find((s) => s.id === rec.sectorId);
                  const lastVer = rec.verifications[0];
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        {emp ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedEmpId(emp.id);
                              setTab('legajos');
                            }}
                            className="font-semibold text-slate-900 hover:text-emerald-700 underline decoration-slate-300 underline-offset-2 text-left"
                          >
                            {emp.firstName} {emp.lastName}
                          </button>
                        ) : (
                          <div className="font-semibold text-slate-900">{rec.employeeId}</div>
                        )}
                        <div className="text-[11px] font-mono text-slate-400">{rec.date}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        <div>{sec?.shortName} · {rec.position}</div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {rec.scheduledStart}–{rec.scheduledEnd}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {rec.declaredEntryAt ? (
                          <div>
                            <div className="font-mono text-slate-900 tabular-nums">
                              Entrada:{' '}
                              {new Date(rec.declaredEntryAt).toLocaleTimeString('es-AR', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                              {rec.declaredExitAt
                                ? ` · Salida: ${new Date(rec.declaredExitAt).toLocaleTimeString('es-AR', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}`
                                : ''}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {rec.eventSource || rec.deviceContext}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400">Sin declaración</span>
                        )}
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        {lastVer ? (
                          <div>
                            <div className="font-semibold text-slate-800">
                              {lastVer.verifiedByName} ({lastVer.outcome.replace(/_/g, ' ')})
                            </div>
                            <div className="text-[11px] text-slate-600">{lastVer.notes}</div>
                          </div>
                        ) : (
                          <span className="text-amber-700 font-medium">Pendiente supervisor</span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-semibold whitespace-nowrap">
                        <span
                          className={
                            rec.status === 'verificado_presente'
                              ? 'text-emerald-700'
                              : rec.status === 'ausente'
                              ? 'text-red-700'
                              : 'text-amber-700'
                          }
                        >
                          {rec.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
