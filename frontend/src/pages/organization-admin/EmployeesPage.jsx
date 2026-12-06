import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Pencil, Search, Send, UserPlus, X } from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import ConfirmDialog from '../../components/ConfirmDialog';
import Pagination from '../../components/Pagination';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../services/api';
import { resendInvitation } from '../../services/auth';
import {
  fetchDepartments,
  fetchUsers,
  updateUser,
  updateUserStatus,
} from '../../services/platform';
import OrganizationShell from './OrganizationShell';

export default function EmployeesPage() {
  const { user, hasPermission } = useAuth();
  const location = useLocation();
  const basePath = user?.role === 'ORGANIZATION_ADMIN' ? '/org' : '/subadmin';

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(location.state?.createdMessage || '');

  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({
    full_name: '',
    employee_id: '',
    email: '',
    department_id: '',
    designation: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const [statusAction, setStatusAction] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [resendingId, setResendingId] = useState('');

  useEffect(() => {
    fetchDepartments()
      .then((list) => setDepartments(list || []))
      .catch(() => {});
  }, []);

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { role: 'EMPLOYEE', page, page_size: pageSize };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      if (departmentFilter) params.department_id = departmentFilter;
      const data = await fetchUsers(params);
      setItems(data.items || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, departmentFilter]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  const openEdit = (emp) => {
    setEditingUser(emp);
    setEditForm({
      full_name: emp.full_name || '',
      employee_id: emp.employee_id || '',
      email: emp.email || '',
      department_id: emp.department_id || '',
      designation: emp.designation || '',
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingEdit(true);
    setError('');
    setSuccess('');
    try {
      await updateUser(editingUser.id, {
        ...editForm,
        department_id: editForm.department_id || null,
        designation: editForm.designation.trim() || null,
      });
      setSuccess(`Updated employee "${editForm.full_name}".`);
      setEditingUser(null);
      await loadEmployees();
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSavingEdit(false);
    }
  };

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
      await loadEmployees();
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
      await loadEmployees();
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setResendingId('');
    }
  };

  return (
    <OrganizationShell
      title="Employees"
      breadcrumbs={[{ label: 'Overview', to: basePath }, { label: 'Employees' }]}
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
                placeholder="Search name, email, or ID..."
                className="block w-full rounded-md border border-slate-300 py-1.5 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <select
              value={departmentFilter}
              onChange={(e) => {
                setDepartmentFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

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

          {hasPermission('employee.create') && (
            <Link
              to={`${basePath}/employees/new`}
              className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <UserPlus className="h-4 w-4" />
              Add Employee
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
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Employee ID</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Designation</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      Loading employees...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      No employees found.
                    </td>
                  </tr>
                ) : (
                  items.map((emp) => (
                    <tr key={emp.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{emp.full_name}</div>
                        <div className="text-xs text-slate-500">{emp.email}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">
                        {emp.employee_id || '-'}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {emp.department_name || '-'}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {emp.designation || '-'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <StatusBadge status={emp.status} />
                          {emp.status === 'PENDING' && emp.invitation_delivery_status && (
                            <StatusBadge status={emp.invitation_delivery_status} />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-2">
                          {hasPermission('employee.update') && (
                            <button
                              type="button"
                              onClick={() => openEdit(emp)}
                              className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <Pencil className="h-3 w-3" />
                              Edit
                            </button>
                          )}

                          {emp.status === 'PENDING' &&
                            emp.latest_invitation_id &&
                            (hasPermission('employee.create') ||
                              hasPermission('employee.update')) && (
                              <button
                                type="button"
                                disabled={resendingId === emp.latest_invitation_id}
                                onClick={() => handleResend(emp.latest_invitation_id)}
                                className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                              >
                                <Send className="h-3 w-3" />
                                {resendingId === emp.latest_invitation_id
                                  ? 'Sending...'
                                  : 'Resend'}
                              </button>
                            )}

                          {emp.status === 'ACTIVE' &&
                            hasPermission('employee.deactivate') && (
                              <button
                                type="button"
                                onClick={() =>
                                  setStatusAction({
                                    user: emp,
                                    nextStatus: 'DEACTIVATED',
                                  })
                                }
                                className="rounded border border-red-300 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                              >
                                Deactivate
                              </button>
                            )}

                          {emp.status === 'DEACTIVATED' &&
                            emp.is_verified &&
                            hasPermission('employee.activate') && (
                              <button
                                type="button"
                                onClick={() =>
                                  setStatusAction({
                                    user: emp,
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

      {/* Edit Employee Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4">
          <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-semibold text-slate-900">
                Edit Employee
              </h3>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.full_name}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, full_name: e.target.value }))
                    }
                    className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Employee ID
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.employee_id}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, employee_id: e.target.value }))
                    }
                    className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={editForm.email}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, email: e.target.value }))
                    }
                    className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Department
                  </label>
                  <select
                    value={editForm.department_id}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, department_id: e.target.value }))
                    }
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="">Unassigned</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Designation
                  </label>
                  <input
                    type="text"
                    value={editForm.designation}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, designation: e.target.value }))
                    }
                    className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(statusAction)}
        title="Confirm Account Status Change"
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
