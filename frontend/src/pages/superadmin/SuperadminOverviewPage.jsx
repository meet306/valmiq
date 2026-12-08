import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CheckCircle2, Clock, PlusCircle, ShieldAlert, Users } from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import { extractApiError } from '../../services/api';
import {
  fetchSuperadminDashboard,
  fetchSuperadminPlatformAnalytics,
} from '../../services/platform';
import SuperadminShell from './SuperadminShell';

export default function SuperadminOverviewPage() {
  const [stats, setStats] = useState(null);
  const [platformIntel, setPlatformIntel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([fetchSuperadminDashboard(), fetchSuperadminPlatformAnalytics()])
      .then(([dashData, intelData]) => {
        if (!active) return;
        setStats(dashData);
        setPlatformIntel(intelData);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const cards = stats
    ? [
        {
          label: 'Total Organizations',
          value: stats.total_organizations,
          sub: `${stats.active_organizations} active`,
          icon: Building2,
        },
        {
          label: 'Inactive / Suspended Orgs',
          value: stats.inactive_organizations + stats.suspended_organizations,
          sub: `${stats.suspended_organizations} suspended`,
          icon: Clock,
        },
        {
          label: 'Total Org Users',
          value: stats.total_users,
          sub: `${stats.active_users} active`,
          icon: Users,
        },
        {
          label: 'Pending Invitations',
          value: stats.pending_users,
          sub: 'Awaiting activation',
          icon: CheckCircle2,
        },
      ]
    : [];

  return (
    <SuperadminShell title="Platform Overview">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-slate-600">
            Monitor tenant organizations, onboarding status, and platform activity.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/superadmin/settings#platform-reset"
              className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <ShieldAlert className="h-4 w-4" />
              Clean All Platform Data
            </Link>
            <Link
              to="/superadmin/organizations/new"
              className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <PlusCircle className="h-4 w-4" />
              Create Organization
            </Link>
          </div>
        </div>

        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        {loading ? (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading platform overview...
          </div>
        ) : (
          stats && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {cards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <div
                      key={card.label}
                      className="rounded-lg border border-slate-200 bg-white p-5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          {card.label}
                        </span>
                        <Icon className="h-4 w-4 text-slate-400" />
                      </div>
                      <div className="mt-2 text-2xl font-semibold text-slate-900">
                        {card.value}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">{card.sub}</div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-lg border border-slate-200 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Platform AI Learning Intelligence
                    </h2>
                    <p className="text-xs text-slate-500">
                      Aggregated organization maturity without exposing individual employee records.
                    </p>
                  </div>
                  {platformIntel && (
                    <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                      <span>
                        Platform Avg Velmiq Score:{' '}
                        <strong className="text-slate-900">
                          {platformIntel.platform_average_velmiq_score !== null
                            ? `${platformIntel.platform_average_velmiq_score}%`
                            : 'Unmeasured'}
                        </strong>
                      </span>
                      <span>
                        Active Learners:{' '}
                        <strong className="text-slate-900">
                          {platformIntel.active_learners}
                        </strong>
                      </span>
                      <span>
                        Submitted Assessments:{' '}
                        <strong className="text-slate-900">
                          {platformIntel.total_submitted_assessments}
                        </strong>
                      </span>
                    </div>
                  )}
                </div>
                {platformIntel && (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 text-sm">
                      <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Organization</th>
                          <th className="px-4 py-3">Employees</th>
                          <th className="px-4 py-3">Assessed</th>
                          <th className="px-4 py-3">Active Learners</th>
                          <th className="px-4 py-3">Avg Velmiq Score</th>
                          <th className="px-4 py-3">Maturity</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {platformIntel.organization_intelligence.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                              No organizations created yet.
                            </td>
                          </tr>
                        ) : (
                          platformIntel.organization_intelligence.map((item) => (
                            <tr key={item.organization_id}>
                              <td className="px-4 py-3 font-medium text-slate-900">
                                <Link
                                  to={`/superadmin/organizations/${item.organization_id}`}
                                  className="hover:text-blue-600"
                                >
                                  {item.organization_name} ({item.organization_code})
                                </Link>
                              </td>
                              <td className="px-4 py-3 text-slate-600">
                                {item.total_employees}
                              </td>
                              <td className="px-4 py-3 text-slate-600">
                                {item.assessed_employees}
                              </td>
                              <td className="px-4 py-3 text-slate-600">
                                {item.active_learners}
                              </td>
                              <td className="px-4 py-3 font-semibold text-slate-900">
                                {item.average_velmiq_score !== null
                                  ? `${item.average_velmiq_score}%`
                                  : 'Unassessed'}
                              </td>
                              <td className="px-4 py-3 text-slate-700">
                                {item.ai_maturity_level}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-slate-200 bg-white">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                  <h2 className="text-base font-semibold text-slate-900">
                    Recent Platform Activity
                  </h2>
                  <Link
                    to="/superadmin/audit-logs"
                    className="text-xs font-medium text-blue-600 hover:text-blue-700"
                  >
                    View all audit logs
                  </Link>
                </div>
                <div className="divide-y divide-slate-200">
                  {stats.recent_activity.length === 0 ? (
                    <div className="px-5 py-8 text-center text-sm text-slate-500">
                      No platform activity recorded yet.
                    </div>
                  ) : (
                    stats.recent_activity.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-sm"
                      >
                        <div>
                          <span className="mr-2 rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700">
                            {item.action}
                          </span>
                          <span className="text-slate-700">{item.description}</span>
                        </div>
                        <span className="text-xs text-slate-400">
                          {new Date(item.timestamp).toLocaleString()}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )
        )}
      </div>
    </SuperadminShell>
  );
}
