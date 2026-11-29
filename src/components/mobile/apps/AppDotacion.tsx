import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Moon,
  Plus,
  Search,
} from 'lucide-react';
import {
  formatShiftSchedule,
  formatShiftWeekdays,
  getTodayIso,
  WEEKDAY_LABELS,
} from '../../../data/seedData';
import { useStore } from '../../../data/store';
import { SectorId, ShiftAssignment, ShiftAssignmentType } from '../../../types/domain';

interface AppDotacionProps {
  preselectedEmployeeId?: string;
}

const ASSIGNMENT_TYPE_LABELS: Record<ShiftAssignmentType, string> = {
  recurrente: 'Recurrente (indefinido)',
  temporal: 'Asignación temporal',
  cambio_turno: 'Cambio de turno',
  reemplazo: 'Reemplazo / cobertura',
};

const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

export const AppDotacion: React.FC<AppDotacionProps> = ({ preselectedEmployeeId }) => {
  const { state, createShiftAssignment, toggleShiftActive } = useStore();
  const [tab, setTab] = useState<'asignar' | 'semana'>('asignar');

  const preEmp = preselectedEmployeeId
    ? state.employees.find((e) => e.id === preselectedEmployeeId)
    : undefined;

  const [sectorId, setSectorId] = useState<SectorId>(preEmp?.sectorId || 'cocina');
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [employeeId, setEmployeeId] = useState<string>(preEmp?.id || 'emp-lucia');

  const currentSector = state.sectors.find((s) => s.id === sectorId) || state.sectors[0];
  const [position, setPosition] = useState<string>(preEmp?.position || currentSector.positions[0]);
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('16:00');
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [effectiveStartDate, setEffectiveStartDate] = useState(getTodayIso());
  const [effectiveEndDate, setEffectiveEndDate] = useState('');
  const [assignmentType, setAssignmentType] = useState<ShiftAssignmentType>('recurrente');
  const [label, setLabel] = useState('');
  const [notes, setNotes] = useState('');

  const [error, setError] = useState('');
  const [savedBanner, setSavedBanner] = useState('');

  const [weekSectorFilter, setWeekSectorFilter] = useState<SectorId | 'todos'>('todos');
  const [selectedDay, setSelectedDay] = useState<number>(new Date().getDay());

  const isOvernight = endTime <= startTime && Boolean(startTime && endTime);

  const filteredEmployees = useMemo(() => {
    const q = employeeSearch.trim().toLowerCase();
    return state.employees.filter((e) => {
      if (e.employmentStatus === 'inactivo') return false;
      if (!q) return true;
      return (
        `${e.firstName} ${e.lastName}`.toLowerCase().includes(q) ||
        e.legajo.toLowerCase().includes(q) ||
        e.position.toLowerCase().includes(q)
      );
    });
  }, [state.employees, employeeSearch]);

  const handleSectorChange = (nextSec: SectorId) => {
    setSectorId(nextSec);
    const sec = state.sectors.find((s) => s.id === nextSec);
    if (sec) {
      setPosition(sec.positions[0] || '');
    }
  };

  const handleSelectEmployee = (id: string) => {
    setEmployeeId(id);
    const emp = state.employees.find((e) => e.id === id);
    if (emp) {
      setSectorId(emp.sectorId);
      setPosition(emp.position);
    }
  };

  const toggleWeekday = (day: number) => {
    setWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSavedBanner('');
    const res = createShiftAssignment({
      employeeId,
      sectorId,
      position,
      startTime,
      endTime,
      weekdays,
      effectiveStartDate,
      effectiveEndDate: effectiveEndDate || undefined,
      assignmentType,
      label: label || `Turno ${startTime}–${endTime} (${currentSector.shortName})`,
      notes,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    const emp = state.employees.find((x) => x.id === employeeId);
    setSavedBanner(
      `Turno guardado para ${emp?.firstName} ${emp?.lastName} (${startTime}–${endTime}). Ya figura en Organización → Dotación y Fichaje.`
    );
    setLabel('');
    setNotes('');
  };

  const selectedEmployeeActiveShifts = useMemo(() => {
    return state.shiftAssignments.filter(
      (sh) => sh.active && sh.employeeId === employeeId
    );
  }, [state.shiftAssignments, employeeId]);

  const shiftsForDay = useMemo(() => {
    return state.shiftAssignments.filter((sh) => {
      if (!sh.active) return false;
      if (!sh.weekdays.includes(selectedDay)) return false;
      if (weekSectorFilter !== 'todos' && sh.sectorId !== weekSectorFilter) return false;
      return true;
    });
  }, [state.shiftAssignments, selectedDay, weekSectorFilter]);

  const groupedShiftsForDay = useMemo(() => {
    const byEmp = new Map<string, ShiftAssignment[]>();
    for (const sh of shiftsForDay) {
      const list = byEmp.get(sh.employeeId) || [];
      list.push(sh);
      byEmp.set(sh.employeeId, list);
    }
    return Array.from(byEmp.entries()).map(([empId, shifts]) => ({
      employeeId: empId,
      employee: state.employees.find((e) => e.id === empId),
      shifts: [...shifts].sort((a, b) => a.startTime.localeCompare(b.startTime)),
    }));
  }, [shiftsForDay, state.employees]);

  return (
    <div className="px-4 py-4 space-y-4">
      {/* Segmented control */}
      <div className="grid grid-cols-2 gap-1 p-1 bg-indigo-50 border border-indigo-100 rounded-xl">
        <button
          type="button"
          onClick={() => setTab('asignar')}
          className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors ${
            tab === 'asignar' ? 'bg-indigo-700 text-white shadow-xs' : 'text-indigo-900/70'
          }`}
        >
          Programar turno
        </button>
        <button
          type="button"
          onClick={() => setTab('semana')}
          className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors ${
            tab === 'semana' ? 'bg-indigo-700 text-white shadow-xs' : 'text-indigo-900/70'
          }`}
        >
          Vista semanal ({state.shiftAssignments.filter((s) => s.active).length})
        </button>
      </div>

      {tab === 'asignar' ? (
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {savedBanner && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-start gap-2.5 text-xs text-emerald-800">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
              <span>{savedBanner}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 p-3.5 flex items-start gap-2 text-xs text-red-700"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700" htmlFor="dot-sector">
                Sector
              </label>
              <select
                id="dot-sector"
                value={sectorId}
                onChange={(e) => handleSectorChange(e.target.value as SectorId)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {state.sectors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700" htmlFor="dot-emp-search">
                Buscar empleado
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="dot-emp-search"
                  type="text"
                  value={employeeSearch}
                  onChange={(e) => setEmployeeSearch(e.target.value)}
                  placeholder="Nombre, apellido o legajo..."
                  className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <select
                aria-label="Seleccionar empleado"
                value={employeeId}
                onChange={(e) => handleSelectEmployee(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {filteredEmployees.map((emp) => {
                  const empSec = state.sectors.find((s) => s.id === emp.sectorId);
                  return (
                    <option key={emp.id} value={emp.id}>
                      {emp.firstName} {emp.lastName} ({emp.legajo}) — {empSec?.shortName}
                    </option>
                  );
                })}
              </select>

              {selectedEmployeeActiveShifts.length > 0 && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 space-y-1">
                  <div className="text-[11px] font-semibold text-slate-600">
                    Horario vigente actual:
                  </div>
                  {selectedEmployeeActiveShifts.map((sh) => {
                    const sec = state.sectors.find((s) => s.id === sh.sectorId);
                    return (
                      <div key={sh.id} className="text-[11px] text-slate-700 leading-snug">
                        <span className="font-medium">{formatShiftSchedule(sh)}</span>{' '}
                        <span className="text-slate-500">
                          ({sec?.shortName} · {sh.position})
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700" htmlFor="dot-puesto">
                Puesto asignado en el turno
              </label>
              <select
                id="dot-puesto"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {currentSector.positions.map((pos) => (
                  <option key={pos} value={pos}>
                    {pos}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700" htmlFor="dot-inicio">
                  Hora inicio
                </label>
                <input
                  id="dot-inicio"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700" htmlFor="dot-fin">
                  Hora fin
                </label>
                <input
                  id="dot-fin"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            {isOvernight && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 flex items-center gap-2 text-xs text-slate-700">
                <Moon className="w-4 h-4 text-blue-700 shrink-0" />
                <span>Turno nocturno detectado: cruza medianoche hasta las {endTime} del día siguiente.</span>
              </div>
            )}

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700 block">Días de la semana</span>
              <div className="grid grid-cols-7 gap-1">
                {WEEKDAY_ORDER.map((day) => {
                  const checked = weekdays.includes(day);
                  return (
                    <label
                      key={day}
                      className={`min-h-[44px] rounded-xl border flex flex-col items-center justify-center cursor-pointer text-[11px] font-semibold transition-colors select-none ${
                        checked
                          ? 'bg-indigo-700 border-indigo-700 text-white'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-indigo-50/60'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleWeekday(day)}
                        className="sr-only"
                      />
                      {WEEKDAY_LABELS[day].short}
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700" htmlFor="dot-tipo">
                Tipo de asignación
              </label>
              <select
                id="dot-tipo"
                value={assignmentType}
                onChange={(e) => setAssignmentType(e.target.value as ShiftAssignmentType)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {Object.entries(ASSIGNMENT_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700" htmlFor="dot-desde">
                  Vigencia desde
                </label>
                <input
                  id="dot-desde"
                  type="date"
                  value={effectiveStartDate}
                  onChange={(e) => setEffectiveStartDate(e.target.value)}
                  className="w-full min-h-[44px] px-2.5 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700" htmlFor="dot-hasta">
                  Hasta (opcional)
                </label>
                <input
                  id="dot-hasta"
                  type="date"
                  value={effectiveEndDate}
                  onChange={(e) => setEffectiveEndDate(e.target.value)}
                  className="w-full min-h-[44px] px-2.5 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700" htmlFor="dot-obs">
                Referencia / motivo (opcional)
              </label>
              <input
                id="dot-obs"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej: Cobertura franco semanal / refuerzo fin de semana"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <p className="text-[11px] text-slate-500 px-1 leading-relaxed">
            Un turno programado define planificación (estado Programado) y no equivale a asistencia confirmada.
          </p>

          <button
            type="submit"
            className="w-full min-h-[48px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Guardar asignación en dotación
          </button>
        </form>
      ) : (
        <div className="space-y-3">
          {/* Day selector */}
          <div className="grid grid-cols-7 gap-1 bg-white border border-slate-200 rounded-xl p-1.5">
            {WEEKDAY_ORDER.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`min-h-[40px] rounded-lg text-[11px] font-semibold transition-colors ${
                  selectedDay === day
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {WEEKDAY_LABELS[day].short}
              </button>
            ))}
          </div>

          {/* Sector filter */}
          <select
            aria-label="Filtrar dotación por sector"
            value={weekSectorFilter}
            onChange={(e) => setWeekSectorFilter(e.target.value as SectorId | 'todos')}
            className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800"
          >
            <option value="todos">Todos los sectores</option>
            {state.sectors.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          {/* Shifts list grouped cleanly by employee */}
          {groupedShiftsForDay.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-2">
              <CalendarDays className="w-6 h-6 text-slate-300 mx-auto" />
              <p className="text-xs font-semibold text-slate-700">
                Sin turnos programados para {WEEKDAY_LABELS[selectedDay].full}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1 text-[11px] text-slate-500">
                <span>{WEEKDAY_LABELS[selectedDay].full}</span>
                <span className="font-mono tabular-nums">
                  {groupedShiftsForDay.length}{' '}
                  {groupedShiftsForDay.length === 1 ? 'empleado' : 'empleados'}
                </span>
              </div>

              {groupedShiftsForDay.map(({ employeeId: empId, employee: emp, shifts }) => (
                <div
                  key={empId}
                  className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5"
                >
                  {shifts.length === 1 ? (
                    (() => {
                      const sh = shifts[0];
                      const sec = state.sectors.find((s) => s.id === sh.sectorId);
                      return (
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-900 truncate">
                              {emp ? `${emp.firstName} ${emp.lastName}` : empId}
                            </div>
                            <div className="text-xs text-slate-600 mt-0.5">
                              {sec?.shortName} · {sh.position}
                            </div>
                            <div className="text-xs font-mono tabular-nums text-slate-900 mt-1 flex items-center gap-1.5 flex-wrap">
                              <span>
                                {sh.startTime}–{sh.endTime}
                              </span>
                              {sh.isOvernight && (
                                <span className="text-blue-700 font-sans text-[11px] font-medium">
                                  · Nocturno
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-medium text-slate-700 mt-0.5">
                              {formatShiftWeekdays(sh.weekdays)}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {ASSIGNMENT_TYPE_LABELS[sh.assignmentType]} · Desde{' '}
                              {sh.effectiveStartDate}
                              {sh.effectiveEndDate ? ` hasta ${sh.effectiveEndDate}` : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleShiftActive(sh.id)}
                            className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 text-[11px] font-medium text-slate-600 hover:bg-slate-50 shrink-0"
                          >
                            Pausar
                          </button>
                        </div>
                      );
                    })()
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                        <div className="text-sm font-bold text-slate-900 truncate">
                          {emp ? `${emp.firstName} ${emp.lastName}` : empId}
                        </div>
                        <span className="text-[11px] font-medium text-indigo-700 shrink-0">
                          {shifts.length} turnos diferenciados
                        </span>
                      </div>
                      <div className="space-y-2.5">
                        {shifts.map((sh) => {
                          const sec = state.sectors.find((s) => s.id === sh.sectorId);
                          return (
                            <div
                              key={sh.id}
                              className="flex items-start justify-between gap-2.5 bg-slate-50/80 rounded-lg p-2.5"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-slate-800">
                                  {sec?.shortName} · {sh.position}
                                </div>
                                <div className="text-xs font-mono tabular-nums text-slate-900 mt-0.5">
                                  {sh.startTime}–{sh.endTime}
                                  {sh.isOvernight ? ' (nocturno)' : ''}
                                </div>
                                <div className="text-[11px] text-slate-600">
                                  {formatShiftWeekdays(sh.weekdays)} ·{' '}
                                  {ASSIGNMENT_TYPE_LABELS[sh.assignmentType]}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleShiftActive(sh.id)}
                                className="min-h-[34px] px-2 rounded-lg border border-slate-200 bg-white text-[11px] font-medium text-slate-600 hover:bg-slate-50 shrink-0"
                              >
                                Pausar
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
