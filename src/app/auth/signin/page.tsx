'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth, UserRole } from '@/context/AuthContext';
import {
  ShieldCheck,
  Lock,
  Mail,
  ArrowRight,
  User,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Building2,
  Wrench,
  Sparkles,
} from 'lucide-react';

function SignInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get('redirect');

  const { login, loginAs } = useAuth();

  const [selectedRole, setSelectedRole] = useState<UserRole>('ADMIN');
  const [email, setEmail] = useState('admin@curaquip.com');
  const [password, setPassword] = useState('admin2026@secure');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleRoleSelect = (role: UserRole) => {
    setSelectedRole(role);
    setErrorMessage('');
    if (role === 'ADMIN') {
      setEmail('admin@curaquip.com');
      setPassword('admin2026@secure');
    } else if (role === 'STAFF') {
      setEmail('staff@curaquip.com');
      setPassword('tech2026@secure');
    } else {
      setEmail('aarav.malhotra@example.com');
      setPassword('patient2026@care');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email.trim()) {
      setErrorMessage('Please enter your email address.');
      return;
    }

    setLoading(true);
    try {
      const result = await login(email, password, selectedRole);
      if (!result.success) {
        setErrorMessage(result.error || 'Unable to complete sign in. Please verify your credentials.');
        return;
      }
      // Redirect based on role or explicit redirect param
      if (redirectUrl) {
        router.push(redirectUrl);
      } else if (selectedRole === 'ADMIN') {
        router.push('/admin');
      } else if (selectedRole === 'STAFF') {
        router.push('/admin/repairs');
      } else {
        router.push('/account');
      }
    } catch {
      setErrorMessage('Unable to complete sign in. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAdminLogin = async () => {
    setLoading(true);
    await loginAs('ADMIN');
    router.push('/admin');
  };

  const handleQuickCustomerLogin = async () => {
    setLoading(true);
    await loginAs('CUSTOMER');
    router.push(redirectUrl || '/account');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 text-slate-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      {/* Top Header Navigation */}
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between py-2">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-2xl bg-teal-500 text-slate-950 flex items-center justify-center font-black text-base shadow-lg shadow-teal-500/20 group-hover:bg-teal-400 transition-colors">
            CQ
          </div>
          <div>
            <div className="font-black text-lg text-white tracking-tight leading-none">CuraQuip</div>
            <div className="text-[10px] font-bold tracking-wider text-teal-400 uppercase mt-0.5">
              Medical Systems
            </div>
          </div>
        </Link>

        <Link
          href="/"
          className="text-xs font-bold text-slate-400 hover:text-white px-3 py-1.5 rounded-xl border border-slate-800 hover:border-slate-700 bg-slate-900/50 transition-colors"
        >
          ← Return to Storefront
        </Link>
      </div>

      {/* Center Auth Card */}
      <div className="max-w-md w-full mx-auto my-8">
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-teal-500/10 text-teal-400 border border-teal-500/20">
              <ShieldCheck className="w-4 h-4 text-teal-400" />
              <span>Secure Biomedical Access Portal</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Sign In to Your Account
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Access administrative controls, orders, rentals, and equipment repair tickets
            </p>
          </div>

          {/* Quick Demo Fillers Bar */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center">
              Quick 1-Click Access
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                id="quick-admin-login-btn"
                onClick={handleQuickAdminLogin}
                className="py-2.5 px-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-teal-500/10"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin Console</span>
              </button>
              <button
                type="button"
                id="quick-customer-login-btn"
                onClick={handleQuickCustomerLogin}
                className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-2 border border-slate-700 transition-colors"
              >
                <User className="w-3.5 h-3.5 text-teal-400" />
                <span>Customer Care</span>
              </button>
            </div>
          </div>

          {/* Role Tabs */}
          <div className="border-t border-slate-800 pt-4">
            <div className="flex bg-slate-950 p-1 rounded-2xl border border-slate-800 text-xs font-bold">
              <button
                type="button"
                onClick={() => handleRoleSelect('ADMIN')}
                className={`flex-1 py-2 rounded-xl transition-colors flex items-center justify-center gap-1.5 ${
                  selectedRole === 'ADMIN'
                    ? 'bg-teal-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Admin
              </button>
              <button
                type="button"
                onClick={() => handleRoleSelect('CUSTOMER')}
                className={`flex-1 py-2 rounded-xl transition-colors flex items-center justify-center gap-1.5 ${
                  selectedRole === 'CUSTOMER'
                    ? 'bg-teal-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <User className="w-3.5 h-3.5" /> Customer
              </button>
              <button
                type="button"
                onClick={() => handleRoleSelect('STAFF')}
                className={`flex-1 py-2 rounded-xl transition-colors flex items-center justify-center gap-1.5 ${
                  selectedRole === 'STAFF'
                    ? 'bg-teal-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" /> Technician
              </button>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  id="signin-email-input"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@curaquip.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-500 focus:outline-none text-white text-xs transition-colors"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-300">Password</label>
                <button
                  type="button"
                  onClick={() => alert('Demo password reset link simulated to ' + email)}
                  className="text-[11px] text-teal-400 hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="signin-password-input"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-500 focus:outline-none text-white text-xs transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-700 text-teal-500 focus:ring-teal-500 bg-slate-950"
                />
                <span>Remember this device</span>
              </label>
              <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" /> 256-bit SSL
              </span>
            </div>

            <button
              type="submit"
              id="signin-submit-btn"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-teal-500/20"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>
                    Sign In as {selectedRole === 'ADMIN' ? 'Administrator' : selectedRole === 'STAFF' ? 'Technician' : 'Customer'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Switch to Sign Up */}
          <div className="border-t border-slate-800 pt-4 text-center text-xs text-slate-400">
            Need a new medical customer or clinic account?{' '}
            <Link
              href="/auth/signup"
              className="font-bold text-teal-400 hover:underline"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>

      {/* Footer Credentials Info */}
      <div className="max-w-md w-full mx-auto text-center text-[11px] text-slate-500 pb-2">
        <p>
          CuraQuip Medical Systems • ISO 13485 Biomedical Compliance • HIPAA Encrypted Session
        </p>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 flex items-center justify-center text-teal-400 font-bold text-sm">
          Loading authentication portal...
        </div>
      }
    >
      <SignInContent />
    </Suspense>
  );
}
