import { Menu, Search, Sparkles } from 'lucide-react';

export default function Topbar({
  searchQuery,
  onSearchChange,
  onOpenMenu,
  dataSource = 'demo',
  userLabel = 'Preview User',
}) {
  const statusLabel =
    dataSource === 'api'
      ? 'Live Database'
      : dataSource === 'loading'
        ? 'Connecting...'
        : 'Sample Data';

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search complaints, root causes, IDs..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <span className="hidden text-xs font-medium text-slate-600 md:inline">
          {userLabel}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${
            dataSource === 'api'
              ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
              : 'bg-indigo-50 text-indigo-700 ring-indigo-200'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Data:</span> {statusLabel}
        </span>
      </div>
    </header>
  );
}
