import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AlertBanner from '../../components/AlertBanner';
import AuthLayout from '../../layouts/AuthLayout';
import { extractApiError } from '../../services/api';
import {
  resetPassword,
  verifyResetPasswordToken,
} from '../../services/auth';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';

  const [checking, setChecking] = useState(true);
  const [tokenInfo, setTokenInfo] = useState(null);
  const [tokenError, setTokenError] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!token) {
      setTokenError('Password reset token is missing.');
      setChecking(false);
      return;
    }

    let active = true;
    verifyResetPasswordToken(token)
      .then((info) => {
        if (active) setTokenInfo(info);
      })
      .catch((err) => {
        if (active) {
          setTokenError(
            extractApiError(err, 'This password reset link is invalid or expired.')
          );
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await resetPassword({
        token,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setSuccess(res.message);
      setTimeout(() => navigate('/login', { replace: true }), 1800);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Reset Password"
      subtitle="Create a new password for your Velmiq account"
    >
      {checking ? (
        <div className="py-6 text-center text-sm text-slate-500">
          Verifying reset link...
        </div>
      ) : tokenError ? (
        <div className="space-y-4">
          <AlertBanner type="error" message={tokenError} />
          <div className="text-center text-sm">
            <Link
              to="/forgot-password"
              className="font-medium text-blue-600 hover:text-blue-700"
            >
              Request a new reset link
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {tokenInfo && (
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              <div>
                Account: <span className="font-medium text-slate-900">{tokenInfo.email}</span>
              </div>
              <div>
                Organization:{' '}
                <span className="font-medium text-slate-900">
                  {tokenInfo.organization_name}
                </span>
              </div>
            </div>
          )}

          <AlertBanner type="error" message={error} onClose={() => setError('')} />
          <AlertBanner type="success" message={success} />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
              <p className="mt-1 text-xs text-slate-500">
                At least 8 chars with uppercase, lowercase, number, and special character.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || Boolean(success)}
              className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? 'Saving password...' : 'Reset Password'}
            </button>
          </form>
        </div>
      )}
    </AuthLayout>
  );
}
