import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, RefreshCw, AlertTriangle, CheckCircle2 } from 'lucide-react';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import KpiGrid from '../components/dashboard/KpiGrid';
import RepeatClustersPanel from '../components/dashboard/RepeatClustersPanel';
import PreventiveActionsPanel from '../components/dashboard/PreventiveActionsPanel';
import GrievanceList from '../components/dashboard/GrievanceList';
import GrievanceDetailModal from '../components/dashboard/GrievanceDetailModal';
import SubmitGrievanceModal from '../components/dashboard/SubmitGrievanceModal';
import AnalyticsPanel from '../components/portal/AnalyticsPanel';
import DepartmentsPanel from '../components/portal/DepartmentsPanel';
import LocationMapPanel from '../components/portal/LocationMapPanel';
import NotificationsPanel from '../components/portal/NotificationsPanel';
import ProfileSettingsPanel from '../components/portal/ProfileSettingsPanel';
import { useAuth } from '../context/useAuth';
import { GRIEVANCES, REPEAT_CLUSTERS } from '../data/mockGrievances';
import {
  analyzeGrievanceWithAi,
  approveAiRecommendation,
  askAiInsights,
  createDepartment,
  createGrievance,
  fetchAnalyticsSummary,
  fetchClusters,
  fetchDepartments,
  fetchGrievances,
  fetchHealth,
  fetchNotifications,
  fetchUsers,
  markNotificationRead,
  updateGrievanceAdmin,
  updatePreventiveActionStatus,
  updateUserProfile,
  updateUserRole,
} from '../services/grievanceApi';
import { formatReporterName } from '../utils/formatters';

const DEFAULT_DEPARTMENTS = [
  {
    id: 'dept-billing',
    name: 'Billing & Refunds',
    description: 'Order cancellations, payment webhooks, and refund reconciliation.',
    leadOfficer: 'Payments Platform Lead',
  },
  {
    id: 'dept-auth',
    name: 'Authentication',
    description: 'OTP delivery, login reliability, and account security.',
    leadOfficer: 'Identity & Access Lead',
  },
  {
    id: 'dept-support',
    name: 'Customer Support',
    description: 'Warranty claims, appeal transparency, and case communication.',
    leadOfficer: 'Support Ops Lead',
  },
  {
    id: 'dept-logistics',
    name: 'Logistics',
    description: 'Express shipping, hub sorting, and fragile package handling.',
    leadOfficer: 'Fulfillment Lead',
  },
];

const SEVERITY_RANK = { High: 3, Medium: 2, Low: 1 };

