import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  Home,
  Menu,
  Settings,
  Smartphone,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from './components/BrandLogo';
import { NotificationDrawer } from './components/NotificationDrawer';
import { AnaliticaView } from './components/hub/AnaliticaView';
import { ConfiguracionView } from './components/hub/ConfiguracionView';
import { GestionView } from './components/hub/GestionView';
import { InicioView } from './components/hub/InicioView';
import { OrganizacionView } from './components/hub/OrganizacionView';
import { PersonalView } from './components/hub/PersonalView';
import { AppsOperativasView } from './components/mobile/AppsOperativasView';
import { ROLE_LABELS } from './data/seedData';
import { StoreProvider, useStore } from './data/store';
import { DeepLinkTarget, HubModuleId, MobileAppId } from './types/domain';

const NAV_ITEMS: {
  id: HubModuleId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'inicio', label: 'Inicio', icon: Home },
  { id: 'apps_operativas', label: 'Apps Operativas', icon: Smartphone },
  { id: 'organizacion', label: 'Organización', icon: Building2 },
  { id: 'gestion', label: 'Gestión', icon: Briefcase },
  { id: 'personal', label: 'Personal', icon: Users },
  { id: 'analitica', label: 'Analítica', icon: BarChart3 },
  { id: 'configuracion', label: 'Configuración', icon: Settings },
];

const MODULE_TITLES: Record<HubModuleId, string> = {
  inicio: 'Inicio',
  apps_operativas: 'Apps Operativas',
  organizacion: 'Organización',
  gestion: 'Gestión',
  personal: 'Personal',
  analitica: 'Analítica',
  configuracion: 'Configuración',
};

const HubShell: React.FC = () => {
  const { state, activeUser, activeRole, setActiveUserById } = useStore();
  const [activeModule, setActiveModule] = useState<HubModuleId>('apps_operativas');
  const [activeMobileApp, setActiveMobileApp] = useState<MobileAppId | null>(null);
  const [deepLinkContext, setDeepLinkContext] = useState<DeepLinkTarget | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadNotifications = useMemo(() => {
    return state.notifications.filter(
      (n) => !n.read && (activeRole === 'admin_vegen' || n.targetRoles.includes(activeRole))
    ).length;
  }, [state.notifications, activeRole]);

  const handleNavigate = (target: DeepLinkTarget) => {
    setDeepLinkContext(target);
    if (target.app) {
      setActiveModule('apps_operativas');
      setActiveMobileApp(target.app);
    } else if (target.hubModule) {
      setActiveModule(target.hubModule);
      setActiveMobileApp(null);
    }
    setMobileMenuOpen(false);
  };

  const handleSelectSidebar = (modId: HubModuleId) => {
    setActiveModule(modId);
    setActiveMobileApp(null);
    setDeepLinkContext(null);
    setMobileMenuOpen(false);
  };

  const handleOpenApp = (appId: MobileAppId | null, extra?: Partial<DeepLinkTarget>) => {
    setActiveMobileApp(appId);
    setDeepLinkContext(appId ? { app: appId, ...extra } : null);
  };

  const renderSidebarLinks = () => (
    <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Navegación principal">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isCurrent = activeModule === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelectSidebar(item.id)}
            className={`w-full min-h-[42px] px-3 rounded-lg flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
              isCurrent
                ? 'bg-emerald-700 text-white'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[#F8F9FA] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-[#14171A] text-white shrink-0 border-r border-slate-800 sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-white/10">
          <BrandLogo tone="light" />
        </div>
        {renderSidebarLinks()}
        <div className="px-4 py-4 border-t border-white/10 text-xs text-slate-400 space-y-1">
          <div className="text-slate-200 font-semibold truncate">
            {activeUser.firstName} {activeUser.lastName}
          </div>
          <div className="truncate">{ROLE_LABELS[activeRole]}</div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-[#14171A] text-white flex flex-col h-full">
            <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between">
              <BrandLogo tone="light" compact />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Cerrar menú"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-slate-300 hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSidebarLinks()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 lg:px-8 h-14 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú de navegación"
              className="lg:hidden min-h-[40px] min-w-[40px] -ml-1 inline-flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">La Rueda 1975</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 truncate">
                {MODULE_TITLES[activeModule]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Quick Demo Persona Switcher */}
            <label className="hidden sm:inline-flex items-center">
              <span className="sr-only">Cambiar usuario demo</span>
              <select
                value={activeUser.id}
                onChange={(e) => setActiveUserById(e.target.value)}
                className="min-h-[36px] max-w-[220px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {state.employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.firstName} {emp.lastName} ({ROLE_LABELS[emp.roleId]})
                  </option>
                ))}
              </select>
            </label>

            {/* In-app Notifications trigger */}
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label="Abrir notificaciones"
              className="relative min-h-[40px] px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Bell className="w-4 h-4" />
              <span className="hidden sm:inline">Alertas</span>
              {unreadNotifications > 0 && (
                <span className="font-mono text-emerald-700 font-bold tabular-nums">
                  ({unreadNotifications})
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 px-4 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {activeModule === 'inicio' && <InicioView onNavigate={handleNavigate} />}
          {activeModule === 'apps_operativas' && (
            <AppsOperativasView
              activeAppId={activeMobileApp}
              deepLinkContext={deepLinkContext}
              onOpenApp={handleOpenApp}
              onNavigate={handleNavigate}
            />
          )}
          {activeModule === 'organizacion' && (
            <OrganizacionView
              key={`org-${deepLinkContext?.hubSubTab || ''}`}
              initialTab={deepLinkContext?.hubSubTab}
              onNavigate={handleNavigate}
            />
          )}
          {activeModule === 'gestion' && (
            <GestionView
              key={`gest-${deepLinkContext?.hubSubTab || ''}`}
              initialTab={deepLinkContext?.hubSubTab}
              onNavigate={handleNavigate}
            />
          )}
          {activeModule === 'personal' && (
            <PersonalView
              key={`pers-${deepLinkContext?.hubSubTab || ''}-${deepLinkContext?.employeeId || ''}`}
              initialTab={deepLinkContext?.hubSubTab}
              highlightedEmployeeId={deepLinkContext?.employeeId}
              onNavigate={handleNavigate}
            />
          )}
          {activeModule === 'analitica' && <AnaliticaView />}
          {activeModule === 'configuracion' && <ConfiguracionView />}
        </main>
      </div>

      <NotificationDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        onNavigate={handleNavigate}
      />
    </div>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <HubShell />
    </StoreProvider>
  );
}
