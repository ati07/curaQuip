'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Customer, ShippingAddress } from '@/types';
import { INITIAL_CUSTOMERS } from '@/data/mockData';
import { useToast } from './ToastContext';

export type UserRole = 'CUSTOMER' | 'ADMIN' | 'STAFF';

export interface UserSession {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatar?: string;
}

interface AuthContextType {
  user: UserSession | null;
  customerProfile: Customer | null;
  role: UserRole;
  loginAs: (role: UserRole, email?: string) => void;
  login: (email: string, password?: string, role?: UserRole) => Promise<{ success: boolean; error?: string }>;
  signup: (details: {
    name: string;
    email: string;
    phone: string;
    password?: string;
    role?: UserRole;
    organization?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  updateProfile: (updated: Partial<Customer>) => void;
  addAddress: (address: ShippingAddress) => void;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

const DEFAULT_USER: UserSession = {
  id: 'cust-1',
  name: 'Aarav Malhotra',
  email: 'aarav.malhotra@example.com',
  phone: '+91 98201 45892',
  role: 'CUSTOMER',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(() => {
    if (typeof window === 'undefined') return DEFAULT_USER;
    try {
      const savedUser = localStorage.getItem('curaquip_auth_user');
      if (savedUser) {
        return JSON.parse(savedUser);
      }
    } catch {
      // ignore
    }
    return DEFAULT_USER;
  });
  const [customerProfile, setCustomerProfile] = useState<Customer | null>(INITIAL_CUSTOMERS[0]);
  const { showToast } = useToast();

  const loginAs = (role: UserRole, email?: string) => {
    let sessionUser: UserSession;
    if (role === 'ADMIN') {
      sessionUser = {
        id: 'admin-01',
        name: 'Dr. Alok Verma',
        email: email || 'admin@curaquip.com',
        phone: '+91 98000 12345',
        role: 'ADMIN',
        avatar: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=200&q=80',
      };
      showToast('Switched session to Administrator', 'success');
    } else if (role === 'STAFF') {
      sessionUser = {
        id: 'staff-01',
        name: 'Rajesh Sunder (Biomedical Lead)',
        email: email || 'staff@curaquip.com',
        phone: '+91 98000 54321',
        role: 'STAFF',
        avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=200&q=80',
      };
      showToast('Switched session to Staff / Logistics', 'info');
    } else {
      sessionUser = {
        id: 'cust-1',
        name: 'Aarav Malhotra',
        email: email || 'aarav.malhotra@example.com',
        phone: '+91 98201 45892',
        role: 'CUSTOMER',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
      };
      showToast('Logged in as Customer (Aarav Malhotra)', 'success');
    }

    setUser(sessionUser);
    try {
      localStorage.setItem('curaquip_auth_user', JSON.stringify(sessionUser));
    } catch {
      // ignore
    }
  };

  const login = async (
    email: string,
    _password?: string,
    requestedRole?: UserRole
  ): Promise<{ success: boolean; error?: string }> => {
    const trimmedEmail = email.trim().toLowerCase();
    let determinedRole: UserRole = requestedRole || 'CUSTOMER';
    if (trimmedEmail.includes('admin') || requestedRole === 'ADMIN') {
      determinedRole = 'ADMIN';
    } else if (trimmedEmail.includes('staff') || trimmedEmail.includes('tech') || requestedRole === 'STAFF') {
      determinedRole = 'STAFF';
    }

    loginAs(determinedRole, email);
    return { success: true };
  };

  const signup = async (details: {
    name: string;
    email: string;
    phone: string;
    password?: string;
    role?: UserRole;
    organization?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    const determinedRole = details.role || (details.email.toLowerCase().includes('admin') ? 'ADMIN' : 'CUSTOMER');
    const newUser: UserSession = {
      id: `user-${Date.now()}`,
      name: details.name,
      email: details.email,
      phone: details.phone,
      role: determinedRole,
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    };
    setUser(newUser);
    try {
      localStorage.setItem('curaquip_auth_user', JSON.stringify(newUser));
    } catch {
      // ignore
    }
    showToast(`Account created! Welcome, ${details.name}`, 'success');
    return { success: true };
  };

  const logout = () => {
    setUser(null);
    try {
      localStorage.removeItem('curaquip_auth_user');
    } catch {
      // ignore
    }
    showToast('Logged out of session', 'info');
  };

  const updateProfile = (updated: Partial<Customer>) => {
    if (!customerProfile) return;
    const merged = { ...customerProfile, ...updated };
    setCustomerProfile(merged);
    if (user && user.role === 'CUSTOMER') {
      const updatedUser: UserSession = {
        ...user,
        name: merged.name || user.name,
        email: merged.email || user.email,
        phone: merged.phone || user.phone,
      };
      setUser(updatedUser);
      localStorage.setItem('curaquip_auth_user', JSON.stringify(updatedUser));
    }
    showToast('Profile updated successfully', 'success');
  };

  const addAddress = (address: ShippingAddress) => {
    if (!customerProfile) return;
    const addresses = [...customerProfile.addresses, address];
    updateProfile({ addresses });
    showToast('Delivery address saved to profile', 'success');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        customerProfile,
        role: user?.role || 'CUSTOMER',
        loginAs,
        login,
        signup,
        logout,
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
