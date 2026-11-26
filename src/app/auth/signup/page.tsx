'use client';

import React, { useState, Suspense, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  Lock,
  Mail,
  ArrowRight,
  User,
  Phone,
  Building2,
  AlertCircle,
  Eye,
  EyeOff,
  HeartPulse,
  CheckCircle2,
  MessageSquare,
  RefreshCw,
} from 'lucide-react';

type Step = 'phone' | 'otp' | 'details';

function SignUpContent() {
  const searchParams = useSearchParams();
  const { sendOtp, signup } = useAuth();

  const [step, setStep] = useState<Step>('phone');

  // Step 1 — phone
  const [phone, setPhone] = useState('');
  const [otpCountdown, setOtpCountdown] = useState(0);

  // Step 2 — OTP
  const [otpCode, setOtpCode] = useState('');

  // Step 3 — details
  const [accountType, setAccountType] = useState<'individual' | 'hospital'>('individual');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [registered, setRegistered] = useState(false);

  // Pre-fill phone + skip to details when redirected from OTP sign-in
  useEffect(() => {
    const prePhone = searchParams.get('phone');
    const verified = searchParams.get('verified');
    if (prePhone && verified === '1') {
      setPhone(decodeURIComponent(prePhone));
      setStep('details');
    }
  }, [searchParams]);

  function startCountdown() {
    setOtpCountdown(30);
    const t = setInterval(() => {
      setOtpCountdown((n) => { if (n <= 1) { clearInterval(t); return 0; } return n - 1; });
    }, 1000);
  }

  // Step 1: send OTP
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (!phone.trim()) { setErrorMessage('Enter your mobile number.'); return; }
    setLoading(true);
    const result = await sendOtp(phone.trim());
    setLoading(false);
    if (!result.success) { setErrorMessage(result.error || 'Failed to send OTP.'); return; }
    setStep('otp');
    startCountdown();
  };

  const handleResendOtp = async () => {
    if (otpCountdown > 0) return;
    setErrorMessage('');
    setOtpCode('');
    setLoading(true);
    const result = await sendOtp(phone.trim());
    setLoading(false);
    if (!result.success) { setErrorMessage(result.error || 'Failed to resend OTP.'); return; }
    startCountdown();
  };

  // Step 2: verify OTP via the same verify-otp endpoint
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (!otpCode.trim()) { setErrorMessage('Enter the OTP you received.'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim(), code: otpCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) { setErrorMessage(data.error || 'OTP verification failed.'); setLoading(false); return; }
      if (!data.newUser) {
        // Account already exists — sign them in and redirect.
        window.location.assign('/account');
        return;
      }
      setStep('details');
    } catch {
      setErrorMessage('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Step 3: create account
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (!name.trim()) { setErrorMessage('Please enter your full name.'); return; }
    if (password.length < 8) { setErrorMessage('Password must be at least 8 characters.'); return; }
    if (password !== confirmPassword) { setErrorMessage('Passwords do not match.'); return; }
    if (!agreedTerms) { setErrorMessage('Please accept the terms and privacy policy.'); return; }

    setLoading(true);
    const result = await signup({
      name: name.trim(),
      email: email.trim() || undefined,
      phone: phone.trim(),
      password,
      organization: accountType === 'hospital' ? organization.trim() : undefined,
    });
    setLoading(false);
    if (!result.success) { setErrorMessage(result.error || 'Registration failed. Please try again.'); return; }
    setRegistered(true);
  };

  if (registered) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 text-slate-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8">
        <div className="max-w-7xl w-full mx-auto flex items-center justify-between py-2">
          <Link href="/"><Image src="/white-logo.png" alt="Zimedcare" width={310} height={84} className="h-10 w-auto" priority /></Link>
        </div>
        <div className="max-w-lg w-full mx-auto my-8">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl space-y-5 text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-teal-500/10 border border-teal-500/20 mx-auto">
              <CheckCircle2 className="w-7 h-7 text-teal-400" />
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight">Account Created!</h1>
            <p className="text-sm text-slate-400">
              Welcome to Zimedcare. Your account is ready — start browsing equipment or track your orders.
            </p>
            <button
              type="button"
              onClick={() => window.location.assign('/account')}
              className="w-full py-3 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-teal-500/20"
            >
              <span>Go to My Account</span><ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="max-w-md w-full mx-auto text-center text-[11px] text-slate-500 pb-2">
          <p>Zimedcare Medical Systems • Sales · Rental · Repair</p>
        </div>
      </div>
    );
  }

  // Step indicator
  const steps: { key: Step; label: string }[] = [
    { key: 'phone', label: 'Mobile' },
    { key: 'otp', label: 'Verify' },
    { key: 'details', label: 'Details' },
  ];
  const stepIndex = steps.findIndex((s) => s.key === step);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 text-slate-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between py-2">
        <Link href="/" aria-label="Zimedcare — home">
          <Image src="/white-logo.png" alt="Zimedcare" width={310} height={84} className="h-10 w-auto" priority />
        </Link>
        <Link
          href="/auth/signin"
          className="text-xs font-bold text-slate-400 hover:text-white px-3 py-1.5 rounded-xl border border-slate-800 hover:border-slate-700 bg-slate-900/50 transition-colors"
        >
          Sign In Instead →
        </Link>
      </div>

      {/* Card */}
      <div className="max-w-lg w-full mx-auto my-8">
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-teal-500/10 text-teal-400 border border-teal-500/20">
              <HeartPulse className="w-4 h-4" />
              <span>Patient & Clinical Care Registration</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Create Account</h1>
          </div>

          {/* Step progress */}
          <div className="flex items-center gap-2">
            {steps.map((s, i) => (
              <React.Fragment key={s.key}>
                <div className="flex items-center gap-1.5">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black transition-all ${
                    i < stepIndex ? 'bg-teal-500 text-slate-950' :
                    i === stepIndex ? 'bg-teal-500/20 border-2 border-teal-500 text-teal-400' :
                    'bg-slate-800 text-slate-500'
                  }`}>
                    {i < stepIndex ? '✓' : i + 1}
                  </div>
                  <span className={`text-xs font-bold ${i === stepIndex ? 'text-teal-400' : 'text-slate-500'}`}>{s.label}</span>
                </div>
                {i < steps.length - 1 && <div className={`flex-1 h-px ${i < stepIndex ? 'bg-teal-500' : 'bg-slate-800'}`} />}
              </React.Fragment>
            ))}
          </div>

          {/* Error */}
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" /><span>{errorMessage}</span>
            </div>
          )}

          {/* Step 1 — Phone */}
          {step === 'phone' && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">Mobile Number</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="tel"
                    required
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-500 focus:outline-none text-white text-xs transition-colors"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">We&apos;ll send a 6-digit OTP to verify your number.</p>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-teal-500/20"
              >
                {loading ? <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" /> : <><MessageSquare className="w-4 h-4" /><span>Send OTP</span></>}
              </button>
            </form>
          )}

          {/* Step 2 — OTP */}
          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <p className="text-xs text-slate-400 text-center">
                OTP sent to <span className="font-bold text-slate-200">{phone}</span>.{' '}
                <button type="button" onClick={() => { setStep('phone'); setErrorMessage(''); }} className="text-teal-400 hover:underline">Change</button>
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
                {loading ? <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" /> : <><span>Verify Number</span><ArrowRight className="w-4 h-4" /></>}
              </button>
              <div className="text-center">
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={otpCountdown > 0 || loading}
                  className="text-xs text-teal-400 hover:underline disabled:text-slate-600 flex items-center gap-1 mx-auto"
                >
                  <RefreshCw className="w-3 h-3" />
                  {otpCountdown > 0 ? `Resend in ${otpCountdown}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}

          {/* Step 3 — Details */}
          {step === 'details' && (
            <form onSubmit={handleSignUp} className="space-y-4">
              <div className="p-2.5 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-teal-400" />
                <span>Phone <span className="font-bold">{phone}</span> verified. Complete your profile below.</span>
              </div>

              {/* Account Type */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2">Account Type</label>
                <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                  {(['individual', 'hospital'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setAccountType(t)}
                      className={`py-2 px-2 rounded-xl border transition-all text-center ${
                        accountType === t
                          ? 'bg-teal-500 text-slate-950 border-teal-400 shadow-md'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                      }`}
                    >
                      {t === 'individual' ? 'Individual Care' : 'Hospital / Clinic'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">Full Name / Doctor Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Dr. Priya Sharma"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-500 focus:outline-none text-white text-xs transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Email <span className="font-normal text-slate-500">(optional — for receipts)</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@email.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-500 focus:outline-none text-white text-xs transition-colors"
                  />
                </div>
              </div>

              {accountType === 'hospital' && (
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">Hospital / Nursing Home Name</label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="e.g. City Multi-Specialty Hospital"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-500 focus:outline-none text-white text-xs transition-colors"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min. 8 characters"
                      className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-500 focus:outline-none text-white text-xs transition-colors"
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">Confirm Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-type password"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-500 focus:outline-none text-white text-xs transition-colors"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-1">
                <label className="flex items-start gap-2 cursor-pointer select-none text-xs text-slate-400">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                    className="mt-0.5 rounded border-slate-700 text-teal-500 focus:ring-teal-500 bg-slate-950"
                  />
                  <span>
                    I agree to the{' '}
                    <Link href="/terms" className="text-teal-400 hover:underline">rental terms</Link>{' '}and{' '}
                    <Link href="/privacy" className="text-teal-400 hover:underline">privacy policy</Link>.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-teal-500/20"
              >
                {loading ? <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" /> : <><span>Create Account</span><ArrowRight className="w-4 h-4" /></>}
              </button>
            </form>
          )}

          <div className="border-t border-slate-800 pt-4 text-center text-xs text-slate-400">
            Already have an account?{' '}
            <Link href="/auth/signin" className="font-bold text-teal-400 hover:underline">Sign In Here</Link>
          </div>
        </div>
      </div>

      <div className="max-w-md w-full mx-auto text-center text-[11px] text-slate-500 pb-2">
        <p>Zimedcare Medical Systems • Sales · Rental · Repair</p>
      </div>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950 flex items-center justify-center text-teal-400 font-bold text-sm">Loading…</div>}>
      <SignUpContent />
    </Suspense>
  );
}
