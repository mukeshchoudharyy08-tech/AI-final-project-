import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, notificationsApi } from '../services/api';
import { realtimeClient } from '../services/realtime';
import type { UserProfile } from '../types';
import { useTheme } from './ThemeContext';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  unreadNotifications: number;
  setUnreadNotifications: React.Dispatch<React.SetStateAction<number>>;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const { setTheme } = useTheme();

  const refreshUser = useCallback(async () => {
    try {
      const me = await authApi.me();
      setUser(me);
      if (me?.theme_preference) {
        setTheme(me.theme_preference);
      }
      if (me) {
        realtimeClient.connect();
        try {
          const notifRes = await notificationsApi.list();
          setUnreadNotifications(notifRes.unread_count);
        } catch {
          // ignore
        }
      } else {
        realtimeClient.disconnect();
        setUnreadNotifications(0);
      }
    } finally {
      setLoading(false);
    }
  }, [setTheme]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const unsub = realtimeClient.on('notification:new', () => {
      setUnreadNotifications((c) => c + 1);
    });
    return unsub;
  }, []);

  const logout = async () => {
    await authApi.logout();
    realtimeClient.disconnect();
    setUser(null);
    setUnreadNotifications(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        unreadNotifications,
        setUnreadNotifications,
        refreshUser,
        setUser,
        logout,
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
