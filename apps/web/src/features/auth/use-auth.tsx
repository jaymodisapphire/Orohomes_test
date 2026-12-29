import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import type { Role } from '@oro/shared';
import { apiRequest, setAccessToken } from '@/lib/api-client';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  roles: Role[];
  ownerProfileId: string | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    accountType: 'user' | 'owner';
    businessName?: string;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  demoSignIn: (role: 'user' | 'owner' | 'admin') => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEMO_USERS: Record<'user' | 'owner' | 'admin', AuthUser> = {
  user: {
    id: 'demo-student-1',
    fullName: 'Aarav Mehta',
    email: 'student1@orohome.in',
    phone: '+919825000031',
    roles: ['user'],
    ownerProfileId: null,
  },
  owner: {
    id: 'demo-owner-1',
    fullName: 'Rajesh Patel',
    email: 'owner1@orohome.in',
    phone: '+919825000011',
    roles: ['owner'],
    ownerProfileId: 'demo-op-1',
  },
  admin: {
    id: 'demo-admin-1',
    fullName: 'Neha Shah (Ops)',
    email: 'ops@orohome.in',
    phone: '+919825000002',
    roles: ['admin'],
    ownerProfileId: null,
  },
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiRequest<{ user: AuthUser; accessToken: string }>('/auth/login', {
      method: 'POST',
      body: { email, password, platform: 'web' },
    });
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      phone: string;
      password: string;
      accountType: 'user' | 'owner';
      businessName?: string;
    }) => {
      const data = await apiRequest<{ user: AuthUser; accessToken: string }>('/auth/register', {
        method: 'POST',
        body: { ...payload, platform: 'web' },
      });
      setAccessToken(data.accessToken);
      setUser(data.user);
      return data.user;
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // ignore offline logout
    }
    setAccessToken(null);
    setUser(null);
  }, []);

  const demoSignIn = useCallback((role: 'user' | 'owner' | 'admin') => {
    setUser(DEMO_USERS[role]);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, register, logout, demoSignIn }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
