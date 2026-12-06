import { useCallback, useEffect, useState } from 'react';
import { Download, ShieldCheck, TrendingUp } from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../services/api';
import {
  downloadAnalyticsCsv,
  fetchDepartments,
  fetchExecutiveAnalytics,
} from '../../services/platform';
import OrganizationShell from './OrganizationShell';

export default function ExecutiveIntelligencePage() {
  const { user, hasPermission } = useAuth();
  const basePath = user?.role === 'ORGANIZATION_ADMIN' ? '/org' : '/subadmin';
  const canExport =
    user?.role === 'ORGANIZATION_ADMIN' || hasPermission('reports.export');

  const [departments, setDepartments] = useState([]);
  const [departmentId, setDepartmentId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDepartments()
      .then((list) => setDepartments(list || []))
      .catch(() => {});
  }, []);

  const loadExecutive = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (departmentId) params.department_id = departmentId;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      const res = await fetchExecutiveAnalytics(params);
      setData(res);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [departmentId, startDate, endDate]);

  useEffect(() => {
    loadExecutive();
  }, [loadExecutive]);

  const handleExportAggregate = async () => {
    try {
      const params = { scope: 'aggregate' };
      if (departmentId) params.department_id = departmentId;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      const blob = await downloadAnalyticsCsv(params);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `velmiq-${(user?.organization?.organization_code || 'org').toLowerCase()}-executive.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  return (
    <OrganizationShell
      title="Executive Organization Intelligence"
      breadcrumbs={[
        { label: 'Overview', to: basePath },
        { label: 'Executive Intelligence' },
      ]}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <ShieldCheck className="h-4 w-4 text-blue-600" />
            <span>
              Strategic aggregate view only — individual employee responses and PII are restricted.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
            />
            {canExport && (
              <button
                type="button"
                onClick={handleExportAggregate}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-4 w-4" />
                Export Aggregate CSV
              </button>
            )}
          </div>
        </div>

        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        {loading ? (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading executive intelligence...
          </div>
        ) : (
          data && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-lg border border-slate-200 bg-white p-5">
                  <div className="text-xs font-medium uppercase text-slate-500">
                    Organizational AI Maturity
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-slate-900">
                    {data.ai_maturity_level}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    Avg Velmiq Score:{' '}
                    {data.average_velmiq_score !== null
                      ? `${data.average_velmiq_score}%`
                      : 'Unmeasured'}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-5">
                  <div className="text-xs font-medium uppercase text-slate-500">
                    AI Learning Adoption
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-slate-900">
                    {data.total_employees > 0
                      ? `${Math.round(
                          (data.active_learners / data.total_employees) * 100
                        )}%`
                      : '0%'}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {data.active_learners} of {data.total_employees} employees active
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-5">
                  <div className="text-xs font-medium uppercase text-slate-500">
                    Training Effectiveness
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-slate-900">
                    {data.training_effectiveness.average_score_delta !== null
                      ? `${
                          data.training_effectiveness.average_score_delta >= 0
                            ? '+'
                            : ''
                        }${data.training_effectiveness.average_score_delta}%`
                      : 'Insufficient Data'}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {data.training_effectiveness.note}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-5">
                  <div className="text-xs font-medium uppercase text-slate-500">
                    Workforce Training Needs
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-slate-900">
                    {data.employees_requiring_training_count}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    Employees below 70% target • {data.skill_gaps.length} skill gap(s)
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-white p-6">
                  <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
                    Competency Distribution
                  </h2>
                  <div className="mt-4 space-y-3">
                    {data.competency_distribution.map((c) => (
                      <div key={c.key}>
                        <div className="flex justify-between text-sm">
                          <span className="font-medium text-slate-800">{c.label}</span>
                          <span className="text-xs text-slate-600">
                            {c.average_score !== null ? `${c.average_score}%` : 'Unassessed'}
                          </span>
                        </div>
                        <div className="mt-1 h-2 rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${
                              c.is_skill_gap ? 'bg-amber-500' : 'bg-blue-600'
                            }`}
                            style={{ width: `${c.average_score ?? 0}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-6">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                    <TrendingUp className="h-4 w-4 text-slate-500" />
                    <h2 className="text-base font-semibold text-slate-900">
                      Performance Improvement Over Time
                    </h2>
                  </div>
                  {data.performance_trend.length === 0 ? (
                    <p className="mt-4 text-sm text-slate-500">
                      No historical assessment snapshots in selected period.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {data.performance_trend.map((pt) => (
                        <div key={pt.date} className="text-xs">
                          <div className="flex justify-between text-slate-600">
                            <span>
                              {pt.date} ({pt.sample_count} sample{pt.sample_count === 1 ? '' : 's'})
                            </span>
                            <span className="font-semibold text-slate-900">
                              {pt.average_velmiq_score}%
                            </span>
                          </div>
                          <div className="mt-1 h-2 rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-blue-600"
                              style={{ width: `${pt.average_velmiq_score}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                <div className="border-b border-slate-200 px-5 py-3.5">
                  <h2 className="text-base font-semibold text-slate-900">
                    Department Comparison
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Department</th>
                        <th className="px-4 py-3">Total Employees</th>
                        <th className="px-4 py-3">Assessed</th>
                        <th className="px-4 py-3">Avg Velmiq Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {data.department_comparisons.map((d) => (
                        <tr key={d.department_id}>
                          <td className="px-4 py-3 font-medium text-slate-900">
                            {d.department_name}
                          </td>
                          <td className="px-4 py-3 text-slate-600">{d.total_employees}</td>
                          <td className="px-4 py-3 text-slate-600">{d.assessed_employees}</td>
                          <td className="px-4 py-3 font-semibold text-slate-900">
                            {d.average_velmiq_score !== null
                              ? `${d.average_velmiq_score}%`
                              : 'Insufficient Data'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )
        )}
      </div>
    </OrganizationShell>
  );
}
