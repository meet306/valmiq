import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AlertBanner from '../../components/AlertBanner';
import PermissionCheckboxes from '../../components/PermissionCheckboxes';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../services/api';
import {
  createSubAdmin,
  fetchDepartments,
  fetchPermissionCatalog,
} from '../../services/platform';
import OrganizationShell from './OrganizationShell';

export default function AddSubAdminPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const basePath = user?.role === 'ORGANIZATION_ADMIN' ? '/org' : '/subadmin';

  const [departments, setDepartments] = useState([]);
  const [catalog, setCatalog] = useState({ groups: [], assignable_permissions: [] });
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [form, setForm] = useState({
    full_name: '',
    employee_id: '',
    email: '',
    department_id: '',
    designation: '',
  });
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([fetchDepartments().catch(() => []), fetchPermissionCatalog()])
      .then(([depts, permData]) => {
        setDepartments(depts || []);
        setCatalog(permData || { groups: [], assignable_permissions: [] });
      })
      .catch((err) => setError(extractApiError(err)))
      .finally(() => setLoadingCatalog(false));
  }, []);

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const created = await createSubAdmin({
        full_name: form.full_name,
        employee_id: form.employee_id,
        email: form.email,
        department_id: form.department_id || null,
        designation: form.designation.trim() || null,
        permissions: selectedPermissions,
      });
      navigate(`${basePath}/subadmins`, {
        replace: true,
        state: {
          createdMessage:
            created.invitation_delivery_status === 'SENT'
              ? `Sub Admin ${created.full_name} created and invitation emailed.`
              : `Sub Admin ${created.full_name} created. Invitation email failed to send; you can resend it from the table.`,
        },
      });
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <OrganizationShell
      title="Add Sub Admin"
      breadcrumbs={[
        { label: 'Overview', to: basePath },
        { label: 'Sub Admins', to: `${basePath}/subadmins` },
        { label: 'Add Sub Admin' },
      ]}
    >
      <div className="mx-auto max-w-4xl space-y-6">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
              Sub Admin Details
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={updateField('full_name')}
                  placeholder="Sam Patel"
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Admin ID
                </label>
                <input
                  type="text"
                  required
                  value={form.employee_id}
                  onChange={updateField('employee_id')}
                  placeholder="SUB-001"
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={updateField('email')}
                  placeholder="sam@company.com"
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Department
                </label>
                <select
                  value={form.department_id}
                  onChange={updateField('department_id')}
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
                  value={form.designation}
                  onChange={updateField('designation')}
                  placeholder="HR Lead"
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Assign Permissions
              </h2>
              <p className="text-xs text-slate-500">
                Select granular permissions grouped by area. You can only delegate permissions you hold.
              </p>
            </div>

            {loadingCatalog ? (
              <div className="rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
                Loading permission catalog...
              </div>
            ) : (
              <PermissionCheckboxes
                groups={catalog.groups}
                assignablePermissions={catalog.assignable_permissions}
                selectedPermissions={selectedPermissions}
                onChange={setSelectedPermissions}
              />
            )}
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate(`${basePath}/subadmins`)}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || loadingCatalog}
              className="rounded-md bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Create Sub Admin & Send Invite'}
            </button>
          </div>
        </form>
      </div>
    </OrganizationShell>
  );
}
