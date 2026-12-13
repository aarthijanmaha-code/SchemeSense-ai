import React, { createContext, useCallback, useContext, useState } from 'react';
import { apiRequest, setAuthToken } from '../services/api';

export interface UserSession {
  id: string;
  fullName: string;
  email: string;
  role: 'student' | 'admin';
  onboardingCompleted: boolean;
}

interface AuthContextValue {
  user: UserSession | null;
  profile: any | null;
  token: string | null;
  loading: boolean;
  setSession: (token: string, user: UserSession) => Promise<void>;
  refreshProfile: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const refreshProfile = useCallback(async () => {
    try {
      const me = await apiRequest<{ user: UserSession; profile: any }>('/api/auth/me');
      setUser(me.user);
      setProfile(me.profile);
    } catch {
      // Ignore if unauthenticated
    }
  }, []);

  const setSession = useCallback(async (newToken: string, newUser: UserSession) => {
    setLoading(true);
    setAuthToken(newToken);
    setToken(newToken);
    setUser(newUser);
    try {
      const me = await apiRequest<{ user: UserSession; profile: any }>('/api/auth/me');
      setUser(me.user);
      setProfile(me.profile);
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
    setProfile(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, profile, token, loading, setSession, refreshProfile, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
