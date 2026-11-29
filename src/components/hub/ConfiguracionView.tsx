import React, { useState } from 'react';
import { Check, RotateCcw, Shield, UserCheck } from 'lucide-react';
import { ROLE_LABELS } from '../../data/seedData';
import { APP_PERMISSIONS, useStore } from '../../data/store';
import { MobileAppId, RoleId } from '../../types/domain';

const APP_NAMES: Record<MobileAppId, string> = {
  alta_personal: 'Alta de personal',
  dotacion: 'Planificación de dotación',
  fichaje: 'Registro de turno',
  checklists: 'Procedimientos',
  compras: 'Solicitudes de compra',
  inventarios: 'Stock e inventarios',
  mermas: 'Mermas y desperdicios',
};

const ALL_ROLES: RoleId[] = [
  'admin_vegen',
  'gerencia_pablo',
  'rrhh_ramiro',
  'dotacion_raquel',
  'deposito_rene',
  'supervisor_sector',
  'empleado_operativo',
];

export const ConfiguracionView: React.FC = () => {
  const { state, activeUser, setActiveUserById, resetDemoData } = useStore();
  const [resetDone, setResetDone] = useState(false);

  const handleReset = () => {
    resetDemoData();
    setResetDone(true);
    setTimeout(() => setResetDone(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Configuración y roles
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Control de permisos por rol sobre la App, sus siete pantallas operativas y persistencia local de demostración.
        </p>
      </div>

      {/* Persona switcher */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <UserCheck className="w-4 h-4 text-emerald-700" />
          Perfiles organizacionales (9 perfiles demo)
        </div>
        <p className="text-xs text-slate-600 max-w-2xl">
          Seleccioná un perfil sintético para verificar cómo la matriz de permisos adapta la disponibilidad de cada módulo y pantalla de la App.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {state.employees.slice(0, 9).map((emp) => {
            const isActive = emp.id === activeUser.id;
            return (
              <button
                key={emp.id}
                type="button"
                onClick={() => setActiveUserById(emp.id)}
                className={`text-left p-3 rounded-xl border transition-colors ${
                  isActive
                    ? 'border-emerald-700 bg-emerald-50/70'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-bold text-slate-900">
                  {emp.firstName} {emp.lastName}
                </div>
                <div className="text-[11px] text-slate-600 mt-0.5">
                  {ROLE_LABELS[emp.roleId]} · {emp.position}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Permission Matrix */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <Shield className="w-4 h-4 text-slate-700" />
          <h2 className="text-sm font-bold text-slate-900">
            Matriz de permisos — Pantallas de la App
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Pantalla operativa</th>
                {ALL_ROLES.map((r) => (
                  <th key={r} className="py-2.5 px-3 font-semibold text-center whitespace-nowrap">
                    {ROLE_LABELS[r].split(' ')[0]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(Object.keys(APP_NAMES) as MobileAppId[]).map((appId) => (
                <tr key={appId} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                    {APP_NAMES[appId]}
                  </td>
                  {ALL_ROLES.map((r) => {
                    const allowed = APP_PERMISSIONS[appId].includes(r);
                    return (
                      <td key={r} className="py-3 px-3 text-center">
                        {allowed ? (
                          <Check className="w-4 h-4 text-emerald-700 mx-auto" />
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Demo persistence reset */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-slate-900">Persistencia local demo (localStorage)</h2>
          <p className="text-xs text-slate-600 max-w-xl">
            Todos los registros creados persisten al recargar el navegador. Los PINs y usuarios son sintéticos de demostración y no representan autenticación productiva.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="min-h-[42px] px-4 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          {resetDone ? 'Datos demo restaurados' : 'Restaurar datos demo'}
        </button>
      </section>
    </div>
  );
};
