import { useEffect, useState } from 'react';
import AlertBanner from '../../components/AlertBanner';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../services/api';
import {
  fetchOwnOrganization,
  updateOwnOrganization,
} from '../../services/platform';
import OrganizationShell from './OrganizationShell';

export default function OrganizationDetailsPage() {
  const { user, hasPermission, refreshUser } = useAuth();
  const basePath = user?.role === 'ORGANIZATION_ADMIN' ? '/org' : '/subadmin';
  const canUpdate = hasPermission('organization.update');

  const [org, setOrg] = useState(null);
  const [form, setForm] = useState({
    name: '',
    official_email: '',
    contact_number: '',
    address: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    fetchOwnOrganization()
      .then((data) => {
        if (!active) return;
        setOrg(data);
        setForm({
          name: data.name || '',
          official_email: data.official_email || '',
          contact_number: data.contact_number || '',
          address: data.address || '',
        });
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
    if (!canUpdate) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const updated = await updateOwnOrganization({
        name: form.name,
        official_email: form.official_email,
        contact_number: form.contact_number.trim() || null,
        address: form.address.trim() || null,
      });
      setOrg(updated);
      await refreshUser();
      setSuccess('Organization settings saved.');
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <OrganizationShell
      title="Organization Details"
      breadcrumbs={[
        { label: 'Overview', to: basePath },
        { label: 'Organization Details' },
      ]}
    >
      <div className="max-w-2xl space-y-6">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />
        <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

        {loading ? (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading organization details...
          </div>
        ) : (
          org && (
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-base font-semibold text-slate-900">
                  Manage Organization
                </h2>
                <StatusBadge status={org.status} />
              </div>

              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-slate-700">
                      Organization Name
                    </label>
                    <input
                      type="text"
                      required
                      disabled={!canUpdate}
                      value={form.name}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, name: e.target.value }))
                      }
                      className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">
                      Organization Code
                    </label>
                    <input
                      type="text"
                      disabled
                      value={org.organization_code}
                      className="mt-1 block w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">
                      Official Email
                    </label>
                    <input
                      type="email"
                      required
                      disabled={!canUpdate}
                      value={form.official_email}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, official_email: e.target.value }))
                      }
                      className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">
                      Contact Number
                    </label>
                    <input
                      type="text"
                      disabled={!canUpdate}
                      value={form.contact_number}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, contact_number: e.target.value }))
                      }
                      className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Address
                  </label>
                  <textarea
                    rows={2}
                    disabled={!canUpdate}
                    value={form.address}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, address: e.target.value }))
                    }
                    className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500"
                  />
                </div>

                {canUpdate && (
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save Settings'}
                  </button>
                )}
              </form>
            </div>
          )
        )}
      </div>
    </OrganizationShell>
  );
}
