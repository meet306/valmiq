import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AlertBanner from '../../components/AlertBanner';
import { extractApiError } from '../../services/api';
import { createOrganization } from '../../services/platform';
import SuperadminShell from './SuperadminShell';

export default function CreateOrganizationPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    organization_code: '',
    official_email: '',
    contact_number: '',
    address: '',
    status: 'ACTIVE',
    admin_full_name: '',
    admin_email: '',
    admin_employee_id: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        contact_number: form.contact_number.trim() || null,
        address: form.address.trim() || null,
      };
      const result = await createOrganization(payload);
      navigate(`/superadmin/organizations/${result.organization.id}`, {
        replace: true,
        state: {
          createdMessage:
            result.invitation_delivery_status === 'SENT'
              ? `Organization created and invitation sent to ${result.admin.email}.`
              : `Organization created. Invitation email failed to send (${result.invitation_delivery_status}); you can resend it below.`,
        },
      });
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SuperadminShell
      title="Create Organization"
      breadcrumbs={[
        { label: 'Overview', to: '/superadmin' },
        { label: 'Organizations', to: '/superadmin/organizations' },
        { label: 'Create Organization' },
      ]}
    >
      <div className="mx-auto max-w-3xl space-y-6">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
              Organization Details
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Organization Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={updateField('name')}
                  placeholder="Acme Corporation"
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Unique Organization Code
                </label>
                <input
                  type="text"
                  required
                  value={form.organization_code}
                  onChange={updateField('organization_code')}
                  placeholder="ACME"
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm uppercase focus:border-blue-600 focus:outline-none"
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
                  onChange={updateField('official_email')}
                  placeholder="contact@acme.com"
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
                  onChange={updateField('contact_number')}
                  placeholder="+1-555-0100"
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700">
                  Address
                </label>
                <textarea
                  rows={2}
                  value={form.address}
                  onChange={updateField('address')}
                  placeholder="Street, City, Country"
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Organization Status
                </label>
                <select
                  value={form.status}
                  onChange={updateField('status')}
                  className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
              First Organization Admin
            </h2>
            <p className="mt-2 text-xs text-slate-500">
              An invitation link valid for 24 hours will be emailed so the administrator can set their own password.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={form.admin_full_name}
                  onChange={updateField('admin_full_name')}
                  placeholder="Jane Doe"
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
                  value={form.admin_email}
                  onChange={updateField('admin_email')}
                  placeholder="jane.doe@acme.com"
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Employee / Admin ID
                </label>
                <input
                  type="text"
                  required
                  value={form.admin_employee_id}
                  onChange={updateField('admin_employee_id')}
                  placeholder="ADM-001"
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('/superadmin/organizations')}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Create Organization & Invite Admin'}
            </button>
          </div>
        </form>
      </div>
    </SuperadminShell>
  );
}
