import { Filter, Eye, ArrowUpDown } from 'lucide-react';
import { getSeverityStyle, getStatusStyle } from '../../utils/badgeStyles';
import { formatReporterName, formatTimestamp } from '../../utils/formatters';

export default function GrievanceList({
  grievances,
  departments,
  selectedDepartment,
  onDepartmentChange,
  selectedStatus = 'All',
  onStatusChange,
  sortBy = 'newest',
  onSortChange,
  onSelectGrievance,
  title = 'Recent Grievances',
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="mb-4 flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500">
            Click any grievance to inspect its status history, cluster link, and
            root cause
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Filter className="h-4 w-4 text-slate-400" />
            <label htmlFor="department-filter" className="sr-only">
              Filter by department
            </label>
            <select
              id="department-filter"
              value={selectedDepartment}
              onChange={(e) => onDepartmentChange(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none"
            >
              <option value="All">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {onStatusChange && (
            <div>
              <label htmlFor="status-filter" className="sr-only">
                Filter by status
              </label>
              <select
                id="status-filter"
                value={selectedStatus}
                onChange={(e) => onStatusChange(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none"
              >
                <option value="All">All Statuses</option>
                <option value="New">New</option>
                <option value="Under Review">Under Review</option>
                <option value="In Progress">In Progress</option>
                <option value="Repeated Pattern">Repeated Pattern</option>
                <option value="Action Assigned">Action Assigned</option>
                <option value="Resolved">Resolved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          )}

          {onSortChange && (
            <div className="flex items-center gap-1">
              <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
              <label htmlFor="sort-order" className="sr-only">
                Sort grievances
              </label>
              <select
                id="sort-order"
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="severity">Highest Severity</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {grievances.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
          No grievances match the current search or filters.
        </div>
      ) : (
        <>
          {/* Mobile card layout */}
          <div className="space-y-3 md:hidden">
            {grievances.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectGrievance(item)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-left transition-colors hover:border-indigo-200 hover:bg-white"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-indigo-600">
                    {item.complaintCode ?? item.id}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getSeverityStyle(
                      item.severity
                    )}`}
                  >
                    {item.severity}
                  </span>
                </div>
                <p className="mt-2 text-sm font-medium text-slate-900">
                  {item.summary}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>{item.department}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${getStatusStyle(
                      item.status
                    )}`}
                  >
                    {item.status}
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* Desktop table layout */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  <th className="py-3 pr-4">ID</th>
                  <th className="py-3 pr-4">Complaint Summary</th>
                  <th className="py-3 pr-4">Department</th>
                  <th className="py-3 pr-4">Cluster</th>
                  <th className="py-3 pr-4">Severity</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {grievances.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => onSelectGrievance(item)}
                    className="cursor-pointer transition-colors hover:bg-slate-50"
                  >
                    <td className="py-3.5 pr-4 font-semibold whitespace-nowrap text-indigo-600">
                      {item.complaintCode ?? item.id}
                    </td>
                    <td className="max-w-md py-3.5 pr-4 text-slate-800">
                      <p className="line-clamp-1 font-medium">{item.summary}</p>
                      <p className="text-xs text-slate-400">
                        {formatReporterName(item.reporter)} •{' '}
                        {formatTimestamp(item.submittedAt)}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4 whitespace-nowrap text-slate-600">
                      {item.department}
                    </td>
                    <td className="py-3.5 pr-4 whitespace-nowrap text-xs font-semibold text-slate-700">
                      {item.clusterId
                        ? item.repeatCount
                          ? `${item.clusterId} (${item.repeatCount}x)`
                          : item.clusterId
                        : 'Pending'}
                    </td>
                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getSeverityStyle(
                          item.severity
                        )}`}
                      >
                        {item.severity}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusStyle(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectGrievance(item);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
