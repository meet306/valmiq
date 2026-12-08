import { useState } from 'react';
import { AlertTriangle, ShieldAlert, Trash2, X } from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import ChangePasswordCard from '../../components/ChangePasswordCard';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../services/api';
import { resetAllPlatformData } from '../../services/platform';
import SuperadminShell from './SuperadminShell';

const REQUIRED_PHRASE = 'DELETE ALL PLATFORM DATA';

export default function SuperadminSettingsPage() {
  const { user } = useAuth();

  const [modalOpen, setModalOpen] = useState(false);
  const [ackChecked, setAckChecked] = useState(false);
  const [confirmPhrase, setConfirmPhrase] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [wiping, setWiping] = useState(false);
  const [wipeError, setWipeError] = useState('');
  const [wipeSuccess, setWipeSuccess] = useState('');

  const canConfirmWipe =
    ackChecked &&
    confirmPhrase.trim() === REQUIRED_PHRASE &&
    currentPassword.length > 0 &&
    !wiping;

  const openWipeModal = () => {
    setAckChecked(false);
    setConfirmPhrase('');
    setCurrentPassword('');
    setWipeError('');
    setModalOpen(true);
  };

  const handlePlatformReset = async (e) => {
    e.preventDefault();
    if (!canConfirmWipe) return;
    setWiping(true);
    setWipeError('');
    try {
      const res = await resetAllPlatformData({
        acknowledge_irreversible: true,
        confirm_phrase: confirmPhrase.trim(),
        current_password: currentPassword,
      });
      setWipeSuccess(res.message);
      setModalOpen(false);
      setCurrentPassword('');
      setConfirmPhrase('');
      setAckChecked(false);
    } catch (err) {
      setWipeError(extractApiError(err));
    } finally {
      setWiping(false);
    }
  };

  return (
    <SuperadminShell
      title="Platform Settings"
      breadcrumbs={[{ label: 'Overview', to: '/superadmin' }, { label: 'Settings' }]}
    >
      <div className="max-w-3xl space-y-6">
        <AlertBanner
          type="success"
          message={wipeSuccess}
          onClose={() => setWipeSuccess('')}
        />

        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
            Superadmin Account
          </h2>
          <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-slate-500">Username</dt>
              <dd className="mt-1 font-mono text-slate-900">
                {user?.employee_id || '-'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Email</dt>
              <dd className="mt-1 text-slate-900">{user?.email}</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-slate-500">
            Environment-based bootstrap credentials are never overwrite-reset on restart. Controlled rotation is available via the administrative CLI.
          </p>
        </div>

        <ChangePasswordCard />

        {/* Multi-Step Protected Danger Zone */}
        <div
          id="platform-reset"
          className="rounded-xl border-2 border-rose-200 bg-rose-50/40 p-6"
        >
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-rose-100 p-2 text-rose-700">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="flex-1 space-y-2">
              <h2 className="text-base font-bold text-rose-950">
                Danger Zone: Clean All Platform Data
              </h2>
              <p className="text-xs leading-relaxed text-rose-900">
                Permanently remove every organization, department, Organization Admin, Sub Admin, Employee, training module, assessment, attempt, XP/badge record, and tenant audit log from production. Only your Superadmin login account and system RBAC definitions are preserved, and demo auto-seeding stays disabled on future restarts.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={openWipeModal}
                  className="inline-flex items-center gap-2 rounded-lg border border-rose-300 bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  <Trash2 className="h-4 w-4" />
                  Clean All Platform Data...
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Step Confirmation Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-rose-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-rose-700 px-6 py-4 text-white">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-300" />
                <h3 className="text-base font-bold">
                  Confirm Full Production Data Wipe
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-white/80 hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handlePlatformReset} className="p-6 space-y-4">
              <AlertBanner
                type="error"
                message={wipeError}
                onClose={() => setWipeError('')}
              />

              <div className="rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-950 space-y-1">
                <div className="font-bold">This action cannot be undone. It deletes:</div>
                <ul className="list-disc pl-4 space-y-0.5">
                  <li>All Organizations &amp; Departments</li>
                  <li>All Organization Admins, Sub Admins &amp; Employees</li>
                  <li>All Training Modules, Assessments, Attempts &amp; Scores</li>
                  <li>All XP, Badges, Streaks, Recommendations &amp; Tenant Logs</li>
                </ul>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800">
                <input
                  type="checkbox"
                  checked={ackChecked}
                  onChange={(e) => setAckChecked(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                />
                <span>
                  I understand this permanently erases all organizations, users, courses, and analytics data across the database.
                </span>
              </label>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Type{' '}
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-rose-700">
                    {REQUIRED_PHRASE}
                  </span>{' '}
                  to confirm
                </label>
                <input
                  type="text"
                  required
                  autoComplete="off"
                  value={confirmPhrase}
                  onChange={(e) => setConfirmPhrase(e.target.value)}
                  placeholder={REQUIRED_PHRASE}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-rose-600 focus:outline-none focus:ring-1 focus:ring-rose-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Enter Superadmin Password
                </label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Verify your Superadmin password"
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-rose-600 focus:outline-none focus:ring-1 focus:ring-rose-600"
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!canConfirmWipe}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {wiping ? 'Cleaning Platform...' : 'Permanently Wipe All Data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </SuperadminShell>
  );
}
