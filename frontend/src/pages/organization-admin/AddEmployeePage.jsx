import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AlertBanner from '../../components/AlertBanner';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../services/api';
import { createEmployee, fetchDepartments } from '../../services/platform';
import OrganizationShell from './OrganizationShell';

export default function AddEmployeePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const basePath = user?.role === 'ORGANIZATION_ADMIN' ? '/org' : '/subadmin';

  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState({
    full_name: '',
    employee_id: '',
    email: '',
    department_id: '',
    designation: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDepartments()
      .then((list) => setDepartments(list || []))
      .catch(() => {});
  }, []);

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const created = await createEmployee({
        full_name: form.full_name,
        employee_id: form.employee_id,
        email: form.email,
        department_id: form.department_id || null,
        designation: form.designation.trim() || null,
      });
      navigate(`${basePath}/employees`, {
        replace: true,
        state: {
          createdMessage:
            created.invitation_delivery_status === 'SENT'
              ? `Employee ${created.full_name} added and invitation emailed.`
              : `Employee ${created.full_name} added. Invitation email failed to send; you can resend it from the table.`,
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
      title="Add Employee"
      breadcrumbs={[
        { label: 'Overview', to: basePath },
        { label: 'Employees', to: `${basePath}/employees` },
        { label: 'Add Employee' },
      ]}
    >
      <div className="mx-auto max-w-2xl space-y-6">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
            Employee Account Details
          </h2>
          <p className="mt-2 text-xs text-slate-500">
            The employee will remain in Pending Invitation status until they open their activation link and create a password.
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={updateField('full_name')}
                  placeholder="Alex Rivera"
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
                  value={form.employee_id}
                  onChange={updateField('employee_id')}
                  placeholder="EMP-101"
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
                  placeholder="alex@company.com"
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
                  placeholder="Product Analyst"
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate(`${basePath}/employees`)}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-md bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting ? 'Creating...' : 'Create Employee & Send Invite'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </OrganizationShell>
  );
}
