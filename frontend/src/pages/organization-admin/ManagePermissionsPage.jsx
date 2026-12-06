import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import AlertBanner from '../../components/AlertBanner';
import PermissionCheckboxes from '../../components/PermissionCheckboxes';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../services/api';
import {
  fetchPermissionCatalog,
  fetchSubAdminPermissions,
  fetchUserDetail,
  updateSubAdminPermissions,
} from '../../services/platform';
import OrganizationShell from './OrganizationShell';

export default function ManagePermissionsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const basePath = user?.role === 'ORGANIZATION_ADMIN' ? '/org' : '/subadmin';

  const [targetUser, setTargetUser] = useState(null);
  const [catalog, setCatalog] = useState({ groups: [], assignable_permissions: [] });
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchUserDetail(id),
      fetchPermissionCatalog(),
      fetchSubAdminPermissions(id),
    ])
      .then(([u, cat, currentPerms]) => {
        if (!active) return;
        setTargetUser(u);
        setCatalog(cat || { groups: [], assignable_permissions: [] });
        setSelectedPermissions(currentPerms || []);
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
  }, [id]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const updated = await updateSubAdminPermissions(id, selectedPermissions);
      setSelectedPermissions(updated);
      setSuccess('Sub Admin permissions updated successfully.');
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <OrganizationShell
      title="Manage Permissions"
      breadcrumbs={[
        { label: 'Overview', to: basePath },
        { label: 'Sub Admins', to: `${basePath}/subadmins` },
        { label: targetUser?.full_name || 'Permissions' },
      ]}
    >
      <div className="mx-auto max-w-4xl space-y-6">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />
        <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

        {loading ? (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading Sub Admin permissions...
          </div>
        ) : (
          targetUser && (
            <form onSubmit={handleSave} className="space-y-6">
              <div className="rounded-lg border border-slate-200 bg-white p-5">
                <div className="text-base font-semibold text-slate-900">
                  {targetUser.full_name}
                </div>
                <div className="text-sm text-slate-500">
                  {targetUser.email} • {targetUser.employee_id}
                </div>
              </div>

              <PermissionCheckboxes
                groups={catalog.groups}
                assignablePermissions={catalog.assignable_permissions}
                selectedPermissions={selectedPermissions}
                onChange={setSelectedPermissions}
              />

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => navigate(`${basePath}/subadmins`)}
                  className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Back to Sub Admins
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-md bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Permissions'}
                </button>
              </div>
            </form>
          )
        )}
      </div>
    </OrganizationShell>
  );
}
