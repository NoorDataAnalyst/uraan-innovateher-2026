import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { UserPublic, UserRole } from '../types/uraan';

interface RegisterPayload {
  displayName: string;
  email: string;
  password: string;
  role: UserRole;
  language: 'en' | 'ur';
  generalLocation?: string;
  ageConfirmed: boolean;
  privacyConsent: boolean;
  organizationName?: string;
  organizationCity?: string;
  registrationType?: string;
}

interface AuthContextValue {
  user: UserPublic | null;
  token: string | null;
  loading: boolean;
  apiFetch: <T = unknown>(url: string, options?: RequestInit) => Promise<T>;
  login: (email: string, password: string) => Promise<UserPublic>;
  demoLogin: (role: UserRole) => Promise<UserPublic>;
  register: (payload: RegisterPayload) => Promise<UserPublic>;
  logout: () => void;
  quickExit: () => void;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<UserPublic | null>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Token kept strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserPublic | null>(null);
  const [loading, setLoading] = useState(false);
  const lastEscRef = useRef<number>(0);

  const quickExit = useCallback(() => {
    setToken(null);
    setUser(null);
    // Replace history entry so Back button does not immediately return to Uraan
    window.location.replace('https://www.weather.com');
  }, []);

  // Double-tap Escape key anywhere for discreet Quick Exit
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const now = Date.now();
        if (now - lastEscRef.current < 700) {
          quickExit();
        }
        lastEscRef.current = now;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quickExit]);

  // Sync neutral/discreet page title when enabled
  useEffect(() => {
    if (user?.discreetTabTitle) {
      document.title = 'Daily Notes & Study';
    } else {
      document.title = 'Uraan — From Survival to Self-Reliance';
    }
  }, [user?.discreetTabTitle]);

  const apiFetch = useCallback(
    async <T = unknown,>(url: string, options: RequestInit = {}): Promise<T> => {
      const headers = new Headers(options.headers || {});
      if (!headers.has('Content-Type') && options.body) {
        headers.set('Content-Type', 'application/json');
      }
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const res = await fetch(url, { ...options, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
      }
      return data as T;
    },
    [token]
  );

  const login = useCallback(async (email: string, password: string): Promise<UserPublic> => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      setToken(data.token);
      setUser(data.user);
      return data.user as UserPublic;
    } finally {
      setLoading(false);
    }
  }, []);

  const demoLogin = useCallback(async (role: UserRole): Promise<UserPublic> => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/demo-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Demo login failed');
      setToken(data.token);
      setUser(data.user);
      return data.user as UserPublic;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<UserPublic> => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');
      setToken(data.token);
      setUser(data.user);
      return data.user as UserPublic;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    const data = await apiFetch<{ user: UserPublic }>('/api/auth/me');
    setUser(data.user);
  }, [token, apiFetch]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        apiFetch,
        login,
        demoLogin,
        register,
        logout,
        quickExit,
        refreshUser,
        setUser,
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

export function getDashboardHomeForRole(role: UserRole): string {
  switch (role) {
    case 'beneficiary':
      return '/dashboard/beneficiary';
    case 'donor':
      return '/dashboard/donor';
    case 'ngo':
      return '/dashboard/ngo';
    case 'admin':
      return '/dashboard/admin';
  }
}
