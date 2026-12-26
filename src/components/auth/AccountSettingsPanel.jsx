import { useState } from 'react';
import { KeyRound, Mail, CheckCircle2, AlertTriangle, Loader2, ShieldCheck } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { useAuth } from '../../context/AuthContext';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';

/**
 * Self-service Account & Password Settings panel for Super Admin, Owner, and Kitchen.
 * Never displays, retrieves, or stores plaintext passwords.
 */
export function AccountSettingsPanel({ roleLabel = 'Staff' }) {
  const { user, isSuperAdmin } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase Auth is not configured.');
      return;
    }

    setSaving(true);
    try {
      const { error: err } = await supabase.auth.updateUser({ password: newPassword });
      if (err) throw err;
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Your password has been updated securely.');
    } catch (err) {
      setError(err?.message || 'Could not update password.');
    } finally {
      setSaving(false);
    }
  };

  const handleSendResetEmail = async () => {
    if (!user?.email || !isSupabaseConfigured || !supabase) return;
    setError('');
    setSuccess('');
    setResetting(true);
    try {
      const { error: err } = await supabase.auth.resetPasswordForEmail(user.email, {
        redirectTo: `${window.location.origin}${window.location.pathname}`,
      });
      if (err) throw err;
      setSuccess(`Password reset email sent to ${user.email}.`);
    } catch (err) {
      setError(err?.message || 'Could not send reset email.');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card className="p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#254638]/10 text-[#254638]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-[#292724]">Account Security</h2>
            <p className="mt-1 text-sm text-[#6C655B]">
              Signed in as <strong>{user?.email || 'Not signed in'}</strong> · Role:{' '}
              <strong>{isSuperAdmin ? 'Super Admin' : roleLabel}</strong>
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#B91C1C]/30 bg-[#B91C1C]/8 p-3 text-xs text-[#991B1B]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#254638]/25 bg-[#254638]/8 p-3 text-xs text-[#254638]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleChangePassword} className="mt-5 max-w-md space-y-4">
          <div>
            <label htmlFor="new-pw" className="mb-1 block text-xs font-semibold text-[#542D26]">
              New Password
            </label>
            <input
              id="new-pw"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full rounded-lg border border-[#542D26]/20 bg-[#F5EBDD]/60 px-3.5 py-2.5 text-sm text-[#292724] focus:border-[#254638] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="confirm-pw" className="mb-1 block text-xs font-semibold text-[#542D26]">
              Confirm New Password
            </label>
            <input
              id="confirm-pw"
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full rounded-lg border border-[#542D26]/20 bg-[#F5EBDD]/60 px-3.5 py-2.5 text-sm text-[#292724] focus:border-[#254638] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="primary" size="sm" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
              {saving ? 'Updating...' : 'Change Password'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSendResetEmail}
              disabled={resetting || !user?.email}
            >
              {resetting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
              Email Reset Link
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
