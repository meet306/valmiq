import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Search } from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import ConfirmDialog from '../../components/ConfirmDialog';
import Pagination from '../../components/Pagination';
import StatusBadge from '../../components/StatusBadge';
import { extractApiError } from '../../services/api';
import {
  fetchOrganizations,
  updateOrganizationStatus,
} from '../../services/platform';
import SuperadminShell from './SuperadminShell';

export default function OrganizationsListPage() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [pendingStatusAction, setPendingStatusAction] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadOrganizations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, page_size: pageSize };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      const data = await fetchOrganizations(params);
      setItems(data.items || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    loadOrganizations();
  }, [loadOrganizations]);

  const confirmStatusChange = async () => {
    if (!pendingStatusAction) return;
    setActionLoading(true);
    setError('');
    setSuccess('');
    try {
      await updateOrganizationStatus(
        pendingStatusAction.org.id,
        pendingStatusAction.nextStatus
      );
      setSuccess(
        `Organization "${pendingStatusAction.org.name}" updated to ${pendingStatusAction.nextStatus}.`
      );
      setPendingStatusAction(null);
      await loadOrganizations();
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <SuperadminShell
      title="Organizations"
      breadcrumbs={[{ label: 'Overview', to: '/superadmin' }, { label: 'Organizations' }]}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative min-w-[220px] flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search name, code, or email..."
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
              <option value="INACTIVE">Inactive</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>

          <Link
            to="/superadmin/organizations/new"
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <PlusCircle className="h-4 w-4" />
            Create Organization
          </Link>
        </div>

        <AlertBanner type="error" message={error} onClose={() => setError('')} />
        <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Organization</th>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Official Email</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      Loading organizations...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      No organizations found.
                    </td>
                  </tr>
                ) : (
                  items.map((org) => (
                    <tr key={org.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">
                        <Link
                          to={`/superadmin/organizations/${org.id}`}
                          className="hover:text-blue-600"
                        >
                          {org.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">
                        {org.organization_code}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{org.official_email}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={org.status} />
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {new Date(org.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/superadmin/organizations/${org.id}`}
                            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Manage
                          </Link>
                          {org.status !== 'ACTIVE' ? (
                            <button
                              type="button"
                              onClick={() =>
                                setPendingStatusAction({ org, nextStatus: 'ACTIVE' })
                              }
                              className="rounded border border-green-300 bg-white px-2.5 py-1 text-xs font-medium text-green-700 hover:bg-green-50"
                            >
                              Activate
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setPendingStatusAction({ org, nextStatus: 'SUSPENDED' })
                              }
                              className="rounded border border-red-300 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                            >
                              Suspend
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
        open={Boolean(pendingStatusAction)}
        title="Confirm Organization Status Change"
        message={
          pendingStatusAction
            ? `Are you sure you want to change "${pendingStatusAction.org.name}" to ${pendingStatusAction.nextStatus}? Suspending or deactivating revokes all active user sessions.`
            : ''
        }
        confirmLabel={
          pendingStatusAction?.nextStatus === 'ACTIVE'
            ? 'Activate Organization'
            : 'Suspend Organization'
        }
        danger={pendingStatusAction?.nextStatus !== 'ACTIVE'}
        loading={actionLoading}
        onConfirm={confirmStatusChange}
        onCancel={() => setPendingStatusAction(null)}
      />
    </SuperadminShell>
  );
}
