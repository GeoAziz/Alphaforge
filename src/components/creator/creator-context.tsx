'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { creatorApi } from '@/lib/creator/api';
import type { CreatorDashboardData, CreatorNotification, CreatorProfile, CreatorStrategy } from '@/lib/creator/types';

export type ToastKind = 'success' | 'info' | 'warn' | 'error';

export interface CreatorToast {
  id: string;
  message: string;
  kind: ToastKind;
}

interface CreatorContextValue {
  dashboard: CreatorDashboardData | null;
  profile: CreatorProfile | null;
  strategies: CreatorStrategy[];
  notifications: CreatorNotification[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  screenCodes: boolean;
  setScreenCodes: (val: boolean) => void;
  theme: 'dark' | 'light';
  setTheme: (val: 'dark' | 'light') => void;
  toasts: CreatorToast[];
  showToast: (message: string, kind?: ToastKind) => void;
  dismissToast: (id: string) => void;
  refresh: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
}

const CreatorContext = createContext<CreatorContextValue | undefined>(undefined);

export function CreatorProvider({ children }: { children: React.ReactNode }) {
  const [dashboard, setDashboard] = useState<CreatorDashboardData | null>(null);
  const [notifications, setNotifications] = useState<CreatorNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [screenCodes, setScreenCodesState] = useState(true);
  const [theme, setThemeState] = useState<'dark' | 'light'>('dark');
  const [toasts, setToasts] = useState<CreatorToast[]>([]);

  useEffect(() => {
    try {
      const savedCodes = localStorage.getItem('af_creator_screencodes');
      if (savedCodes === 'off') setScreenCodesState(false);
      const savedTheme = localStorage.getItem('af_creator_theme');
      if (savedTheme === 'light' || savedTheme === 'dark') setThemeState(savedTheme);
    } catch {
      // ignore storage errors
    }
  }, []);

  const setScreenCodes = useCallback((val: boolean) => {
    setScreenCodesState(val);
    try {
      localStorage.setItem('af_creator_screencodes', val ? 'on' : 'off');
    } catch {
      // ignore
    }
  }, []);

  const setTheme = useCallback((val: 'dark' | 'light') => {
    setThemeState(val);
    try {
      localStorage.setItem('af_creator_theme', val);
    } catch {
      // ignore
    }
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, kind: ToastKind = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, kind }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dash, notifRes] = await Promise.all([
        creatorApi.getDashboard(),
        creatorApi.listNotifications(),
      ]);
      setDashboard(dash);
      setNotifications(notifRes.notifications);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Creator Studio data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const markNotificationRead = useCallback(
    async (id: string) => {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      try {
        await creatorApi.markNotificationRead(id);
      } catch {
        void refresh();
      }
    },
    [refresh]
  );

  const markAllNotificationsRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await Promise.all(unread.map((n) => creatorApi.markNotificationRead(n.id)));
      showToast('All notifications marked as read', 'info');
    } catch {
      void refresh();
    }
  }, [notifications, refresh, showToast]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <CreatorContext.Provider
      value={{
        dashboard,
        profile: dashboard?.profile ?? null,
        strategies: dashboard?.strategies ?? [],
        notifications,
        unreadCount,
        loading,
        error,
        screenCodes,
        setScreenCodes,
        theme,
        setTheme,
        toasts,
        showToast,
        dismissToast,
        refresh,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </CreatorContext.Provider>
  );
}

export function useCreatorContext(): CreatorContextValue {
  const ctx = useContext(CreatorContext);
  if (!ctx) {
    throw new Error('useCreatorContext must be used within a CreatorProvider');
  }
  return ctx;
}
