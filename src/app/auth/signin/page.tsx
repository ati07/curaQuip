'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  ShieldCheck,
  Lock,
  Mail,
  Phone,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  MessageSquare,
  RefreshCw,
} from 'lucide-react';

type Tab = 'otp' | 'email';
type OtpStep = 'phone' | 'code';

function SignInContent() {
  const searchParams = useSearchParams();
  const rawRedirect = searchParams.get('redirect');
  const redirectUrl =
    rawRedirect && rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : null;

  const { login, sendOtp, loginWithOtp } = useAuth();

  const [tab, setTab] = useState<Tab>('otp');

  // OTP tab state
  const [otpStep, setOtpStep] = useState<OtpStep>('phone');
  const [otpPhone, setOtpPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpCountdown, setOtpCountdown] = useState(0);

  // Email tab state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  function startCountdown() {
    setOtpCountdown(30);
    const t = setInterval(() => {
      setOtpCountdown((n) => {
        if (n <= 1) { clearInterval(t); return 0; }
        return n - 1;
      });
    }, 1000);
  }

  function afterLogin(role: string | undefined) {
    let destination = '/account';
    if (redirectUrl) destination = redirectUrl;
    else if (role === 'ADMIN') destination = '/admin';
    else if (role === 'STAFF') destination = '/admin/repairs';
    window.location.assign(destination);
  }

  // ---- OTP flow ----

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (!otpPhone.trim()) { setErrorMessage('Enter your mobile number.'); return; }
    setLoading(true);
    const result = await sendOtp(otpPhone.trim());
    setLoading(false);
    if (!result.success) { setErrorMessage(result.error || 'Failed to send OTP.'); return; }
    setOtpStep('code');
    startCountdown();
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (!otpCode.trim()) { setErrorMessage('Enter the OTP you received.'); return; }
    setLoading(true);
    const result = await loginWithOtp(otpPhone.trim(), otpCode.trim());
    setLoading(false);
    if (!result.success) { setErrorMessage(result.error || 'OTP verification failed.'); return; }
    if (result.newUser) {
      // No account with this phone — redirect to sign-up with phone pre-filled.
      window.location.assign(`/auth/signup?phone=${encodeURIComponent(otpPhone.trim())}&verified=1`);
      return;
    }
    afterLogin(result.role);
  };

  const handleResendOtp = async () => {
    if (otpCountdown > 0) return;
    setErrorMessage('');
    setOtpCode('');
    setLoading(true);
    const result = await sendOtp(otpPhone.trim());
    setLoading(false);
    if (!result.success) { setErrorMessage(result.error || 'Failed to resend OTP.'); return; }
    startCountdown();
  };

  // ---- Email/password flow ----

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (!email.trim() || !password) { setErrorMessage('Please enter your email and password.'); return; }
    setLoading(true);
    const result = await login(email.trim(), password);
    setLoading(false);
    if (!result.success) { setErrorMessage(result.error || 'Unable to sign in. Please verify your credentials.'); return; }
    afterLogin(result.role);
  };

  function switchTab(t: Tab) {
    setTab(t);
    setErrorMessage('');
    setOtpStep('phone');
    setOtpCode('');
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 text-slate-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between py-2">
        <Link href="/" aria-label="Zimedcare — home">
          <Image src="/white-logo.png" alt="Zimedcare" width={310} height={84} className="h-10 w-auto" priority />
        </Link>
        <Link
          href="/"
          className="text-xs font-bold text-slate-400 hover:text-white px-3 py-1.5 rounded-xl border border-slate-800 hover:border-slate-700 bg-slate-900/50 transition-colors"
        >
          ← Return to Storefront
        </Link>
      </div>

      {/* Card */}
      <div className="max-w-md w-full mx-auto my-8">
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-teal-500/10 text-teal-400 border border-teal-500/20">
              <ShieldCheck className="w-4 h-4" />
              <span>Secure Account Access</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Sign In</h1>
            <p className="text-xs text-slate-400">Access your orders, rentals, and repair tickets</p>
          </div>

          {/* Tabs */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-950/60 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => switchTab('otp')}
              className={`py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                tab === 'otp'
                  ? 'bg-teal-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" /> Sign in with OTP
            </button>
            <button
              type="button"
              onClick={() => switchTab('email')}
              className={`py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                tab === 'email'
                  ? 'bg-teal-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Mail className="w-3.5 h-3.5" /> Email & Password
            </button>
          </div>

          {/* Error */}
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* OTP Tab */}
          {tab === 'otp' && (
            <>
              {otpStep === 'phone' ? (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">Mobile Number</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="tel"
                        required
                        autoComplete="tel"
                        value={otpPhone}
                        onChange={(e) => setOtpPhone(e.target.value)}
                        placeholder="Enter 10-digit mobile number"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-500 focus:outline-none text-white text-xs transition-colors"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-teal-500/20"
                  >
                    {loading ? (
                      <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <><span>Send OTP</span><ArrowRight className="w-4 h-4" /></>
                    )}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <p className="text-xs text-slate-400 text-center">
                    OTP sent to <span className="font-bold text-slate-200">{otpPhone}</span>.{' '}
                    <button type="button" onClick={() => { setOtpStep('phone'); setErrorMessage(''); }} className="text-teal-400 hover:underline">
                      Change
                    </button>
                  </p>
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">Enter OTP</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      required
                      autoFocus
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="6-digit OTP"
                      className="w-full text-center tracking-widest text-lg font-bold py-3 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-500 focus:outline-none text-white transition-colors"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-teal-500/20"
                  >
                    {loading ? (
                      <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <><span>Verify & Sign In</span><ArrowRight className="w-4 h-4" /></>
                    )}
                  </button>
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={otpCountdown > 0 || loading}
                      className="text-xs text-teal-400 hover:underline disabled:text-slate-600 disabled:no-underline flex items-center gap-1 mx-auto"
                    >
                      <RefreshCw className="w-3 h-3" />
                      {otpCountdown > 0 ? `Resend in ${otpCountdown}s` : 'Resend OTP'}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}

          {/* Email Tab */}
          {tab === 'email' && (
            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@email.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-500 focus:outline-none text-white text-xs transition-colors"
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-300">Password</label>
                  <Link href="/auth/forgot-password" className="text-[11px] text-teal-400 hover:underline">
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-500 focus:outline-none text-white text-xs transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-teal-500/20"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <><span>Sign In</span><ArrowRight className="w-4 h-4" /></>
                )}
              </button>
            </form>
          )}

          <div className="border-t border-slate-800 pt-4 text-center text-xs text-slate-400">
            Need an account?{' '}
            <Link href="/auth/signup" className="font-bold text-teal-400 hover:underline">
              Create Account
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-md w-full mx-auto text-center text-[11px] text-slate-500 pb-2">
        <p>Zimedcare Medical Systems • Sales · Rental · Repair</p>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 flex items-center justify-center text-teal-400 font-bold text-sm">
          Loading…
        </div>
      }
    >
      <SignInContent />
    </Suspense>
  );
}
