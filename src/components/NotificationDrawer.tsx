import React from 'react';
import { Bell, CheckCheck, ChevronRight, X } from 'lucide-react';
import { useStore } from '../data/store';
import { AppNotification, DeepLinkTarget } from '../types/domain';

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (target: DeepLinkTarget) => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  open,
  onClose,
  onNavigate,
}) => {
  const { state, activeRole, markNotificationRead, markAllNotificationsRead } = useStore();

  if (!open) return null;

  const visibleNotifications = state.notifications.filter(
    (n) => activeRole === 'admin_vegen' || n.targetRoles.includes(activeRole)
  );
  const unreadCount = visibleNotifications.filter((n) => !n.read).length;

  const handleOpenNotification = (notif: AppNotification) => {
    markNotificationRead(notif.id);
    onNavigate({
      app: notif.targetApp,
      recordId: notif.targetRecordId,
      mobileTab: notif.targetTab,
    });
    onClose();
  };

  const severityTone = (severity: AppNotification['severity']) => {
    switch (severity) {
      case 'action':
        return 'text-emerald-700';
      case 'warning':
        return 'text-amber-700';
      case 'success':
        return 'text-emerald-700';
      default:
        return 'text-blue-700';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]">
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-label="Notificaciones operativas"
        className="relative z-10 flex h-full w-full max-w-md flex-col bg-white border-l border-slate-200 shadow-xl"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-bold text-slate-900">Notificaciones operativas</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {unreadCount > 0 ? `${unreadCount} sin leer` : 'Al día'} · Demo en aplicación (sin envío push real)
            </p>
          </div>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="min-h-[40px] px-2.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <CheckCheck className="w-4 h-4" />
                Leídas
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar notificaciones"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scroll divide-y divide-slate-100">
          {visibleNotifications.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <Bell className="w-8 h-8 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-700">Sin notificaciones para este rol</p>
              <p className="text-xs text-slate-500 mt-1">
                Los eventos de turnos, checklists y compras aparecerán aquí.
              </p>
            </div>
          ) : (
            visibleNotifications.map((notif) => (
              <button
                key={notif.id}
                type="button"
                onClick={() => handleOpenNotification(notif)}
                className={`w-full text-left px-5 py-4 flex items-start justify-between gap-3 transition-colors hover:bg-slate-50 ${
                  notif.read ? 'bg-white' : 'bg-slate-50/70'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className={`font-semibold ${severityTone(notif.severity)}`}>
                      {notif.categoryLabel}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="text-slate-500 tabular-nums font-mono text-[11px]">
                      {new Date(notif.timestamp).toLocaleTimeString('es-AR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {!notif.read && (
                      <>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="text-emerald-700 font-semibold">Nueva</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-slate-900 mt-1">{notif.title}</p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{notif.body}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
              </button>
            ))
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 text-[11px] text-slate-500 leading-relaxed">
          Simulación interna de alertas operativas. El envío push nativo se evaluará en la etapa productiva con backend y permisos de dispositivo.
        </div>
      </aside>
    </div>
  );
};
