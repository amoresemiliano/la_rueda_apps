import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  UserPlus,
} from 'lucide-react';
import { CONTRACT_LABELS, EMPLOYMENT_STATUS_LABELS, getTodayIso } from '../../../data/seedData';
import { useStore } from '../../../data/store';
import {
  ContractModality,
  DeepLinkTarget,
  Employee,
  EmploymentStatus,
  SectorId,
} from '../../../types/domain';

interface AppAltaPersonalProps {
  onNavigate: (target: DeepLinkTarget) => void;
}

export const AppAltaPersonal: React.FC<AppAltaPersonalProps> = ({ onNavigate }) => {
  const { state, createEmployee } = useStore();
  const today = getTodayIso();

  const nextSuggestedLegajo = useMemo(() => {
    const nums = state.employees
      .map((e) => parseInt(e.legajo.replace(/\D/g, ''), 10))
      .filter((n) => !Number.isNaN(n));
    const max = nums.length ? Math.max(...nums) : 60;
    return `LR-${String(max + 1).padStart(4, '0')}`;
  }, [state.employees]);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [legajo, setLegajo] = useState(nextSuggestedLegajo);
  const [dni, setDni] = useState('');
  const [cuil, setCuil] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  const [hireDate, setHireDate] = useState(today);
  const [contractModality, setContractModality] = useState<ContractModality>('efectivo_tiempo_completo');
  const [employmentStatus, setEmploymentStatus] = useState<EmploymentStatus>('periodo_prueba');
  const [weeklyHours, setWeeklyHours] = useState('44');

  const [sectorId, setSectorId] = useState<SectorId>('cocina');
  const selectedSector = state.sectors.find((s) => s.id === sectorId) || state.sectors[0];
  const [position, setPosition] = useState<string>(selectedSector.positions[0] || 'Ayudante de Cocina');
  const [supervisorId, setSupervisorId] = useState<string>(selectedSector.supervisorEmployeeId);
  const [assignmentEffectiveDate, setAssignmentEffectiveDate] = useState(today);
  const [demoPin, setDemoPin] = useState('');
  const [notes, setNotes] = useState('');

  const [error, setError] = useState('');
  const [createdEmployee, setCreatedEmployee] = useState<Employee | null>(null);

  const supervisors = useMemo(
    () => state.employees.filter((e) => e.isSupervisor || e.roleId !== 'empleado_operativo'),
    [state.employees]
  );

  const handleSectorChange = (newSectorId: SectorId) => {
    setSectorId(newSectorId);
    const sec = state.sectors.find((s) => s.id === newSectorId);
    if (sec) {
      setPosition(sec.positions[0] || '');
      setSupervisorId(sec.supervisorEmployeeId);
    }
  };

  const validateStep = (targetStep: number): boolean => {
    setError('');
    if (targetStep === 1) {
      if (!firstName.trim() || !lastName.trim()) {
        setError('Ingresá nombre y apellido del empleado.');
        return false;
      }
      if (!legajo.trim()) {
        setError('Ingresá un número de legajo.');
        return false;
      }
      if (!dni.trim()) {
        setError('Ingresá el DNI.');
        return false;
      }
      if (state.employees.some((e) => e.legajo.toUpperCase() === legajo.trim().toUpperCase())) {
        setError(`El legajo ${legajo.trim().toUpperCase()} ya está registrado.`);
        return false;
      }
      if (
        state.employees.some(
          (e) => e.dni.replace(/\D/g, '') === dni.trim().replace(/\D/g, '')
        )
      ) {
        setError(`Ya existe un empleado con el DNI ${dni.trim()}.`);
        return false;
      }
    }
    if (targetStep === 2) {
      if (!hireDate) {
        setError('Seleccioná la fecha de ingreso.');
        return false;
      }
    }
    if (targetStep === 3) {
      if (!position) {
        setError('Seleccioná un puesto del catálogo.');
        return false;
      }
      if (demoPin && !/^\d{4}$/.test(demoPin)) {
        setError('El PIN demo opcional debe tener exactamente 4 dígitos.');
        return false;
      }
    }
    return true;
  };

  const goNext = () => {
    if (validateStep(step)) {
      setStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s));
    }
  };

  const handleConfirm = () => {
    const res = createEmployee({
      firstName,
      lastName,
      legajo,
      dni,
      cuil: cuil || `20-${dni.replace(/\D/g, '')}-0`,
      phone,
      email,
      hireDate,
      contractModality,
      employmentStatus,
      weeklyHours: Number(weeklyHours) || 44,
      sectorId,
      position,
      supervisorId: supervisorId || null,
      assignmentEffectiveDate,
      demoPin: demoPin || undefined,
      notes,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setCreatedEmployee(res.employee);
  };

  const handleReset = () => {
    setCreatedEmployee(null);
    setStep(1);
    setFirstName('');
    setLastName('');
    setDni('');
    setCuil('');
    setPhone('');
    setEmail('');
    setDemoPin('');
    setNotes('');
    setError('');
    const nextNum =
      Math.max(
        60,
        ...state.employees.map((e) => parseInt(e.legajo.replace(/\D/g, ''), 10) || 0)
      ) + 1;
    setLegajo(`LR-${String(nextNum).padStart(4, '0')}`);
  };

  if (createdEmployee) {
    const sec = state.sectors.find((s) => s.id === createdEmployee.sectorId);
    const sup = state.employees.find((e) => e.id === createdEmployee.supervisorId);
    return (
      <div className="px-4 py-6 space-y-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 inline-flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Alta registrada correctamente</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            <strong>
              {createdEmployee.firstName} {createdEmployee.lastName}
            </strong>{' '}
            ({createdEmployee.legajo}) ya figura en Personal → Legajos, en la estructura de{' '}
            {sec?.shortName} y está disponible para asignar turnos en Dotación.
          </p>

          <div className="text-left bg-slate-50 border border-slate-100 rounded-xl p-3.5 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Sector / Puesto</span>
              <span className="font-semibold text-slate-900">
                {sec?.shortName} · {createdEmployee.position}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Supervisor</span>
              <span className="font-medium text-slate-800">
                {sup ? `${sup.firstName} ${sup.lastName}` : 'Sin asignar'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Ingreso</span>
              <span className="font-mono tabular-nums text-slate-800">{createdEmployee.hireDate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">PIN demo generado</span>
              <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                {createdEmployee.demoPin}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() =>
              onNavigate({
                hubModule: 'personal',
                hubSubTab: 'legajos',
                employeeId: createdEmployee.id,
              })
            }
            className="w-full min-h-[48px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            Ver legajo en Personal
          </button>

          <button
            type="button"
            onClick={() =>
              onNavigate({
                app: 'dotacion',
                employeeId: createdEmployee.id,
              })
            }
            className="w-full min-h-[48px] px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <CalendarClock className="w-4 h-4 text-blue-700" />
            Asignar turno en Dotación
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="w-full min-h-[44px] px-4 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            Cargar otro ingreso
          </button>
        </div>
      </div>
    );
  }

  const stepsMeta = [
    { num: 1, label: 'Identificación' },
    { num: 2, label: 'Contratación' },
    { num: 3, label: 'Asignación' },
    { num: 4, label: 'Revisión' },
  ];

  const supervisorObj = state.employees.find((e) => e.id === supervisorId);

  return (
    <div className="px-4 py-4 space-y-4">
      {/* Step indicator */}
      <div className="bg-teal-50/60 border border-teal-200/80 rounded-xl p-3">
        <div className="flex items-center justify-between text-xs text-teal-900 mb-2">
          <span className="font-semibold">
            Paso {step} de 4 — {stepsMeta[step - 1].label}
          </span>
          <span className="font-mono tabular-nums text-teal-700 font-semibold">{step * 25}%</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {stepsMeta.map((st) => (
            <div
              key={st.num}
              className={`h-1.5 rounded-full transition-colors ${
                st.num <= step ? 'bg-teal-700' : 'bg-teal-200/70'
              }`}
            />
          ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 flex items-start gap-2 text-xs text-red-700"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Step 1: Identificación */}
      {step === 1 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3.5">
          <p className="text-xs text-slate-500">
            Completá los datos básicos del legajo. Se validará automáticamente que no existan duplicados.
          </p>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700" htmlFor="alta-nombre">
              Nombre *
            </label>
            <input
              id="alta-nombre"
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Ej: Tomás"
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700" htmlFor="alta-apellido">
              Apellido *
            </label>
            <input
              id="alta-apellido"
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Ej: Mendoza"
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700" htmlFor="alta-legajo">
                Legajo *
              </label>
              <input
                id="alta-legajo"
                type="text"
                value={legajo}
                onChange={(e) => setLegajo(e.target.value.toUpperCase())}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700" htmlFor="alta-dni">
                DNI *
              </label>
              <input
                id="alta-dni"
                type="text"
                inputMode="numeric"
                value={dni}
                onChange={(e) => setDni(e.target.value)}
                placeholder="40.123.456"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700" htmlFor="alta-cuil">
              CUIL (opcional)
            </label>
            <input
              id="alta-cuil"
              type="text"
              value={cuil}
              onChange={(e) => setCuil(e.target.value)}
              placeholder="20-40123456-7"
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700" htmlFor="alta-tel">
              Teléfono
            </label>
            <input
              id="alta-tel"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+54 9 341 555-0190"
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700" htmlFor="alta-email">
              Email
            </label>
            <input
              id="alta-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nombre@larueda1975.com.ar"
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>
      )}

      {/* Step 2: Contratación */}
      {step === 2 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3.5">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700" htmlFor="alta-fecha">
              Fecha de ingreso *
            </label>
            <input
              id="alta-fecha"
              type="date"
              value={hireDate}
              onChange={(e) => setHireDate(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700" htmlFor="alta-modalidad">
              Modalidad contractual
            </label>
            <select
              id="alta-modalidad"
              value={contractModality}
              onChange={(e) => setContractModality(e.target.value as ContractModality)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {Object.entries(CONTRACT_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700" htmlFor="alta-estado">
              Estado laboral
            </label>
            <select
              id="alta-estado"
              value={employmentStatus}
              onChange={(e) => setEmploymentStatus(e.target.value as EmploymentStatus)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {Object.entries(EMPLOYMENT_STATUS_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700" htmlFor="alta-horas">
              Carga horaria semanal (horas)
            </label>
            <input
              id="alta-horas"
              type="number"
              inputMode="numeric"
              min={8}
              max={48}
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>
      )}

      {/* Step 3: Asignación */}
      {step === 3 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3.5">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700" htmlFor="alta-sector">
              Sector *
            </label>
            <select
              id="alta-sector"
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

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700" htmlFor="alta-puesto">
              Puesto (catálogo del sector) *
            </label>
            <select
              id="alta-puesto"
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {selectedSector.positions.map((pos) => (
                <option key={pos} value={pos}>
                  {pos}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700" htmlFor="alta-supervisor">
              Supervisor directo
            </label>
            <select
              id="alta-supervisor"
              value={supervisorId}
              onChange={(e) => setSupervisorId(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {supervisors.map((sup) => (
                <option key={sup.id} value={sup.id}>
                  {sup.firstName} {sup.lastName} ({sup.position})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700" htmlFor="alta-vigencia">
              Vigencia de asignación
            </label>
            <input
              id="alta-vigencia"
              type="date"
              value={assignmentEffectiveDate}
              onChange={(e) => setAssignmentEffectiveDate(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700" htmlFor="alta-pin">
              PIN demo de 4 dígitos (opcional, se genera automático si se deja vacío)
            </label>
            <input
              id="alta-pin"
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={demoPin}
              onChange={(e) => setDemoPin(e.target.value.replace(/\D/g, ''))}
              placeholder="Ej: 4321"
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700" htmlFor="alta-notas">
              Observaciones (opcional)
            </label>
            <textarea
              id="alta-notas"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Talle uniforme, libreta sanitaria, etc."
              className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>
      )}

      {/* Step 4: Revisión */}
      {step === 4 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Resumen del nuevo legajo</h3>
          <dl className="divide-y divide-slate-100 text-xs">
            <div className="py-2 flex justify-between gap-2">
              <dt className="text-slate-500">Empleado</dt>
              <dd className="font-semibold text-slate-900 text-right">
                {firstName} {lastName}
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-2">
              <dt className="text-slate-500">Legajo / DNI</dt>
              <dd className="font-mono text-slate-900 text-right">
                {legajo} · {dni}
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-2">
              <dt className="text-slate-500">Ingreso / Modalidad</dt>
              <dd className="text-slate-800 text-right">
                {hireDate} · {CONTRACT_LABELS[contractModality]}
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-2">
              <dt className="text-slate-500">Estado / Horas</dt>
              <dd className="text-slate-800 text-right">
                {EMPLOYMENT_STATUS_LABELS[employmentStatus]} · {weeklyHours} hs/sem
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-2">
              <dt className="text-slate-500">Sector / Puesto</dt>
              <dd className="font-semibold text-slate-900 text-right">
                {selectedSector.shortName} · {position}
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-2">
              <dt className="text-slate-500">Supervisor</dt>
              <dd className="text-slate-800 text-right">
                {supervisorObj ? `${supervisorObj.firstName} ${supervisorObj.lastName}` : '—'}
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-2">
              <dt className="text-slate-500">Vigencia asignación</dt>
              <dd className="font-mono text-slate-800 text-right">{assignmentEffectiveDate}</dd>
            </div>
          </dl>
        </div>
      )}

      {/* Navigation buttons */}
      <div className="flex items-center gap-2.5 pt-1">
        {step > 1 && (
          <button
            type="button"
            onClick={() => {
              setError('');
              setStep((s) => (s - 1) as 1 | 2 | 3 | 4);
            }}
            className="min-h-[48px] px-4 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            Anterior
          </button>
        )}

        {step < 4 ? (
          <button
            type="button"
            onClick={goNext}
            className="flex-1 min-h-[48px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            Continuar
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 min-h-[48px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
            Confirmar alta de personal
          </button>
        )}
      </div>
    </div>
  );
};
