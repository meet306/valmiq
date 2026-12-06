import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, Send, Shield, UserPlus } from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import ConfirmDialog from '../../components/ConfirmDialog';
import Pagination from '../../components/Pagination';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../services/api';
import { resendInvitation } from '../../services/auth';
import { fetchSubAdmins, updateUserStatus } from '../../services/platform';
import OrganizationShell from './OrganizationShell';

export default function SubAdminsPage() {
  const { user, hasPermission } = useAuth();
  const location = useLocation();
  const basePath = user?.role === 'ORGANIZATION_ADMIN' ? '/org' : '/subadmin';

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(location.state?.createdMessage || '');

  const [statusAction, setStatusAction] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [resendingId, setResendingId] = useState('');

  const loadSubAdmins = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, page_size: pageSize };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      const data = await fetchSubAdmins(params);
      setItems(data.items || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    loadSubAdmins();
  }, [loadSubAdmins]);

  const handleStatusConfirm = async () => {
    if (!statusAction) return;
    setStatusLoading(true);
    setError('');
    setSuccess('');
    try {
      await updateUserStatus(statusAction.user.id, statusAction.nextStatus);
      setSuccess(
        `${statusAction.user.full_name} is now ${statusAction.nextStatus.toLowerCase()}.`
      );
      setStatusAction(null);
      await loadSubAdmins();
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
      await loadSubAdmins();
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setResendingId('');
    }
  };

  return (
    <OrganizationShell
      title="Sub Admins"
      breadcrumbs={[{ label: 'Overview', to: basePath }, { label: 'Sub Admins' }]}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative min-w-[220px] flex-1 max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search Sub Admins..."
                className="block w-full rounded-md border border-slate-300 py-1.5 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PENDING">Pending Invitation</option>
              <option value="DEACTIVATED">Deactivated</option>
            </select>
          </div>

          {hasPermission('subadmin.create') && (
            <Link
              to={`${basePath}/subadmins/new`}
              className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <UserPlus className="h-4 w-4" />
              Add Sub Admin
            </Link>
          )}
        </div>

        <AlertBanner type="error" message={error} onClose={() => setError('')} />
        <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Sub Admin</th>
                  <th className="px-4 py-3">Admin ID</th>
                  <th className="px-4 py-3">Permissions</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                      Loading Sub Admins...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                      No Sub Admins found.
                    </td>
                  </tr>
                ) : (
                  items.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{sub.full_name}</div>
                        <div className="text-xs text-slate-500">{sub.email}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">
                        {sub.employee_id || '-'}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs text-slate-600">
                          {sub.permissions?.length || 0} assigned
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <StatusBadge status={sub.status} />
                          {sub.status === 'PENDING' && sub.invitation_delivery_status && (
                            <StatusBadge status={sub.invitation_delivery_status} />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-2">
                          {hasPermission('subadmin.update') && sub.id !== user?.id && (
                            <Link
                              to={`${basePath}/subadmins/${sub.id}/permissions`}
                              className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <Shield className="h-3 w-3" />
                              Manage Permissions
                            </Link>
                          )}

                          {sub.status === 'PENDING' &&
                            sub.latest_invitation_id &&
                            (hasPermission('subadmin.create') ||
                              hasPermission('subadmin.update')) && (
                              <button
                                type="button"
                                disabled={resendingId === sub.latest_invitation_id}
                                onClick={() => handleResend(sub.latest_invitation_id)}
                                className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                              >
                                <Send className="h-3 w-3" />
                                {resendingId === sub.latest_invitation_id
                                  ? 'Sending...'
                                  : 'Resend'}
                              </button>
                            )}

                          {sub.status === 'ACTIVE' &&
                            sub.id !== user?.id &&
                            hasPermission('subadmin.deactivate') && (
                              <button
                                type="button"
                                onClick={() =>
                                  setStatusAction({
                                    user: sub,
                                    nextStatus: 'DEACTIVATED',
                                  })
                                }
                                className="rounded border border-red-300 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                              >
                                Deactivate
                              </button>
                            )}

                          {sub.status === 'DEACTIVATED' &&
                            sub.is_verified &&
                            sub.id !== user?.id &&
                            (user?.role === 'ORGANIZATION_ADMIN' ||
                              hasPermission('subadmin.update')) && (
                              <button
                                type="button"
                                onClick={() =>
                                  setStatusAction({
                                    user: sub,
                                    nextStatus: 'ACTIVE',
                                  })
                                }
                                className="rounded border border-green-300 bg-white px-2.5 py-1 text-xs font-medium text-green-700 hover:bg-green-50"
                              >
                                Activate
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
          />
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(statusAction)}
        title="Confirm Sub Admin Status Change"
        message={
          statusAction
            ? `Are you sure you want to ${
                statusAction.nextStatus === 'ACTIVE' ? 'activate' : 'deactivate'
              } ${statusAction.user.full_name}?`
            : ''
        }
        confirmLabel={
          statusAction?.nextStatus === 'ACTIVE' ? 'Activate' : 'Deactivate'
        }
        danger={statusAction?.nextStatus !== 'ACTIVE'}
        loading={statusLoading}
        onConfirm={handleStatusConfirm}
        onCancel={() => setStatusAction(null)}
      />
    </OrganizationShell>
  );
}
