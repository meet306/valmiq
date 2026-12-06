import ChangePasswordCard from '../../components/ChangePasswordCard';
import { useAuth } from '../../context/AuthContext';
import OrganizationShell from './OrganizationShell';

export default function OrgSettingsPage() {
  const { user } = useAuth();
  const basePath = user?.role === 'ORGANIZATION_ADMIN' ? '/org' : '/subadmin';

  return (
    <OrganizationShell
      title="Account Settings"
      breadcrumbs={[{ label: 'Overview', to: basePath }, { label: 'Settings' }]}
    >
      <div className="max-w-2xl space-y-6">
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
            Account Information
          </h2>
          <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-slate-500">Full Name</dt>
              <dd className="mt-1 text-slate-900">{user?.full_name}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Email</dt>
              <dd className="mt-1 text-slate-900">{user?.email}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Admin ID</dt>
              <dd className="mt-1 font-mono text-slate-900">
                {user?.employee_id || '-'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Organization</dt>
              <dd className="mt-1 text-slate-900">
                {user?.organization?.name} ({user?.organization?.organization_code})
              </dd>
            </div>
          </dl>
        </div>

        <ChangePasswordCard />
      </div>
    </OrganizationShell>
  );
}
