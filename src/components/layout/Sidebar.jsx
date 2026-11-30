import { useEffect } from 'react';
import {
  LayoutDashboard,
  Repeat,
  ShieldCheck,
  Inbox,
  BrainCircuit,
  BarChart3,
  Building2,
  MapPin,
  Bell,
  UserCog,
  LogOut,
  X,
} from 'lucide-react';

const ADMIN_NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'clusters', label: 'Repeat Clusters', icon: Repeat },
  { id: 'actions', label: 'Preventive Actions', icon: ShieldCheck },
  { id: 'grievances', label: 'All Grievances', icon: Inbox },
  { id: 'map', label: 'Location Map', icon: MapPin },
  { id: 'analytics', label: 'Analytics & AI', icon: BarChart3 },
  { id: 'departments', label: 'Departments & Officers', icon: Building2 },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'profile', label: 'Profile Settings', icon: UserCog },
];

const CITIZEN_NAV_ITEMS = [
  { id: 'overview', label: 'Citizen Home', icon: LayoutDashboard },
  { id: 'grievances', label: 'My Grievances', icon: Inbox },
  { id: 'map', label: 'Location Map', icon: MapPin },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'profile', label: 'Profile Settings', icon: UserCog },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  isOpen,
  onClose,
  dataSource = 'demo',
  role = 'admin',
  unreadNotifications = 0,
  onLogout,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleSelect = (tabId) => {
    onSelectTab(tabId);
    onClose();
  };

  const navItems = role === 'citizen' ? CITIZEN_NAV_ITEMS : ADMIN_NAV_ITEMS;

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-slate-900">
                GrievanceIQ AI
              </p>
              <p className="text-[11px] font-medium text-slate-500 capitalize">
                {role} Portal
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-4" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-indigo-600' : 'text-slate-400'
                  }`}
                />
                <span className="flex-1">{item.label}</span>
                {item.id === 'notifications' && unreadNotifications > 0 && (
                  <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    {unreadNotifications}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-3 p-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs font-semibold text-slate-800">
              {dataSource === 'api'
                ? 'Firestore Connected'
                : 'Frontend Preview Mode'}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {dataSource === 'api'
                ? 'Connected to Cloud Firestore & Express REST API.'
                : 'Showing sample data until backend credentials are configured.'}
            </p>
          </div>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out / Landing
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
