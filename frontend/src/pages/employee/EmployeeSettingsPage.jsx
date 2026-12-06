import StatusBadge from '../../components/StatusBadge';
import ChangePasswordCard from '../../components/ChangePasswordCard';
import { useAuth } from '../../context/AuthContext';
import EmployeeShell from './EmployeeShell';

export default function EmployeeSettingsPage({ focusPassword = false }) {
  const { user } = useAuth();

  return (
    <EmployeeShell
      title={focusPassword ? 'Change Password' : 'Account Settings'}
      breadcrumbs={[
        { label: 'Overview', to: '/employee' },
        { label: focusPassword ? 'Change Password' : 'Account Settings' },
      ]}
    >
      <div className="max-w-2xl space-y-6">
        {!focusPassword && (
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Account Overview
              </h2>
              <StatusBadge status={user?.status} />
            </div>
            <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-slate-500">Email</dt>
                <dd className="mt-1 text-slate-900">{user?.email}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Employee ID</dt>
                <dd className="mt-1 font-mono text-slate-900">
                  {user?.employee_id || '-'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Role</dt>
                <dd className="mt-1 text-slate-900">Employee</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Organization</dt>
                <dd className="mt-1 text-slate-900">
                  {user?.organization?.name} ({user?.organization?.organization_code})
                </dd>
              </div>
            </dl>
          </div>
        )}

        <ChangePasswordCard />
      </div>
    </EmployeeShell>
  );
}
