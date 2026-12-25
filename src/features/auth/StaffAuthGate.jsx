import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Loader2, LogOut, AlertTriangle, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { BrandLogo } from '../../components/layout/BrandLogo';

/**
 * Enforces real Supabase Auth + foodcraft_staff / foodcraft_profiles role checks.
 * Public / unauthorized users cannot access Owner, Kitchen, or Super Admin dashboards.
 */
export function StaffAuthGate({
  allowedRoles = ['owner', 'manager'],
  requireSuperAdmin = false,
  areaName = 'Staff Dashboard',
  children,
}) {
  const { user, loading, isSuperAdmin, hasStaffRole, signIn, signOut } = useAuth();
  const { restaurantId, loading: storeLoading } = useStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5EBDD] text-[#292724]">
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#542D26]">
          <Loader2 className="h-5 w-5 animate-spin text-[#254638]" />
          Checking staff access...
        </div>
      </div>
    );
  }

  // Not signed in -> show Staff Login
  if (!user) {
    const handleSubmit = async (e) => {
      e.preventDefault();
      if (!email.trim() || !password) return;
      setSubmitting(true);
      setError('');
      try {
        await signIn(email, password);
      } catch (err) {
        setError(err?.message || 'Sign in failed. Check your email and password.');
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5EBDD] px-4 py-12 text-[#292724]">
        <Card className="w-full max-w-md p-7">
          <div className="mb-5">
            <BrandLogo platform={requireSuperAdmin} />
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#254638] text-[#F5EBDD]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-semibold text-[#292724]">
            {areaName} Login
          </h1>
          <p className="mt-1.5 text-sm text-[#6C655B]">
            Sign in with your authorized staff account. Roles are verified securely by the database.
          </p>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#B91C1C]/30 bg-[#B91C1C]/8 p-3 text-xs font-medium text-[#991B1B]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="staff-email" className="mb-1 block text-xs font-semibold text-[#542D26]">
                Email
              </label>
              <input
                id="staff-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@restaurant.com"
                className="w-full rounded-lg border border-[#542D26]/20 bg-[#F5EBDD]/60 px-3.5 py-2.5 text-sm text-[#292724] focus:border-[#254638] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="staff-password" className="mb-1 block text-xs font-semibold text-[#542D26]">
                Password
              </label>
              <input
                id="staff-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-lg border border-[#542D26]/20 bg-[#F5EBDD]/60 px-3.5 py-2.5 text-sm text-[#292724] focus:border-[#254638] focus:outline-none"
              />
            </div>

            <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Signing In...' : 'Sign In'}
            </Button>
          </form>

          <Link
            to="/"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#6C655B] hover:text-[#254638]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Customer Website
          </Link>
        </Card>
      </div>
    );
  }

  // Wait for restaurant data to resolve on restaurant-scoped routes (unless Super Admin)
  if (!requireSuperAdmin && !isSuperAdmin && storeLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5EBDD] text-[#292724]">
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#542D26]">
          <Loader2 className="h-5 w-5 animate-spin text-[#254638]" />
          Loading restaurant access...
        </div>
      </div>
    );
  }

  // Require a valid non-null restaurantId for non-Super-Admin restaurant dashboards
  if (!requireSuperAdmin && !isSuperAdmin && !restaurantId) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5EBDD] px-4 py-12 text-[#292724]">
        <Card className="w-full max-w-md p-7 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#B91C1C]/10 text-[#B91C1C]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-semibold text-[#292724]">
            Access Denied
          </h1>
          <p className="mt-2 text-sm text-[#6C655B]">
            Restaurant information could not be resolved right now. Please try again later.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button variant="primary" size="sm" onClick={signOut}>
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
            <Link to="/">
              <Button variant="outline" size="sm">Back to Home</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  // Signed in, verify role strictly
  const allowed = requireSuperAdmin
    ? isSuperAdmin
    : hasStaffRole(allowedRoles, restaurantId);

  if (!allowed) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5EBDD] px-4 py-12 text-[#292724]">
        <Card className="w-full max-w-md p-7 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#B91C1C]/10 text-[#B91C1C]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-semibold text-[#292724]">
            Access Denied
          </h1>
          <p className="mt-2 text-sm text-[#6C655B]">
            Your account (<strong>{user.email}</strong>) does not have permission to access {areaName}.
          </p>
          <p className="mt-2 text-xs text-[#6C655B]">
            Staff roles must be assigned by the restaurant owner or platform administrator in Supabase.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button variant="primary" size="sm" onClick={signOut}>
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
            <Link to="/">
              <Button variant="outline" size="sm">Back to Home</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return children;
}
