import ChangePasswordCard from '../../components/ChangePasswordCard';
import { useAuth } from '../../context/AuthContext';
import SuperadminShell from './SuperadminShell';

export default function SuperadminSettingsPage() {
  const { user } = useAuth();

  return (
    <SuperadminShell
      title="Platform Settings"
      breadcrumbs={[{ label: 'Overview', to: '/superadmin' }, { label: 'Settings' }]}
    >
      <div className="max-w-3xl space-y-6">
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
            Superadmin Account
          </h2>
          <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-slate-500">Username</dt>
              <dd className="mt-1 font-mono text-slate-900">
                {user?.employee_id || '-'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Email</dt>
              <dd className="mt-1 text-slate-900">{user?.email}</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-slate-500">
            Environment-based bootstrap credentials are never overwrite-reset on restart. Controlled rotation is available via the administrative CLI.
          </p>
        </div>

        <ChangePasswordCard />
      </div>
    </SuperadminShell>
  );
}
