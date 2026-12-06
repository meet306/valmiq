import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Lock, TrendingUp, Users } from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import Pagination from '../../components/Pagination';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../services/api';
import {
  downloadAnalyticsCsv,
  fetchDepartments,
  fetchOrganizationActivities,
  fetchOrganizationAnalytics,
} from '../../services/platform';
import OrganizationShell from './OrganizationShell';

export default function OrgAnalyticsPage() {
  const { user, hasPermission } = useAuth();
  const basePath = user?.role === 'ORGANIZATION_ADMIN' ? '/org' : '/subadmin';
  const canExport =
    user?.role === 'ORGANIZATION_ADMIN' || hasPermission('reports.export');
  const canViewIndividuals =
    user?.role === 'ORGANIZATION_ADMIN' || hasPermission('employee.view');

  const [departments, setDepartments] = useState([]);
  const [departmentId, setDepartmentId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  // Activity timeline state
  const [activities, setActivities] = useState([]);
  const [activityTotal, setActivityTotal] = useState(0);
  const [activityPage, setActivityPage] = useState(1);
  const [activityType, setActivityType] = useState('');
  const [activityLoading, setActivityLoading] = useState(false);

  useEffect(() => {
    fetchDepartments()
      .then((list) => setDepartments(list || []))
      .catch(() => {});
  }, []);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (departmentId) params.department_id = departmentId;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      const data = await fetchOrganizationAnalytics(params);
      setAnalytics(data);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [departmentId, startDate, endDate]);

  const loadActivities = useCallback(async () => {
    if (!canViewIndividuals) return;
    setActivityLoading(true);
    try {
      const params = { page: activityPage, page_size: 12 };
      if (departmentId) params.department_id = departmentId;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (activityType) params.activity_type = activityType;
      const res = await fetchOrganizationActivities(params);
      setActivities(res.items || []);
      setActivityTotal(res.total || 0);
    } catch {
      // Handled gracefully
    } finally {
      setActivityLoading(false);
    }
  }, [canViewIndividuals, activityPage, departmentId, startDate, endDate, activityType]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  const handleExport = async () => {
    setExporting(true);
    setError('');
    try {
      const params = {};
      if (departmentId) params.department_id = departmentId;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      const blob = await downloadAnalyticsCsv(params);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `velmiq-${(user?.organization?.organization_code || 'org').toLowerCase()}-analytics.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setExporting(false);
    }
  };

  return (
    <OrganizationShell
      title="Analytics & Performance Reports"
      breadcrumbs={[{ label: 'Overview', to: basePath }, { label: 'Analytics' }]}
    >
      <div className="space-y-6">
        {/* Filters & Export */}
        <div className="flex flex-wrap items-end justify-between gap-4 rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Department
              </label>
              <select
                value={departmentId}
                onChange={(e) => {
                  setDepartmentId(e.target.value);
                  setActivityPage(1);
                }}
                className="mt-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="">All departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setActivityPage(1);
                }}
                className="mt-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setActivityPage(1);
                }}
                className="mt-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          {canExport && (
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
              className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {exporting ? 'Exporting...' : 'Export CSV Report'}
            </button>
          )}
        </div>

        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        {analytics?.privacy_restricted && (
          <div className="flex items-center gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
            <Lock className="h-4 w-4 shrink-0" />
            <span>
              Individual employee records and activity timelines are hidden because your role does not include <code>employee.view</code> permission.
            </span>
          </div>
        )}

        {loading ? (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading organization analytics...
          </div>
        ) : (
          analytics && (
            <>
              {/* KPI Summary */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-lg border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between text-xs font-medium uppercase text-slate-500">
                    <span>Avg Velmiq Score</span>
                    <TrendingUp className="h-4 w-4 text-slate-400" />
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-slate-900">
                    {analytics.average_velmiq_score !== null
                      ? `${analytics.average_velmiq_score}%`
                      : 'Insufficient Data'}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {analytics.assessed_employees + analytics.insufficient_data_employees} assessed •{' '}
                    {analytics.unassessed_employees} unassessed
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between text-xs font-medium uppercase text-slate-500">
                    <span>Employees &amp; Active Learners</span>
                    <Users className="h-4 w-4 text-slate-400" />
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-slate-900">
                    {analytics.active_learners} / {analytics.total_employees}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    Active learners / Total active employees
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-5">
                  <div className="text-xs font-medium uppercase text-slate-500">
                    Module &amp; Assessment Completion
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-slate-900">
                    {analytics.module_completion_rate !== null
                      ? `${analytics.module_completion_rate}%`
                      : 'N/A'}{' '}
                    /{' '}
                    {analytics.assessment_completion_rate !== null
                      ? `${analytics.assessment_completion_rate}%`
                      : 'N/A'}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {analytics.total_module_completions} completed modules •{' '}
                    {analytics.employees_requiring_training_count} need training
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-5">
                  <div className="text-xs font-medium uppercase text-slate-500">
                    Game Accuracy &amp; Training Impact
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-slate-900">
                    {analytics.game_accuracy_average !== null
                      ? `${analytics.game_accuracy_average}%`
                      : 'No games'}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {analytics.training_effectiveness.average_score_delta !== null
                      ? `Training delta: ${
                          analytics.training_effectiveness.average_score_delta >= 0
                            ? '+'
                            : ''
                        }${analytics.training_effectiveness.average_score_delta}%`
                      : analytics.training_effectiveness.note}
                  </div>
                </div>
              </div>

              {/* 8 Competency Distribution + Skill Gaps */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-2">
                  <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
                    Eight-Skill Competency Distribution
                  </h2>
                  <div className="mt-4 space-y-3">
                    {analytics.competency_distribution.map((c) => (
                      <div key={c.key}>
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium text-slate-800">{c.label}</span>
                          <span className="text-xs text-slate-600">
                            {c.average_score !== null
                              ? `${c.average_score}% (${c.assessed_employees} assessed)`
                              : 'Unassessed'}
                          </span>
                        </div>
                        <div className="mt-1 h-2 w-full rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${
                              c.average_score === null
                                ? 'bg-slate-200'
                                : c.is_skill_gap
                                ? 'bg-amber-500'
                                : 'bg-blue-600'
                            }`}
                            style={{ width: `${c.average_score ?? 0}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-6">
                  <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
                    Identified Skill Gaps (&lt; 70%)
                  </h2>
                  {analytics.skill_gaps.length === 0 ? (
                    <p className="mt-4 text-sm text-slate-500">
                      {analytics.average_velmiq_score === null
                        ? 'No assessed employees yet.'
                        : 'All assessed competencies meet the 70% threshold.'}
                    </p>
                  ) : (
                    <ul className="mt-4 space-y-2.5 text-sm">
                      {analytics.skill_gaps.map((g) => (
                        <li
                          key={g.key}
                          className="flex items-center justify-between rounded-md border border-amber-200 bg-amber-50/60 px-3 py-2"
                        >
                          <span className="font-medium text-slate-800">{g.label}</span>
                          <span className="font-semibold text-amber-800">
                            {g.average_score}%
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Department Comparison */}
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                <div className="border-b border-slate-200 px-5 py-3.5">
                  <h2 className="text-base font-semibold text-slate-900">
                    Department-Wise AI Competency Comparison
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Department</th>
                        <th className="px-4 py-3">Employees</th>
                        <th className="px-4 py-3">Assessed</th>
                        <th className="px-4 py-3">Unassessed</th>
                        <th className="px-4 py-3">Avg Velmiq Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {analytics.department_comparisons.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                            No departments configured.
                          </td>
                        </tr>
                      ) : (
                        analytics.department_comparisons.map((d) => (
                          <tr key={d.department_id}>
                            <td className="px-4 py-3 font-medium text-slate-900">
                              {d.department_name}
                            </td>
                            <td className="px-4 py-3 text-slate-600">{d.total_employees}</td>
                            <td className="px-4 py-3 text-slate-600">{d.assessed_employees}</td>
                            <td className="px-4 py-3 text-slate-600">{d.unassessed_employees}</td>
                            <td className="px-4 py-3 font-semibold text-slate-900">
                              {d.average_velmiq_score !== null
                                ? `${d.average_velmiq_score}%`
                                : 'Insufficient Data'}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Individual Performance + Leaderboard + Training Needed (when permitted) */}
              {!analytics.privacy_restricted && (
                <>
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                      <div className="border-b border-slate-200 px-5 py-3.5">
                        <h2 className="text-base font-semibold text-slate-900">
                          Employee Leaderboard (Assessed Competence)
                        </h2>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-sm">
                          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                            <tr>
                              <th className="px-4 py-2.5">Rank</th>
                              <th className="px-4 py-2.5">Employee</th>
                              <th className="px-4 py-2.5">Department</th>
                              <th className="px-4 py-2.5">Velmiq Score</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {analytics.leaderboard.length === 0 ? (
                              <tr>
                                <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                                  No assessed employees yet.
                                </td>
                              </tr>
                            ) : (
                              analytics.leaderboard.map((emp, idx) => (
                                <tr key={emp.user_id}>
                                  <td className="px-4 py-2.5 font-mono text-xs text-slate-500">
                                    #{idx + 1}
                                  </td>
                                  <td className="px-4 py-2.5 font-medium text-blue-600">
                                    <Link to={`${basePath}/employees/${emp.user_id}/performance`}>
                                      {emp.full_name}
                                    </Link>
                                  </td>
                                  <td className="px-4 py-2.5 text-slate-600">
                                    {emp.department_name}
                                  </td>
                                  <td className="px-4 py-2.5 font-semibold text-slate-900">
                                    {emp.velmiq_score}%
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                      <div className="border-b border-slate-200 px-5 py-3.5">
                        <h2 className="text-base font-semibold text-slate-900">
                          Employees Requiring Additional Training
                        </h2>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-sm">
                          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                            <tr>
                              <th className="px-4 py-2.5">Employee</th>
                              <th className="px-4 py-2.5">Score</th>
                              <th className="px-4 py-2.5">Modules</th>
                              <th className="px-4 py-2.5 text-right">Details</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {analytics.employees_requiring_training.length === 0 ? (
                              <tr>
                                <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                                  No assessed employees currently fall below training thresholds.
                                </td>
                              </tr>
                            ) : (
                              analytics.employees_requiring_training.map((emp) => (
                                <tr key={emp.user_id}>
                                  <td className="px-4 py-2.5">
                                    <div className="font-medium text-slate-900">
                                      {emp.full_name}
                                    </div>
                                    <div className="text-xs text-slate-500">
                                      {emp.department_name}
                                    </div>
                                  </td>
                                  <td className="px-4 py-2.5 font-semibold text-amber-700">
                                    {emp.velmiq_score}%
                                  </td>
                                  <td className="px-4 py-2.5 text-slate-600">
                                    {emp.modules_completed}/{emp.modules_assigned}
                                  </td>
                                  <td className="px-4 py-2.5 text-right">
                                    <Link
                                      to={`${basePath}/employees/${emp.user_id}/performance`}
                                      className="text-xs font-medium text-blue-600 hover:text-blue-700"
                                    >
                                      Inspect
                                    </Link>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  {/* All Employees Performance Table */}
                  <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                    <div className="border-b border-slate-200 px-5 py-3.5">
                      <h2 className="text-base font-semibold text-slate-900">
                        Individual Employee Performance
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-slate-200 text-sm">
                        <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                          <tr>
                            <th className="px-4 py-3">Employee</th>
                            <th className="px-4 py-3">Department</th>
                            <th className="px-4 py-3">Assessment Status</th>
                            <th className="px-4 py-3">Velmiq Score</th>
                            <th className="px-4 py-3">Assessments</th>
                            <th className="px-4 py-3">Modules</th>
                            <th className="px-4 py-3 text-right">Performance</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {analytics.employee_summaries.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                                No active employees found.
                              </td>
                            </tr>
                          ) : (
                            analytics.employee_summaries.map((emp) => (
                              <tr key={emp.user_id} className="hover:bg-slate-50">
                                <td className="px-4 py-3">
                                  <div className="font-medium text-slate-900">
                                    {emp.full_name}
                                  </div>
                                  <div className="text-xs text-slate-500">
                                    {emp.email} • {emp.employee_id}
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-slate-600">
                                  {emp.department_name}
                                </td>
                                <td className="px-4 py-3">
                                  <StatusBadge
                                    status={
                                      emp.assessment_status === 'ASSESSED'
                                        ? 'ACTIVE'
                                        : emp.assessment_status === 'INSUFFICIENT_DATA'
                                        ? 'PENDING'
                                        : 'INACTIVE'
                                    }
                                    label={emp.assessment_status.replace('_', ' ')}
                                  />
                                </td>
                                <td className="px-4 py-3 font-semibold text-slate-900">
                                  {emp.velmiq_score !== null
                                    ? `${emp.velmiq_score}%`
                                    : 'Unassessed'}
                                </td>
                                <td className="px-4 py-3 text-slate-600">
                                  {emp.submitted_assessments}
                                </td>
                                <td className="px-4 py-3 text-slate-600">
                                  {emp.modules_completed}/{emp.modules_assigned}
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <Link
                                    to={`${basePath}/employees/${emp.user_id}/performance`}
                                    className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                  >
                                    View Profile
                                  </Link>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Organization Learning Activity Timeline */}
                  <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
                      <h2 className="text-base font-semibold text-slate-900">
                        Employee Learning Activity Timeline
                      </h2>
                      <select
                        value={activityType}
                        onChange={(e) => {
                          setActivityType(e.target.value);
                          setActivityPage(1);
                        }}
                        className="rounded-md border border-slate-300 bg-white px-3 py-1 text-xs focus:border-blue-600 focus:outline-none"
                      >
                        <option value="">All activity types</option>
                        <option value="ASSESSMENT_STARTED">Assessment Started</option>
                        <option value="ASSESSMENT_SUBMITTED">Assessment Submitted</option>
                        <option value="ASSESSMENT_RETAKEN">Assessment Retaken</option>
                        <option value="QUESTION_RESPONDED">Question Responded</option>
                        <option value="LESSON_STARTED">Lesson Started</option>
                        <option value="MODULE_COMPLETED">Module Completed</option>
                        <option value="GAME_COMPLETED">Game Completed</option>
                        <option value="SKILL_SCORE_CHANGED">Skill Score Changed</option>
                      </select>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-slate-200 text-sm">
                        <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                          <tr>
                            <th className="px-4 py-2.5">Timestamp</th>
                            <th className="px-4 py-2.5">Employee</th>
                            <th className="px-4 py-2.5">Activity Type</th>
                            <th className="px-4 py-2.5">Activity</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {activityLoading ? (
                            <tr>
                              <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                                Loading activity timeline...
                              </td>
                            </tr>
                          ) : activities.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                                No employee learning activities recorded yet.
                              </td>
                            </tr>
                          ) : (
                            activities.map((act) => (
                              <tr key={act.id}>
                                <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-500">
                                  {new Date(act.occurred_at).toLocaleString()}
                                </td>
                                <td className="px-4 py-2.5 font-medium text-slate-900">
                                  {act.employee_name || '-'}
                                </td>
                                <td className="px-4 py-2.5">
                                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700">
                                    {act.activity_type}
                                  </span>
                                </td>
                                <td className="px-4 py-2.5 text-slate-700">{act.title}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                    <Pagination
                      page={activityPage}
                      pageSize={12}
                      total={activityTotal}
                      onPageChange={setActivityPage}
                    />
                  </div>
                </>
              )}
            </>
          )
        )}
      </div>
    </OrganizationShell>
  );
}
