import { useCallback, useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { Send } from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import ConfirmDialog from '../../components/ConfirmDialog';
import StatusBadge from '../../components/StatusBadge';
import { extractApiError } from '../../services/api';
import { resendInvitation } from '../../services/auth';
import {
  fetchOrganizationDetail,
  updateOrganization,
  updateOrganizationStatus,
} from '../../services/platform';
import SuperadminShell from './SuperadminShell';

export default function OrganizationDetailPage() {
  const { id } = useParams();
  const location = useLocation();

  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState({
    name: '',
    official_email: '',
    contact_number: '',
    address: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resendingId, setResendingId] = useState('');
  const [statusDialog, setStatusDialog] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState(location.state?.createdMessage || '');

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchOrganizationDetail(id);
      setDetail(data);
      setForm({
        name: data.name || '',
        official_email: data.official_email || '',
        contact_number: data.contact_number || '',
        address: data.address || '',
      });
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await updateOrganization(id, form);
      setSuccess('Organization details updated.');
      await loadDetail();
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusConfirm = async () => {
    if (!statusDialog) return;
    setStatusLoading(true);
    setError('');
    setSuccess('');
    try {
      await updateOrganizationStatus(id, statusDialog);
      setSuccess(`Organization status updated to ${statusDialog}.`);
      setStatusDialog(null);
      await loadDetail();
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setStatusLoading(false);
    }
  };

  const handleResend = async (invitationId) => {
    setResendingId(invitationId);
    setError('');
    setSuccess('');
    try {
      const res = await resendInvitation(invitationId);
      setSuccess(res.message);
      await loadDetail();
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setResendingId('');
    }
  };

  return (
    <SuperadminShell
      title={detail ? detail.name : 'Organization Details'}
      breadcrumbs={[
        { label: 'Overview', to: '/superadmin' },
        { label: 'Organizations', to: '/superadmin/organizations' },
        { label: detail?.organization_code || 'Details' },
      ]}
    >
      <div className="space-y-6">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />
        <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

        {loading ? (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading organization details...
          </div>
        ) : (
          detail && (
            <>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="text-xs text-slate-500">Status</div>
                  <div className="mt-2">
                    <StatusBadge status={detail.status} />
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="text-xs text-slate-500">Total Users</div>
                  <div className="mt-1 text-xl font-semibold text-slate-900">
                    {detail.total_users}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="text-xs text-slate-500">Active Users</div>
                  <div className="mt-1 text-xl font-semibold text-slate-900">
                    {detail.active_users}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="text-xs text-slate-500">Sub Admins</div>
                  <div className="mt-1 text-xl font-semibold text-slate-900">
                    {detail.subadmin_count}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="text-xs text-slate-500">Departments</div>
                  <div className="mt-1 text-xl font-semibold text-slate-900">
                    {detail.department_count}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-2">
                  <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
                    Organization Details
                  </h2>
                  <form onSubmit={handleSave} className="mt-4 space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-sm font-medium text-slate-700">
                          Organization Name
                        </label>
                        <input
                          type="text"
                          required
                          value={form.name}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, name: e.target.value }))
                          }
                          className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700">
                          Organization Code
                        </label>
                        <input
                          type="text"
                          disabled
                          value={detail.organization_code}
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
                          value={form.official_email}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, official_email: e.target.value }))
                          }
                          className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700">
                          Contact Number
                        </label>
                        <input
                          type="text"
                          value={form.contact_number}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, contact_number: e.target.value }))
                          }
                          className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700">
                        Address
                      </label>
                      <textarea
                        rows={2}
                        value={form.address}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, address: e.target.value }))
                        }
                        className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                  </form>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-6">
                  <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
                    Lifecycle Actions
                  </h2>
                  <p className="mt-3 text-xs text-slate-500">
                    Deactivating or suspending an organization immediately revokes all user sessions for that organization.
                  </p>
                  <div className="mt-4 space-y-2.5">
                    {detail.status !== 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={() => setStatusDialog('ACTIVE')}
                        className="w-full rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
                      >
                        Activate Organization
                      </button>
                    )}
                    {detail.status !== 'INACTIVE' && (
                      <button
                        type="button"
                        onClick={() => setStatusDialog('INACTIVE')}
                        className="w-full rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Deactivate Organization
                      </button>
                    )}
                    {detail.status !== 'SUSPENDED' && (
                      <button
                        type="button"
                        onClick={() => setStatusDialog('SUSPENDED')}
                        className="w-full rounded-md border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                      >
                        Suspend Organization
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white">
                <div className="border-b border-slate-200 px-6 py-4">
                  <h2 className="text-base font-semibold text-slate-900">
                    Organization Admin Details
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Name</th>
                        <th className="px-4 py-3">Email</th>
                        <th className="px-4 py-3">Admin ID</th>
                        <th className="px-4 py-3">Account Status</th>
                        <th className="px-4 py-3">Invitation</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {detail.admins.map((admin) => (
                        <tr key={admin.id}>
                          <td className="px-4 py-3 font-medium text-slate-900">
                            {admin.full_name}
                          </td>
                          <td className="px-4 py-3 text-slate-600">{admin.email}</td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-600">
                            {admin.employee_id || '-'}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={admin.status} />
                          </td>
                          <td className="px-4 py-3">
                            {admin.invitation_delivery_status ? (
                              <StatusBadge status={admin.invitation_delivery_status} />
                            ) : (
                              <span className="text-xs text-slate-400">-</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {admin.status === 'PENDING' && admin.latest_invitation_id && (
                              <button
                                type="button"
                                disabled={resendingId === admin.latest_invitation_id}
                                onClick={() => handleResend(admin.latest_invitation_id)}
                                className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                              >
                                <Send className="h-3 w-3" />
                                {resendingId === admin.latest_invitation_id
                                  ? 'Sending...'
                                  : 'Resend Invitation'}
                              </button>
                            )}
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

      <ConfirmDialog
        open={Boolean(statusDialog)}
        title="Confirm Organization Status Update"
        message={`Change status of "${detail?.name}" to ${statusDialog}?`}
        confirmLabel="Confirm Update"
        danger={statusDialog !== 'ACTIVE'}
        loading={statusLoading}
        onConfirm={handleStatusConfirm}
        onCancel={() => setStatusDialog(null)}
      />
    </SuperadminShell>
  );
}
