'use client';

// components/dashboard/widgets/NotificationsPanel.tsx

import { Bell, X, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DashboardNotification } from '@/lib/services/dashboard.service';

interface Props {
  notifications: DashboardNotification[];
  error?:        string;
  onMarkRead:    (id: string) => void;
}

export function NotificationsPanel({ notifications, error, onMarkRead }: Props) {
  const unreadCount = notifications.filter((n) => n.status === 'UNREAD').length;

  return (
    <Card className="border border-slate-100 shadow-none h-full">
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          <Bell className="h-4 w-4 text-orange-500" />
          Notifications
          {unreadCount > 0 && (
            <span className="text-xs font-semibold bg-orange-500 text-white rounded-full px-1.5 py-0.5 leading-none">
              {unreadCount}
            </span>
          )}
        </CardTitle>
      </CardHeader>

      <CardContent className="pt-0">
        {error ? (
          <div className="flex items-center gap-2 py-4 text-sm text-slate-400">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            Notifications unavailable.
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-10">
            <Bell className="h-12 w-12 text-slate-100 mx-auto mb-2" />
            <p className="text-sm text-slate-400">All caught up!</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto pr-0.5">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`relative flex gap-2.5 p-3 rounded-xl border transition-colors ${
                  n.status === 'UNREAD'
                    ? 'bg-blue-50/60 border-blue-100'
                    : 'bg-slate-50 border-slate-100'
                }`}
              >
                {/* Unread indicator dot */}
                {n.status === 'UNREAD' && (
                  <span className="absolute top-4 left-3.5 w-1.5 h-1.5 rounded-full bg-blue-500" />
                )}

                <div className="flex-1 min-w-0 pl-3">
                  <div className="flex items-start justify-between gap-2">
                    <p
                      className={`text-xs font-semibold leading-snug ${
                        n.status === 'UNREAD' ? 'text-slate-900' : 'text-slate-600'
                      }`}
                    >
                      {n.title}
                    </p>
                    {n.status === 'UNREAD' && (
                      <button
                        onClick={() => onMarkRead(n.id)}
                        className="flex-shrink-0 text-slate-300 hover:text-slate-500 transition-colors"
                        aria-label="Mark as read"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    {new Date(n.createdAt).toLocaleDateString('en-NG', {
                      day: 'numeric', month: 'short',
                    })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}