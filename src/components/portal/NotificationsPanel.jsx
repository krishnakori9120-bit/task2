import { Bell, Check } from 'lucide-react';
import { formatTimestamp } from '../../utils/formatters';

export default function NotificationsPanel({
  notifications,
  onMarkRead,
  isLiveApi,
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Notifications
          </h2>
          <p className="text-xs text-slate-500">
            Status updates and administrative notices for your account
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
          <Bell className="h-3.5 w-3.5" />
          {notifications.filter((n) => !n.read).length} unread
        </span>
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
          {isLiveApi
            ? 'No notifications yet. Updates will appear here when grievance statuses change.'
            : 'Notifications load automatically when signed in with live Firestore.'}
        </div>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col justify-between gap-2 rounded-xl border p-4 sm:flex-row sm:items-center ${
                item.read
                  ? 'border-slate-200 bg-slate-50/50'
                  : 'border-indigo-200 bg-indigo-50/40'
              }`}
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {item.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">{item.message}</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {formatTimestamp(item.createdAt)}
                </p>
              </div>
              {!item.read && onMarkRead && (
                <button
                  type="button"
                  onClick={() => onMarkRead(item.id)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                >
                  <Check className="h-3.5 w-3.5" />
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