export default function DashboardPage() {
  const {
    firebaseUser,
    profile,
    demoMode,
    getIdToken,
    logout,
    exitDemoPreview,
    refreshProfile,
  } = useAuth();

  const effectiveRole = profile?.role || (demoMode === 'citizen' ? 'citizen' : 'admin');
  const isAdmin = effectiveRole === 'admin' || effectiveRole === 'officer';
  const isFullAdmin = effectiveRole === 'admin';

  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [sortBy, setSortBy] = useState('newest');

  const [grievances, setGrievances] = useState(GRIEVANCES);
  const [clusters, setClusters] = useState(REPEAT_CLUSTERS);
  const [departmentsList, setDepartmentsList] = useState(DEFAULT_DEPARTMENTS);
  const [usersList, setUsersList] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [analyticsSummary, setAnalyticsSummary] = useState(null);

  const [dataSource, setDataSource] = useState('loading');
  const [isLoading, setIsLoading] = useState(true);
  const [connectionNotice, setConnectionNotice] = useState('');
  const [actionFeedback, setActionFeedback] = useState(null);
  const [updatingClusterId, setUpdatingClusterId] = useState(null);

  const [selectedGrievance, setSelectedGrievance] = useState(null);
  const [selectedClusterId, setSelectedClusterId] = useState(null);

  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const syncDashboardFromApi = useCallback(async () => {
    try {
      const health = await fetchHealth();
      if (health?.firebase?.status !== 'connected') {
        return {
          mode: 'demo',
          grievances: GRIEVANCES,
          clusters: REPEAT_CLUSTERS,
          departments: DEFAULT_DEPARTMENTS,
          notifications: [],
          analytics: null,
          notice:
            health?.firebase?.message ||
            'Firebase Admin SDK credentials are not configured yet. Showing sample preview data.',
        };
      }

      const token = await getIdToken();
      if (!token) {
        return {
          mode: 'demo',
          grievances: GRIEVANCES,
          clusters: REPEAT_CLUSTERS,
          departments: DEFAULT_DEPARTMENTS,
          notifications: [],
          analytics: null,
          notice:
            'Viewing public preview mode. Sign in on the landing page to access live Firestore records.',
        };
      }

      const [grievancesRes, deptsRes, notifsRes] = await Promise.all([
        fetchGrievances(token, { limit: 50 }),
        fetchDepartments(token),
        fetchNotifications(token),
      ]);

      let clustersData = [];
      let analyticsData = null;
      let usersData = [];

      if (isAdmin) {
        const [clustersRes, analyticsRes] = await Promise.all([
          fetchClusters(token, { limit: 50 }),
          fetchAnalyticsSummary(token),
        ]);
        clustersData = clustersRes.data ?? [];
        analyticsData = analyticsRes.data ?? null;
      }

      if (isFullAdmin) {
        const usersRes = await fetchUsers(token).catch(() => ({ data: [] }));
        usersData = usersRes.data ?? [];
      }

      return {
        mode: 'api',
        grievances: grievancesRes.data ?? [],
        clusters: clustersData,
        departments:
          (deptsRes.data ?? []).length > 0 ? deptsRes.data : DEFAULT_DEPARTMENTS,
        users: usersData,
        notifications: notifsRes.data ?? [],
        analytics: analyticsData,
        notice: '',
      };
    } catch (err) {
      return {
        mode: 'demo',
        grievances: GRIEVANCES,
        clusters: REPEAT_CLUSTERS,
        departments: DEFAULT_DEPARTMENTS,
        users: [],
        notifications: [],
        analytics: null,
        notice:
          err?.message ||
          'Backend API is unreachable. Showing sample preview data.',
      };
    }
  }, [getIdToken, isAdmin, isFullAdmin]);

  const applyDashboardPayload = useCallback((result) => {
    setGrievances(result.grievances);
    setClusters(result.clusters);
    setDepartmentsList(result.departments);
    setUsersList(result.users ?? []);
    setNotifications(result.notifications);
    setAnalyticsSummary(result.analytics);
    setDataSource(result.mode);
    setConnectionNotice(result.notice);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    syncDashboardFromApi().then((result) => {
      if (!cancelled) {
        applyDashboardPayload(result);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [syncDashboardFromApi, applyDashboardPayload]);

  const loadDashboardData = async () => {
    setIsLoading(true);
    setDataSource('loading');
    setConnectionNotice('');
    const result = await syncDashboardFromApi();
    applyDashboardPayload(result);
  };

  const departmentNames = useMemo(() => {
    const names = new Set([
      ...departmentsList.map((d) => d.name),
      ...grievances.map((item) => item.department),
    ]);
    return [...names].filter(Boolean);
  }, [departmentsList, grievances]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredClusters = useMemo(() => {
    if (!normalizedQuery) return clusters;
    return clusters.filter(
      (cluster) =>
        cluster.id.toLowerCase().includes(normalizedQuery) ||
        cluster.title.toLowerCase().includes(normalizedQuery) ||
        (cluster.category ?? '').toLowerCase().includes(normalizedQuery) ||
        (cluster.rootCause ?? '').toLowerCase().includes(normalizedQuery) ||
        (cluster.preventiveAction ?? '').toLowerCase().includes(normalizedQuery)
    );
  }, [clusters, normalizedQuery]);

  const filteredGrievances = useMemo(() => {
    const filtered = grievances.filter((item) => {
      const matchesDept =
        selectedDepartment === 'All' || item.department === selectedDepartment;
      const matchesStatus =
        selectedStatus === 'All' || item.status === selectedStatus;
      const reporterName = formatReporterName(item.reporter).toLowerCase();
      const matchesQuery =
        !normalizedQuery ||
        item.id.toLowerCase().includes(normalizedQuery) ||
        (item.complaintCode ?? '').toLowerCase().includes(normalizedQuery) ||
        (item.summary ?? '').toLowerCase().includes(normalizedQuery) ||
        (item.department ?? '').toLowerCase().includes(normalizedQuery) ||
        reporterName.includes(normalizedQuery) ||
        (item.clusterId ?? '').toLowerCase().includes(normalizedQuery);
      return matchesDept && matchesStatus && matchesQuery;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'severity') {
        return (
          (SEVERITY_RANK[b.severity] ?? 0) - (SEVERITY_RANK[a.severity] ?? 0)
        );
      }
      const timeA = new Date(a.submittedAt || a.createdAt || 0).getTime() || 0;
      const timeB = new Date(b.submittedAt || b.createdAt || 0).getTime() || 0;
      return sortBy === 'oldest' ? timeA - timeB : timeB - timeA;
    });
  }, [grievances, selectedDepartment, selectedStatus, normalizedQuery, sortBy]);

  const activeCluster = useMemo(() => {
    const targetClusterId = selectedGrievance?.clusterId ?? selectedClusterId;
    if (!targetClusterId) return null;
    return clusters.find((cluster) => cluster.id === targetClusterId) ?? null;
  }, [clusters, selectedGrievance, selectedClusterId]);

  const handleToggleAction = async (clusterId) => {
    const targetCluster = clusters.find((item) => item.id === clusterId);
    if (!targetCluster) return;

    const nextStatus =
      targetCluster.actionStatus === 'Completed'
        ? targetCluster.previousActionStatus ?? 'Recommended'
        : 'Completed';

    if (dataSource === 'api') {
      const token = await getIdToken();
      const actionId =
        targetCluster.preventiveActions?.[0]?.id ?? targetCluster.id;
      setUpdatingClusterId(clusterId);
      setActionFeedback(null);
      try {
        const res = await updatePreventiveActionStatus(
          token,
          actionId,
          nextStatus
        );
        const updatedAction = res.data?.action;
        setClusters((prev) =>
          prev.map((cluster) => {
            if (cluster.id !== clusterId) return cluster;
            return {
              ...cluster,
              actionStatus: updatedAction?.status ?? nextStatus,
              previousActionStatus:
                updatedAction?.previousStatus ?? cluster.actionStatus,
              preventiveActions: cluster.preventiveActions?.map((a) =>
                a.id === actionId ? { ...a, ...updatedAction } : a
              ),
            };
          })
        );
        setActionFeedback({
          type: 'success',
          message: `Preventive action ${actionId} updated to "${nextStatus}" and logged to Firestore.`,
        });
      } catch (err) {
        setActionFeedback({
          type: 'error',
          message:
            err?.message || 'Failed to update preventive action status.',
        });
      } finally {
        setUpdatingClusterId(null);
      }
      return;
    }

    setClusters((prev) =>
      prev.map((cluster) => {
        if (cluster.id !== clusterId) return cluster;
        if (cluster.actionStatus === 'Completed') {
          return {
            ...cluster,
            actionStatus: cluster.previousActionStatus ?? 'Recommended',
            previousActionStatus: undefined,
          };
        }
        return {
          ...cluster,
          previousActionStatus: cluster.actionStatus,
          actionStatus: 'Completed',
        };
      })
    );
  };

  const handleSubmitGrievance = async (payload) => {
    setIsSubmitting(true);
    setSubmitError('');
    setActionFeedback(null);

    try {
      const token = await getIdToken();
      const response = await createGrievance(token, payload);
      const created = response.data;
      setGrievances((prev) =>
        dataSource === 'api' ? [created, ...prev] : [created]
      );
      if (dataSource !== 'api') {
        setDataSource('api');
        setConnectionNotice('');
      }
      setIsSubmitModalOpen(false);
      setActionFeedback({
        type: 'success',
        message: `Grievance "${created.complaintCode ?? created.id}" saved to Cloud Firestore.`,
      });
      return true;
    } catch (err) {
      setSubmitError(
        err?.details?.length
          ? `${err.message} ${err.details.join(' ')}`
          : err?.message || 'Unable to submit grievance.'
      );
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAdminGrievanceUpdate = async (grievanceId, updates) => {
    const token = await getIdToken();
    const res = await updateGrievanceAdmin(token, grievanceId, updates);
    const updated = res.data;
    setGrievances((prev) =>
      prev.map((item) => (item.id === grievanceId ? updated : item))
    );
    setSelectedGrievance(updated);
  };

  const handleAnalyzeAi = async (grievanceId) => {
    const token = await getIdToken();
    const res = await analyzeGrievanceWithAi(token, grievanceId);
    const aiAnalysis = res.data;
    setGrievances((prev) =>
      prev.map((item) =>
        item.id === grievanceId ? { ...item, aiAnalysis } : item
      )
    );
    setSelectedGrievance((prev) =>
      prev?.id === grievanceId ? { ...prev, aiAnalysis } : prev
    );
  };

  const handleApproveAi = async (grievanceId) => {
    const token = await getIdToken();
    const res = await approveAiRecommendation(token, grievanceId);
    const updated = res.data;
    setGrievances((prev) =>
      prev.map((item) => (item.id === grievanceId ? updated : item))
    );
    setSelectedGrievance(updated);
    const clustersRes = await fetchClusters(token, { limit: 50 });
    setClusters(clustersRes.data ?? []);
  };

  const handleCreateDepartment = async (payload) => {
    const token = await getIdToken();
    const res = await createDepartment(token, payload);
    setDepartmentsList((prev) => [...prev, res.data]);
  };

  const handleUpdateUserRole = async (uid, role, department) => {
    const token = await getIdToken();
    const res = await updateUserRole(token, uid, role, department);
    setUsersList((prev) =>
      prev.map((u) => (u.uid === uid ? { ...u, ...res.data } : u))
    );
  };

  const handleMarkNotificationRead = async (notifId) => {
    const token = await getIdToken();
    await markNotificationRead(token, notifId);
    setNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, read: true } : n))
    );
  };

  const handleSaveProfile = async (updates) => {
    const token = await getIdToken();
    await updateUserProfile(token, updates);
    await refreshProfile();
  };

  const handleAskInsights = async (question) => {
    const token = await getIdToken();
    const res = await askAiInsights(token, question);
    return res.data;
  };

  const handleSelectGrievance = (grievance) => {
    setSelectedClusterId(null);
    setSelectedGrievance(grievance);
  };

  const handleSelectCluster = (cluster) => {
    const matchingGrievance =
      grievances.find((item) => item.clusterId === cluster.id) ?? null;
    setSelectedGrievance(matchingGrievance);
    setSelectedClusterId(cluster.id);
  };

  const handleCloseModal = () => {
    setSelectedGrievance(null);
    setSelectedClusterId(null);
  };

  const handleSignOutOrExit = async () => {
    if (firebaseUser) {
      await logout();
    } else {
      exitDemoPreview();
    }
  };

  const userLabel =
    profile?.displayName ||
    (demoMode === 'citizen' ? 'Citizen Preview' : 'Admin Demo');

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-indigo-600 focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        dataSource={dataSource}
        role={effectiveRole}
        unreadNotifications={unreadNotifications}
        onLogout={handleSignOutOrExit}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenMenu={() => setSidebarOpen(true)}
          dataSource={dataSource}
          userLabel={userLabel}
        />

        <main
          id="main-content"
          className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {effectiveRole === 'citizen'
                  ? 'Citizen Grievance Portal'
                  : 'Grievance Intelligence Dashboard'}
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                {effectiveRole === 'citizen'
                  ? 'Submit complaints, upload supporting evidence, and track status updates in real time.'
                  : 'Monitor repeated complaints, explore root causes, and track preventive actions across departments.'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setSubmitError('');
                setIsSubmitModalOpen(true);
              }}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Submit Grievance
            </button>
          </div>

          {connectionNotice && (
            <div
              role="status"
              className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-900 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <p className="font-semibold">
                    Preview Mode Active (Sample Data)
                  </p>
                  <p className="mt-0.5 text-amber-800">{connectionNotice}</p>
                </div>
              </div>
              <button
                type="button"
                disabled={isLoading}
                onClick={loadDashboardData}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
                />
                Retry Connection
              </button>
            </div>
          )}

          {actionFeedback && (
            <div
              role="status"
              className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 text-xs ${
                actionFeedback.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
              }`}
            >
              <div className="flex items-center gap-2">
                {actionFeedback.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                )}
                <span className="font-medium">{actionFeedback.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setActionFeedback(null)}
                className="font-semibold underline hover:no-underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeTab !== 'analytics' &&
            activeTab !== 'departments' &&
            activeTab !== 'notifications' &&
            activeTab !== 'profile' && (
              <KpiGrid
                grievances={grievances}
                clusters={clusters}
                dataSource={dataSource}
              />
            )}

          {isLoading ? (
            <div
              aria-busy="true"
              aria-label="Loading dashboard data"
              className="space-y-4"
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white p-5" />
                <div className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white p-5" />
              </div>
              <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white p-5" />
            </div>
          ) : (
            <>
              {isAdmin && (activeTab === 'overview' || activeTab === 'clusters') && (
                <RepeatClustersPanel
                  clusters={filteredClusters}
                  onSelectCluster={handleSelectCluster}
                />
              )}

              {isAdmin && (activeTab === 'overview' || activeTab === 'actions') && (
                <PreventiveActionsPanel
                  clusters={filteredClusters}
                  onMarkAction={handleToggleAction}
                  updatingClusterId={updatingClusterId}
                />
              )}

              {(activeTab === 'overview' || activeTab === 'grievances') && (
                <GrievanceList
                  grievances={filteredGrievances}
                  departments={departmentNames}
                  selectedDepartment={selectedDepartment}
                  onDepartmentChange={setSelectedDepartment}
                  selectedStatus={selectedStatus}
                  onStatusChange={setSelectedStatus}
                  sortBy={sortBy}
                  onSortChange={setSortBy}
                  onSelectGrievance={handleSelectGrievance}
                  title={
                    effectiveRole === 'citizen'
                      ? 'My Submitted Grievances'
                      : 'Recent Grievances'
                  }
                />
              )}

              {activeTab === 'map' && (
                <LocationMapPanel
                  grievances={filteredGrievances}
                  onSelectGrievance={handleSelectGrievance}
                />
              )}

              {isAdmin && activeTab === 'analytics' && (
                <AnalyticsPanel
                  analytics={analyticsSummary}
                  grievances={grievances}
                  clusters={clusters}
                  dataSource={dataSource}
                  onAskInsights={handleAskInsights}
                />
              )}

              {isAdmin && activeTab === 'departments' && (
                <DepartmentsPanel
                  departments={departmentsList}
                  users={usersList}
                  isLiveApi={dataSource === 'api'}
                  isFullAdmin={isFullAdmin}
                  onCreateDepartment={handleCreateDepartment}
                  onUpdateUserRole={handleUpdateUserRole}
                />
              )}

              {activeTab === 'notifications' && (
                <NotificationsPanel
                  notifications={notifications}
                  onMarkRead={handleMarkNotificationRead}
                  isLiveApi={dataSource === 'api'}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileSettingsPanel
                  profile={
                    profile || {
                      displayName: userLabel,
                      role: effectiveRole,
                      notificationsEnabled: true,
                    }
                  }
                  isLiveAuth={Boolean(firebaseUser)}
                  onSaveProfile={handleSaveProfile}
                />
              )}
            </>
          )}
        </main>
      </div>

      <GrievanceDetailModal
        grievance={selectedGrievance}
        cluster={activeCluster}
        onClose={handleCloseModal}
        isAdmin={isAdmin}
        isLiveApi={dataSource === 'api'}
        departments={departmentNames}
        onAdminUpdate={handleAdminGrievanceUpdate}
        onAnalyzeAi={handleAnalyzeAi}
        onApproveAi={handleApproveAi}
      />

      <SubmitGrievanceModal
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        onSubmit={handleSubmitGrievance}
        isSubmitting={isSubmitting}
        submitError={submitError}
        departments={departmentNames}
        defaultReporterName={profile?.displayName || ''}
      />
    </div>
  );
}
