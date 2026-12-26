'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { onUnauthorized } from '@/lib/http';
import type { Permission } from '@/lib/contract';
import type { SessionUser } from '@/types/api';

interface AuthState {
  user: SessionUser | null;
  loading: boolean;
  /** Stores the profile returned by a successful sign-in (the session itself is an HttpOnly cookie). */
  signedIn: (user: SessionUser) => void;
  logout: () => Promise<void>;
  can: (permission: Permission) => boolean;
}

const AuthContext = createContext<AuthState | null>(null);

/** Restores the session from the cookie via /auth/me; no credentials are kept in browser storage. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    api.auth
      .me(controller.signal)
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => onUnauthorized(() => setUser(null)), []);

  const signedIn = useCallback(
    (profile: SessionUser) => {
      setUser(profile);
      router.push('/dashboard');
    },
    [router]
  );

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } finally {
      setUser(null);
      router.push('/');
    }
  }, [router]);

  const can = useCallback((permission: Permission) => Boolean(user?.permissions.includes(permission)), [user]);

  const value = useMemo(() => ({ user, loading, signedIn, logout, can }), [user, loading, signedIn, logout, can]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
