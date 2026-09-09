'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth, UserRole } from '@/context/AuthContext';
import {
  ShieldCheck,
  Lock,
  Mail,
  ArrowRight,
  User,
  Phone,
  Building2,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  HeartPulse,
} from 'lucide-react';

function SignUpContent() {
  const router = useRouter();
  const { signup } = useAuth();

  const [accountType, setAccountType] = useState<'individual' | 'hospital' | 'admin'>('individual');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleFillDemo = (type: 'patient' | 'hospital' | 'admin') => {
    if (type === 'admin') {
      setAccountType('admin');
      setName('Dr. Sameer Kapoor');
      setEmail('admin.kapoor@curaquip.com');
      setPhone('+91 98333 44556');
      setOrganization('CuraQuip Operations HQ');
      setPassword('adminPass2026!');
      setConfirmPassword('adminPass2026!');
    } else if (type === 'hospital') {
      setAccountType('hospital');
      setName('Dr. Sunita Deshmukh');
      setEmail('procurement@lifecare.org');
      setPhone('+91 98111 22334');
      setOrganization('LifeCare Multi-Speciality Clinic');
      setPassword('clinicPass2026!');
      setConfirmPassword('clinicPass2026!');
    } else {
      setAccountType('individual');
      setName('Pooja Nair');
      setEmail('pooja.nair@example.com');
      setPhone('+91 98450 11223');
      setOrganization('');
      setPassword('securePass2026!');
      setConfirmPassword('securePass2026!');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!name.trim() || !email.trim() || !phone.trim()) {
      setErrorMessage('Please provide your complete contact details.');
      return;
    }

    if (password && confirmPassword && password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please verify.');
      return;
    }

    if (!agreedTerms) {
      setErrorMessage('Please accept the medical equipment rental terms and privacy policy.');
      return;
    }

    setLoading(true);
    try {
      const assignedRole: UserRole = accountType === 'admin' ? 'ADMIN' : 'CUSTOMER';
      await signup({
        name,
        email,
        phone,
        password,
        role: assignedRole,
        organization: accountType === 'hospital' ? organization : undefined,
      });

      if (assignedRole === 'ADMIN') {
        router.push('/admin');
      } else {
        router.push('/account');
      }
    } catch {
      setErrorMessage('Account registration failed. Please check your inputs.');
    } finally {
      setLoading(false);
    }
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
          href="/auth/signin"
          className="text-xs font-bold text-slate-400 hover:text-white px-3 py-1.5 rounded-xl border border-slate-800 hover:border-slate-700 bg-slate-900/50 transition-colors"
        >
          Sign In Instead →
        </Link>
      </div>

      {/* Center Auth Card */}
      <div className="max-w-lg w-full mx-auto my-8">
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-teal-500/10 text-teal-400 border border-teal-500/20">
              <HeartPulse className="w-4 h-4 text-teal-400" />
              <span>Patient & Clinical Care Registration</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Create Your Account
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Register to purchase or rent verified hospital-grade equipment, schedule biomedical repairs, and track orders
            </p>
          </div>

          {/* Quick Demo Pre-fills */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center">
              Quick Pre-Fill Profile
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleFillDemo('patient')}
                className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[11px] text-center border border-slate-700 transition-colors"
              >
                Home Patient
              </button>
              <button
                type="button"
                onClick={() => handleFillDemo('hospital')}
                className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[11px] text-center border border-slate-700 transition-colors"
              >
                Clinic Partner
              </button>
              <button
                type="button"
                onClick={() => handleFillDemo('admin')}
                className="py-2 px-2 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 font-bold text-[11px] text-center border border-teal-500/30 transition-colors"
              >
                Admin User
              </button>
            </div>
          </div>

          {/* Account Type Selector */}
          <div className="border-t border-slate-800 pt-4">
            <label className="block text-xs font-bold text-slate-300 mb-2">Account Type</label>
            <div className="grid grid-cols-3 gap-2 text-xs font-bold">
              <button
                type="button"
                onClick={() => setAccountType('individual')}
                className={`py-2 px-2 rounded-xl border transition-all text-center ${
                  accountType === 'individual'
                    ? 'bg-teal-500 text-slate-950 border-teal-400 shadow-md shadow-teal-500/10'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                Individual Care
              </button>
              <button
                type="button"
                onClick={() => setAccountType('hospital')}
                className={`py-2 px-2 rounded-xl border transition-all text-center ${
                  accountType === 'hospital'
                    ? 'bg-teal-500 text-slate-950 border-teal-400 shadow-md shadow-teal-500/10'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                Hospital / Clinic
              </button>
              <button
                type="button"
                onClick={() => setAccountType('admin')}
                className={`py-2 px-2 rounded-xl border transition-all text-center ${
                  accountType === 'admin'
                    ? 'bg-teal-500 text-slate-950 border-teal-400 shadow-md shadow-teal-500/10'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                Administrator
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
                Full Name / Doctor Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Dr. Priya Sharma or Rajesh Nair"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-500 focus:outline-none text-white text-xs transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@email.com"
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-500 focus:outline-none text-white text-xs transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Mobile Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98000 00000"
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-500 focus:outline-none text-white text-xs transition-colors"
                  />
                </div>
              </div>
            </div>

            {accountType === 'hospital' && (
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Hospital / Nursing Home Name
                </label>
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
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create password"
                    className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-500 focus:outline-none text-white text-xs transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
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
                  I agree to the equipment rental agreement, safety guidelines, and clinical data privacy policy.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-teal-500/20"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Create Account & Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Switch to Sign In */}
          <div className="border-t border-slate-800 pt-4 text-center text-xs text-slate-400">
            Already have an account?{' '}
            <Link
              href="/auth/signin"
              className="font-bold text-teal-400 hover:underline"
            >
              Sign In Here
            </Link>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="max-w-md w-full mx-auto text-center text-[11px] text-slate-500 pb-2">
        <p>
          CuraQuip Medical Systems • Verified Biomedical Sanitization & Calibration
        </p>
      </div>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 flex items-center justify-center text-teal-400 font-bold text-sm">
          Loading registration portal...
        </div>
      }
    >
      <SignUpContent />
    </Suspense>
  );
}
