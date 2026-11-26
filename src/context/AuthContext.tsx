'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Customer, ShippingAddress } from '@/types';
import { useToast } from './ToastContext';

export type UserRole = 'CUSTOMER' | 'ADMIN' | 'STAFF';

export interface UserSession {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  emailVerified?: boolean;
  avatar?: string;
}

interface AuthResult {
  success: boolean;
  error?: string;
  role?: UserRole;
  emailVerified?: boolean;
  newUser?: boolean;
  phone?: string;
}

interface AuthContextType {
  user: UserSession | null;
  customerProfile: Customer | null;
  role: UserRole;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthResult>;
  sendOtp: (phone: string) => Promise<AuthResult>;
  loginWithOtp: (phone: string, code: string) => Promise<AuthResult>;
  signup: (details: {
    name: string;
    email?: string;
    phone: string;
    password: string;
    organization?: string;
  }) => Promise<AuthResult>;
  logout: (redirectTo?: string) => Promise<void>;
  resendVerification: () => Promise<AuthResult>;
  updateProfile: (updated: Partial<Customer>) => void;
  addAddress: (address: ShippingAddress) => void;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [customerProfile, setCustomerProfile] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const applySession = useCallback((u: UserSession | null, profile: Customer | null) => {
    setUser(u);
    setCustomerProfile(profile);
  }, []);

  // Restore session from the httpOnly cookie on mount.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        if (active && res.ok) {
          const data = await res.json();
          applySession(data.user, data.profile ?? null);
        }
      } catch {
        // not signed in
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [applySession]);

  const login = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) return { success: false, error: data.error || 'Sign in failed.' };
        applySession(data.user, data.profile ?? null);
        showToast(`Welcome back, ${data.user.name}`, 'success');
        return { success: true, role: data.user.role, emailVerified: data.user.emailVerified };
      } catch {
        return { success: false, error: 'Network error. Please try again.' };
      }
    },
    [applySession, showToast]
  );

  const sendOtp = useCallback(async (phone: string): Promise<AuthResult> => {
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) return { success: false, error: data.error || 'Failed to send OTP.' };
      return { success: true };
    } catch {
      return { success: false, error: 'Network error. Please try again.' };
    }
  }, []);

  const loginWithOtp = useCallback(
    async (phone: string, code: string): Promise<AuthResult> => {
      try {
        const res = await fetch('/api/auth/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone, code }),
        });
        const data = await res.json();
        if (!res.ok) return { success: false, error: data.error || 'OTP verification failed.' };
        if (data.newUser) return { success: true, newUser: true, phone };
        applySession(data.user, data.profile ?? null);
        showToast(`Welcome back, ${data.user.name}`, 'success');
        return { success: true, newUser: false, role: data.user.role };
      } catch {
        return { success: false, error: 'Network error. Please try again.' };
      }
    },
    [applySession, showToast]
  );

  const signup = useCallback(
    async (details: {
      name: string;
      email?: string;
      phone: string;
      password: string;
      organization?: string;
    }): Promise<AuthResult> => {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: details.name,
            email: details.email,
            phone: details.phone,
            password: details.password,
            organization: details.organization,
          }),
        });
        const data = await res.json();
        if (!res.ok) return { success: false, error: data.error || 'Registration failed.' };
        applySession(data.user, data.profile ?? null);
        showToast(`Account created! Welcome, ${data.user.name}`, 'success');
        return { success: true, role: data.user.role, emailVerified: data.user.emailVerified };
      } catch {
        return { success: false, error: 'Network error. Please try again.' };
      }
    },
    [applySession, showToast]
  );

  const logout = useCallback(async (redirectTo: string = '/') => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    applySession(null, null);
    showToast('Logged out of session', 'info');
    // Full-document navigation (not router.push): clearing client state alone
    // leaves proxy-guarded pages (e.g. /admin) rendered. A hard navigation makes
    // the server re-evaluate the now-cleared session cookie so the user actually
    // lands on the target page.
    window.location.assign(redirectTo);
  }, [applySession, showToast]);

  // Re-send the email-verification link to the signed-in user's address.
  const resendVerification = useCallback(async (): Promise<AuthResult> => {
    try {
      const res = await fetch('/api/auth/resend-verification', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, error: data.error || 'Could not send the verification email.' };
      showToast('Verification email sent — check your inbox.', 'success');
      return { success: true };
    } catch {
      return { success: false, error: 'Network error. Please try again.' };
    }
  }, [showToast]);

  // Local-only profile edit (self-service persistence is a Phase 2b follow-up;
  // customer PATCH is admin-scoped). Keeps the account UI responsive.
  const updateProfile = useCallback(
    (updated: Partial<Customer>) => {
      setCustomerProfile((prev) => (prev ? { ...prev, ...updated } : prev));
      setUser((prev) =>
        prev
          ? {
              ...prev,
              name: updated.name ?? prev.name,
              email: updated.email ?? prev.email,
              phone: updated.phone ?? prev.phone,
            }
          : prev
      );
      showToast('Profile updated', 'success');
    },
    [showToast]
  );

  const addAddress = useCallback(
    (address: ShippingAddress) => {
      setCustomerProfile((prev) => (prev ? { ...prev, addresses: [...prev.addresses, address] } : prev));
      showToast('Delivery address saved to profile', 'success');
    },
    [showToast]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        customerProfile,
        role: user?.role || 'CUSTOMER',
        loading,
        login,
        sendOtp,
        loginWithOtp,
        signup,
        logout,
        resendVerification,
        updateProfile,
        addAddress,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'ADMIN' || user?.role === 'STAFF',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
