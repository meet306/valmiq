import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderTree, Shield, UserCheck, UserPlus, Users } from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../services/api';
import { fetchOrgDashboard } from '../../services/platform';
import OrganizationShell from './OrganizationShell';

export default function OrgOverviewPage() {
  const { user, hasPermission } = useAuth();
  const basePath = user?.role === 'ORGANIZATION_ADMIN' ? '/org' : '/subadmin';

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchOrgDashboard()
      .then((data) => {
        if (active) setStats(data);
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
          label: 'Total Employees',
          value: stats.total_employees,
          sub: `${stats.pending_employees} pending invitation`,
          icon: Users,
        },
        {
          label: 'Active Employees',
          value: stats.active_employees,
          sub: `${stats.deactivated_employees} deactivated`,
          icon: UserCheck,
        },
        {
          label: 'Sub Admins',
          value: stats.total_subadmins,
          sub: 'Delegated administrators',
          icon: Shield,
        },
        {
          label: 'Departments',
          value: stats.total_departments,
          sub: stats.organization_code,
          icon: FolderTree,
        },
      ]
    : [];

  return (
    <OrganizationShell title="Organization Overview">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-slate-600">
            Manage employees, delegated administrators, and departments for{' '}
            <span className="font-medium text-slate-900">
              {user?.organization?.name}
            </span>
            .
          </p>
          <div className="flex flex-wrap gap-2">
            {hasPermission('employee.create') && (
              <Link
                to={`${basePath}/employees/new`}
                className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                <UserPlus className="h-4 w-4" />
                Add Employee
              </Link>
            )}
            {hasPermission('subadmin.create') && (
              <Link
                to={`${basePath}/subadmins/new`}
                className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Shield className="h-4 w-4" />
                Add Sub Admin
              </Link>
            )}
          </div>
        </div>

        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        {loading ? (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading organization dashboard...
          </div>
        ) : (
          stats && (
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
          )
        )}

        {user?.role === 'SUB_ADMIN' && (
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-slate-900">
              Your Delegated Permissions
            </h2>
            {user.permissions?.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {user.permissions.map((perm) => (
                  <span
                    key={perm}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs text-slate-700"
                  >
                    {perm}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-500">
                No administrative permissions are currently assigned to your account.
              </p>
            )}
          </div>
        )}
      </div>
    </OrganizationShell>
  );
}
