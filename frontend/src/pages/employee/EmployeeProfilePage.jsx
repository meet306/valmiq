import { useEffect, useState } from 'react';
import { Building2, IdCard, Mail, ShieldCheck, UserCheck } from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import ChangePasswordCard from '../../components/ChangePasswordCard';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../services/api';
import { fetchOwnProfile, updateOwnProfile } from '../../services/platform';
import EmployeeShell from './EmployeeShell';

function getInitials(name) {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export default function EmployeeProfilePage() {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [fullName, setFullName] = useState('');
  const [designation, setDesignation] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    fetchOwnProfile()
      .then((data) => {
        if (!active) return;
        setProfile(data);
        setFullName(data.full_name || '');
        setDesignation(data.designation || '');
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const updated = await updateOwnProfile({
        full_name: fullName,
        designation: designation.trim() || null,
      });
      setProfile(updated);
      await refreshUser();
      setSuccess('Profile updated successfully.');
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <EmployeeShell
      title="Profile & Account Settings"
      breadcrumbs={[
        { label: 'Overview', to: '/employee' },
        { label: 'Profile & Settings' },
      ]}
    >
      <div className="w-full space-y-6">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />
        <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

        {/* Full-Width Responsive Identity Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 border-l-4 border-l-blue-600 bg-white p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4 min-w-0">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-blue-200 bg-blue-50 text-lg font-bold text-blue-700">
                {getInitials(profile?.full_name || user?.full_name)}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-lg sm:text-xl font-bold text-slate-900">
                    {profile?.full_name || user?.full_name}
                  </h2>
                  <StatusBadge status={profile?.status || user?.status} />
                </div>
                <p className="mt-0.5 truncate text-xs sm:text-sm text-slate-600">
                  {profile?.designation || 'Employee'} •{' '}
                  {profile?.department_name || 'Unassigned Department'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-1.5 text-xs text-slate-600 sm:text-right">
              <div className="inline-flex items-center gap-1.5 sm:justify-end">
                <Building2 className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                <span className="truncate font-medium text-slate-800">
                  {user?.organization?.name} ({user?.organization?.organization_code})
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 sm:justify-end">
                <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{profile?.email || user?.email}</span>
              </div>
              <div className="inline-flex items-center gap-1.5 sm:justify-end">
                <IdCard className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span className="font-mono text-slate-700">
                  {profile?.employee_id || user?.employee_id || '-'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Responsive Two-Column Grid (Mobile 1-Col -> Laptop/Desktop 2-Col) */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left: Profile & Account Details */}
          <div className="xl:col-span-7">
            {loading ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
                Loading profile &amp; account settings...
              </div>
            ) : (
              profile && (
                <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                        <UserCheck className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-slate-900">
                          Personal &amp; Account Information
                        </h3>
                        <p className="text-xs text-slate-500">
                          Update your display name or role title and review organization details.
                        </p>
                      </div>
                    </div>
                  </div>

                  <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-sm font-medium text-slate-700">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className="mt-1 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700">
                          Designation / Title
                        </label>
                        <input
                          type="text"
                          value={designation}
                          onChange={(e) => setDesignation(e.target.value)}
                          placeholder="e.g. Software Engineer"
                          className="mt-1 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700">
                          Work Email
                        </label>
                        <input
                          type="text"
                          disabled
                          value={profile.email}
                          className="mt-1 block w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700">
                          Employee ID
                        </label>
                        <input
                          type="text"
                          disabled
                          value={profile.employee_id || '-'}
                          className="mt-1 block w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700">
                          Department
                        </label>
                        <input
                          type="text"
                          disabled
                          value={profile.department_name || 'Unassigned'}
                          className="mt-1 block w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700">
                          Organization
                        </label>
                        <input
                          type="text"
                          disabled
                          value={
                            user?.organization?.name
                              ? `${user.organization.name} (${user.organization.organization_code})`
                              : '-'
                          }
                          className="mt-1 block w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                      <div className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                        <ShieldCheck className="h-4 w-4 text-emerald-600" />
                        Role: <span className="font-semibold text-slate-700">Employee</span>
                      </div>
                      <button
                        type="submit"
                        disabled={saving}
                        className="w-full rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 sm:w-auto"
                      >
                        {saving ? 'Saving...' : 'Save Profile Changes'}
                      </button>
                    </div>
                  </form>
                </div>
              )
            )}
          </div>

          {/* Right: Change Password Card (Full Width of Right Column) */}
          <div className="xl:col-span-5">
            <ChangePasswordCard />
          </div>
        </div>
      </div>
    </EmployeeShell>
  );
}
