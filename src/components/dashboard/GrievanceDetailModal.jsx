import { useEffect, useState } from 'react';
import {
  X,
  Lightbulb,
  ShieldCheck,
  Repeat,
  Sparkles,
  CheckCircle2,
  Clock,
  Save,
  MapPin,
  ExternalLink,
} from 'lucide-react';
import { getSeverityStyle, getStatusStyle } from '../../utils/badgeStyles';
import { formatReporterName, formatTimestamp } from '../../utils/formatters';
import { buildOsmUrl } from '../../utils/geo';

const GRIEVANCE_STATUSES = [
  'New',
  'Under Review',
  'In Progress',
  'Repeated Pattern',
  'Action Assigned',
  'Resolved',
  'Rejected',
];
const SEVERITIES = ['High', 'Medium', 'Low'];

export default function GrievanceDetailModal(props) {
  const isOpen = Boolean(props.grievance || props.cluster);
  if (!isOpen) return null;

  const modalKey = `${props.grievance?.id ?? 'none'}-${props.cluster?.id ?? 'none'}`;
  return <GrievanceDetailModalContent key={modalKey} {...props} />;
}

function GrievanceDetailModalContent({
  grievance,
  cluster,
  onClose,
  isAdmin = false,
  isLiveApi = false,
  departments = [],
  onAdminUpdate,
  onAnalyzeAi,
  onApproveAi,
}) {
  const [status, setStatus] = useState(grievance?.status ?? 'New');
  const [severity, setSeverity] = useState(grievance?.severity ?? 'Medium');
  const [department, setDepartment] = useState(
    grievance?.department ?? 'Billing & Refunds'
  );
  const [assignedOfficer, setAssignedOfficer] = useState(
    grievance?.assignedOfficer ?? ''
  );
  const [adminRemark, setAdminRemark] = useState(grievance?.adminRemark ?? '');
  const [savingAdmin, setSavingAdmin] = useState(false);
  const [runningAi, setRunningAi] = useState(false);
  const [approvingAi, setApprovingAi] = useState(false);
  const [modalFeedback, setModalFeedback] = useState('');

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const headerTag = grievance
    ? `${grievance.complaintCode ?? grievance.id} • ${grievance.department}`
    : `${cluster.id} • ${cluster.category}`;
  const modalTitle = grievance
    ? 'Grievance Analysis Summary'
    : 'Cluster Action Plan Summary';

  const handleSaveTriage = async (e) => {
    e.preventDefault();
    if (!onAdminUpdate || !grievance) return;
    setSavingAdmin(true);
    setModalFeedback('');
    try {
      await onAdminUpdate(grievance.id, {
        status,
        severity,
        department,
        assignedOfficer: assignedOfficer.trim() || null,
        adminRemark: adminRemark.trim(),
      });
      setModalFeedback('Administrative update saved.');
    } catch (err) {
      setModalFeedback(err?.message || 'Failed to save update.');
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleRunAi = async () => {
    if (!onAnalyzeAi || !grievance) return;
    setRunningAi(true);
    setModalFeedback('');
    try {
      await onAnalyzeAi(grievance.id);
      setModalFeedback('Gemini AI analysis generated. Review before approving.');
    } catch (err) {
      setModalFeedback(err?.message || 'Unable to run Gemini AI analysis.');
    } finally {
      setRunningAi(false);
    }
  };

  const handleApproveAi = async () => {
    if (!onApproveAi || !grievance) return;
    setApprovingAi(true);
    setModalFeedback('');
    try {
      await onApproveAi(grievance.id);
      setModalFeedback('AI recommendation approved and linked to cluster.');
    } catch (err) {
      setModalFeedback(err?.message || 'Unable to approve AI recommendation.');
    } finally {
      setApprovingAi(false);
    }
  };

  const availableDepartments =
    departments.length > 0
      ? departments
      : ['Billing & Refunds', 'Authentication', 'Customer Support', 'Logistics', 'Operations'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-indigo-600">{headerTag}</span>
            <h3
              id="modal-title"
              className="mt-1 text-lg font-bold text-slate-900"
            >
              {modalTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {modalFeedback && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-xs font-medium text-indigo-800">
              {modalFeedback}
            </div>
          )}

          {grievance && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getSeverityStyle(
                    grievance.severity
                  )}`}
                >
                  {grievance.severity} Severity
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusStyle(
                    grievance.status
                  )}`}
                >
                  {grievance.status}
                </span>
                {grievance.assignedOfficer && (
                  <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    Officer: {grievance.assignedOfficer}
                  </span>
                )}
              </div>
              <p className="mt-2.5 text-sm font-medium text-slate-900">
                {grievance.summary}
              </p>
              {grievance.description &&
                grievance.description !== grievance.summary && (
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {grievance.description}
                  </p>
                )}
              <p className="mt-1.5 text-xs text-slate-500">
                Reported by {formatReporterName(grievance.reporter)} on{' '}
                {formatTimestamp(grievance.submittedAt)}
              </p>

              {(grievance.location || grievance.coordinates) && (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-indigo-600" />
                  <span>{grievance.location || 'Unspecified'}</span>
                  {grievance.coordinates && (
                    <a
                      href={buildOsmUrl(grievance.coordinates)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                    >
                      ({grievance.coordinates.lat}, {grievance.coordinates.lng})
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}

              {grievance.attachment?.dataUrl && (
                <div className="mt-3">
                  <p className="text-[11px] font-semibold text-slate-600">
                    Supporting Attachment: {grievance.attachment.name}
                  </p>
                  <img
                    src={grievance.attachment.dataUrl}
                    alt={grievance.attachment.name}
                    className="mt-1.5 max-h-48 rounded-lg border border-slate-200 object-contain"
                  />
                </div>
              )}

              {grievance.adminRemark && (
                <p className="mt-2 rounded-lg bg-white p-2.5 text-xs text-slate-700 ring-1 ring-slate-200">
                  <strong>Officer Remark:</strong> {grievance.adminRemark}
                </p>
              )}
            </div>
          )}

          {cluster ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
                  <Repeat className="h-4 w-4" />
                  Matched Repeat Cluster: {cluster.id} ({cluster.occurrences}{' '}
                  similar complaints)
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {cluster.title}
                </p>
              </div>

              <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                  <Lightbulb className="h-4 w-4" />
                  Suspected Root Cause ({cluster.confidence}% confidence)
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">
                  {cluster.rootCause}
                </p>
                {cluster.uncertaintyNote && (
                  <p className="mt-1.5 text-[11px] italic text-amber-700">
                    Note: {cluster.uncertaintyNote}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                  <ShieldCheck className="h-4 w-4" />
                  Recommended Preventive Action
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">
                  {cluster.preventiveAction}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
              No repeat complaint cluster has been linked to this grievance yet.
            </div>
          )}

          {/* Admin AI Triage & Recommendation Section */}
          {isAdmin && grievance && isLiveApi && (
            <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/30 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-bold text-indigo-800">
                  <Sparkles className="h-4 w-4" />
                  Gemini AI Analysis (Human Approval Required)
                </p>
                <button
                  type="button"
                  disabled={runningAi}
                  onClick={handleRunAi}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {runningAi ? 'Analyzing...' : 'Analyze with Gemini AI'}
                </button>
              </div>

              {grievance.aiAnalysis && (
                <div className="space-y-2 rounded-lg bg-white p-3 text-xs ring-1 ring-indigo-100">
                  <p>
                    <strong>AI Suggested Dept / Severity:</strong>{' '}
                    {grievance.aiAnalysis.suggestedDepartment} •{' '}
                    {grievance.aiAnalysis.suggestedSeverity} (
                    {grievance.aiAnalysis.confidence}% confidence)
                  </p>
                  <p>
                    <strong>Summary:</strong> {grievance.aiAnalysis.summary}
                  </p>
                  <p>
                    <strong>Root Cause Hypothesis:</strong>{' '}
                    {grievance.aiAnalysis.rootCauseHypothesis}
                  </p>
                  <p className="text-amber-700">
                    <strong>Uncertainty:</strong>{' '}
                    {grievance.aiAnalysis.uncertaintyNote}
                  </p>
                  <p>
                    <strong>Recommended Preventive Action:</strong>{' '}
                    {grievance.aiAnalysis.recommendedPermanentAction}
                  </p>
                  {!grievance.aiAnalysis.approved ? (
                    <button
                      type="button"
                      disabled={approvingAi}
                      onClick={handleApproveAi}
                      className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {approvingAi
                        ? 'Approving...'
                        : 'Approve & Create/Link Cluster'}
                    </button>
                  ) : (
                    <p className="font-semibold text-emerald-700">
                      Approved by {grievance.aiAnalysis.approvedBy}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Admin Triage Controls */}
          {isAdmin && grievance && isLiveApi && (
            <form
              onSubmit={handleSaveTriage}
              className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <p className="text-xs font-bold text-slate-800">
                Administrative Assignment &amp; Status Update
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <select
                  aria-label="Update status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                >
                  {GRIEVANCE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Update priority"
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                >
                  {SEVERITIES.map((sev) => (
                    <option key={sev} value={sev}>
                      {sev}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Assign department"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                >
                  {availableDepartments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={assignedOfficer}
                  onChange={(e) => setAssignedOfficer(e.target.value)}
                  placeholder="Assigned Officer Name"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <textarea
                rows={2}
                value={adminRemark}
                onChange={(e) => setAdminRemark(e.target.value)}
                placeholder="Add administrative remark or resolution update..."
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              />
              <button
                type="submit"
                disabled={savingAdmin}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {savingAdmin ? 'Saving...' : 'Save Administrative Update'}
              </button>
            </form>
          )}

          {/* Status History Timeline */}
          {grievance?.statusHistory?.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                Status Timeline
              </p>
              <ul className="mt-2 space-y-2">
                {grievance.statusHistory.map((entry, idx) => (
                  <li
                    key={`${entry.status}-${idx}`}
                    className="flex items-start justify-between gap-2 text-xs text-slate-600"
                  >
                    <span>
                      <strong className="text-slate-800">{entry.status}</strong> —{' '}
                      {entry.note}
                    </span>
                    <span className="shrink-0 text-[11px] text-slate-400">
                      {formatTimestamp(entry.updatedAt)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
