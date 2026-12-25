import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [memberships, setMemberships] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [authError, setAuthError] = useState('');

  const loadUserAccess = useCallback(async (activeSession) => {
    if (!isSupabaseConfigured || !supabase || !activeSession?.user) {
      setProfile(null);
      setMemberships([]);
      setLoading(false);
      return;
    }

    try {
      const userId = activeSession.user.id;
      const [profRes, staffRes] = await Promise.all([
        supabase
          .from('foodcraft_profiles')
          .select('id, full_name, phone, is_super_admin')
          .eq('id', userId)
          .maybeSingle(),
        supabase
          .from('foodcraft_staff')
          .select('id, restaurant_id, name, role, status')
          .eq('user_id', userId)
          .eq('status', 'active'),
      ]);

      setProfile(profRes.error ? null : profRes.data);
      setMemberships(staffRes.error ? [] : staffRes.data || []);
    } catch {
      setProfile(null);
      setMemberships([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return undefined;
    }

    supabase.auth.getSession().then(({ data }) => {
      const initial = data?.session || null;
      setSession(initial);
      loadUserAccess(initial);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setLoading(true);
      loadUserAccess(nextSession);
    });

    return () => {
      listener?.subscription?.unsubscribe();
    };
  }, [loadUserAccess]);

  const signIn = async (email, password) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase Auth is not configured.');
    }
    setAuthError('');
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      setAuthError(error.message);
      throw error;
    }
    return data;
  };

  const signOut = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setMemberships([]);
  };

  const isSuperAdmin = Boolean(profile?.is_super_admin);

  const hasStaffRole = (allowedRoles, restaurantId = null) => {
    if (isSuperAdmin) return true;
    return memberships.some(
      (m) =>
        m.status === 'active' &&
        allowedRoles.includes(m.role) &&
        (!restaurantId || m.restaurant_id === restaurantId)
    );
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user || null,
        profile,
        memberships,
        isSuperAdmin,
        hasStaffRole,
        loading,
        authError,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
