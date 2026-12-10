import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { TransparentLogo } from './TransparentLogo';

export interface AuthSessionUser {
  id: string;
  email: string;
  fullName: string;
  mobile?: string;
  provider: 'supabase' | 'local';
}

interface LocalAccount {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  password: string;
  verified: boolean;
}

type AuthScreen = 'login' | 'signup' | 'signup-otp' | 'forgot' | 'forgot-otp' | 'reset-password';

interface AuthViewProps {
  onAuthenticated: (user: AuthSessionUser) => void;
  onDemoAccess?: () => void;
  /** True when the page was opened from a Supabase password-recovery email link. */
  recoveryMode?: boolean;
  /** Called when the user finishes/leaves the recovery flow. */
  onRecoveryExit?: () => void;
}

const LOCAL_ACCOUNTS_KEY = 'kh_crm_local_accounts';

function loadLocalAccounts(): LocalAccount[] {
  try {
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    if (!raw) {
      return [
        {
          id: 'local-admin-1',
          fullName: 'KH Rahul',
          email: 'admin@khdream.sa',
          mobile: '+966 50 482 9102',
          password: 'password123',
          verified: true,
        },
      ];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalAccounts(accounts: LocalAccount[]) {
  try {
    localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // ignore storage errors
  }
}

function generate6DigitOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export const AuthView: React.FC<AuthViewProps> = ({ onAuthenticated, onDemoAccess, recoveryMode = false, onRecoveryExit }) => {
  const [screen, setScreen] = useState<AuthScreen>(recoveryMode ? 'reset-password' : 'login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('+966 50 ');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPw, setShowPw] = useState(false);

  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [expectedLocalOtp, setExpectedLocalOtp] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = window.setTimeout(() => setResendTimer((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resendTimer]);

  const resetMessages = () => {
    setError(null);
    setInfo(null);
  };

  const resetOtp = () => {
    setOtpDigits(['', '', '', '', '', '']);
  };

  const handleOtpChange = (index: number, val: string) => {
    const clean = val.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = clean;
    setOtpDigits(next);
    if (clean && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length > 0) {
      e.preventDefault();
      const next = Array.from({ length: 6 }, (_, i) => pasted[i] ?? '');
      setOtpDigits(next);
      otpRefs.current[Math.min(5, pasted.length - 1)]?.focus();
    }
  };

  const otpCode = otpDigits.join('');

  // 1. LOGIN
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error: authErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authErr) throw authErr;
        if (data.user) {
          onAuthenticated({
            id: data.user.id,
            email: data.user.email ?? email.trim(),
            fullName: String(data.user.user_metadata?.full_name || 'KH Admin'),
            mobile: String(data.user.user_metadata?.mobile || ''),
            provider: 'supabase',
          });
        }
      } else {
        const accounts = loadLocalAccounts();
        const found = accounts.find(
          (a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password
        );
        if (!found) {
          throw new Error('Invalid email or password. Try admin@khdream.sa / password123 or create an account.');
        }
        if (!found.verified) {
          throw new Error('Account not verified. Please complete OTP verification.');
        }
        onAuthenticated({
          id: found.id,
          email: found.email,
          fullName: found.fullName,
          mobile: found.mobile,
          provider: 'local',
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  // 2. SIGN UP (SEND OTP)
  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!fullName.trim() || !email.trim() || password.length < 6) {
      setError('Please enter full name, valid email, and password (min 6 characters).');
      return;
    }
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error: signErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim(), mobile: mobile.trim() },
          },
        });
        if (signErr) throw signErr;
        setInfo(`A 6-digit verification OTP has been sent to ${email.trim()}.`);
      } else {
        const accounts = loadLocalAccounts();
        if (accounts.some((a) => a.email.toLowerCase() === email.trim().toLowerCase())) {
          throw new Error('An account with this email already exists.');
        }
        const code = generate6DigitOtp();
        saveLocalAccounts([
          ...accounts,
          {
            id: `local-${Date.now()}`,
            fullName: fullName.trim(),
            email: email.trim(),
            mobile: mobile.trim(),
            password,
            verified: false,
          },
        ]);
        setExpectedLocalOtp(code);
        setInfo(`Demo Mode (connect Supabase for live email): Your 6-digit OTP is ${code}`);
      }
      resetOtp();
      setResendTimer(60);
      setScreen('signup-otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create account.');
    } finally {
      setLoading(false);
    }
  };

  // 3. VERIFY SIGN UP OTP
  const handleVerifySignupOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (otpCode.length !== 6) {
      setError('Please enter the full 6-digit OTP code.');
      return;
    }
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error: otpErr } = await supabase.auth.verifyOtp({
          email: email.trim(),
          token: otpCode,
          type: 'signup',
        });
        if (otpErr) throw otpErr;
        if (data.user) {
          onAuthenticated({
            id: data.user.id,
            email: data.user.email ?? email.trim(),
            fullName: String(data.user.user_metadata?.full_name || fullName.trim()),
            mobile: String(data.user.user_metadata?.mobile || mobile.trim()),
            provider: 'supabase',
          });
        }
      } else {
        if (otpCode !== expectedLocalOtp) {
          throw new Error('Incorrect OTP code. Please check and try again.');
        }
        const accounts = loadLocalAccounts();
        const updated = accounts.map((a) =>
          a.email.toLowerCase() === email.trim().toLowerCase() ? { ...a, verified: true } : a
        );
        saveLocalAccounts(updated);
        const user = updated.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
        if (user) {
          onAuthenticated({
            id: user.id,
            email: user.email,
            fullName: user.fullName,
            mobile: user.mobile,
            provider: 'local',
          });
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  // 4. FORGOT PASSWORD (SEND OTP)
  const handleForgotSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!email.trim()) {
      setError('Please enter your registered email address.');
      return;
    }
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim());
        if (resetErr) throw resetErr;
        setInfo(`A 6-digit password reset OTP has been sent to ${email.trim()}.`);
      } else {
        const accounts = loadLocalAccounts();
        const exists = accounts.some((a) => a.email.toLowerCase() === email.trim().toLowerCase());
        if (!exists) {
          throw new Error('No account found with that email address.');
        }
        const code = generate6DigitOtp();
        setExpectedLocalOtp(code);
        setInfo(`Demo Mode (connect Supabase for live email): Your reset OTP is ${code}`);
      }
      resetOtp();
      setResendTimer(60);
      setScreen('forgot-otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset OTP.');
    } finally {
      setLoading(false);
    }
  };

  // 5. VERIFY FORGOT OTP
  const handleVerifyForgotOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (otpCode.length !== 6) {
      setError('Please enter the 6-digit recovery OTP.');
      return;
    }
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error: otpErr } = await supabase.auth.verifyOtp({
          email: email.trim(),
          token: otpCode,
          type: 'recovery',
        });
        if (otpErr) throw otpErr;
      } else {
        if (otpCode !== expectedLocalOtp) {
          throw new Error('Incorrect recovery OTP code.');
        }
      }
      setScreen('reset-password');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid recovery OTP.');
    } finally {
      setLoading(false);
    }
  };

  // 6. SAVE NEW PASSWORD
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error: updErr } = await supabase.auth.updateUser({ password: newPassword });
        if (updErr) throw updErr;
        // A recovery link creates a temporary session. End it so the user signs
        // in cleanly with the new password and leaves recovery mode.
        await supabase.auth.signOut();
        if (typeof window !== 'undefined') {
          window.history.replaceState(null, '', window.location.pathname);
        }
        onRecoveryExit?.();
      } else {
        const accounts = loadLocalAccounts();
        saveLocalAccounts(
          accounts.map((a) =>
            a.email.toLowerCase() === email.trim().toLowerCase()
              ? { ...a, password: newPassword, verified: true }
              : a
          )
        );
      }
      setPassword('');
      setNewPassword('');
      setScreen('login');
      setInfo('Password updated successfully! Please sign in with your new password.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update password.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0) return;
    resetMessages();
    if (isSupabaseConfigured && supabase) {
      if (screen === 'signup-otp') {
        await supabase.auth.resend({ type: 'signup', email: email.trim() });
      } else {
        await supabase.auth.resetPasswordForEmail(email.trim());
      }
      setInfo(`New OTP sent to ${email.trim()}.`);
    } else {
      const code = generate6DigitOtp();
      setExpectedLocalOtp(code);
      setInfo(`Demo Mode: New 6-digit OTP is ${code}`);
    }
    resetOtp();
    setResendTimer(60);
  };

  const inputCls =
    'w-full rounded-xl border border-slate-200/90 bg-white py-3 ps-10 pe-3.5 text-[13.5px] font-medium text-[#0b1738] placeholder:text-slate-400 outline-none transition-all focus:border-[#101742] focus:ring-4 focus:ring-[#101742]/[0.06] dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:focus:border-blue-400';

  return (
    <div
      className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8"
      style={{
        backgroundImage:
          'radial-gradient(640px 420px at 88% 10%, rgba(220, 30, 42, 0.38), transparent 70%), radial-gradient(560px 400px at 10% 90%, rgba(37, 99, 235, 0.28), transparent 70%), linear-gradient(145deg, #090e26 0%, #141d4d 50%, #2b0c1f 100%)',
      }}
    >
      {/* Subtle watermark */}
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center opacity-[0.07]">
        <TransparentLogo src="./kh-logo.jpg" alt="" className="w-[min(640px,85vw)]" />
      </div>

      {/* 3D Split Executive Card */}
      <div className="relative z-10 grid w-full max-w-4xl overflow-hidden rounded-[28px] border border-slate-200/90 bg-white shadow-[0_28px_64px_-16px_rgba(16,23,66,0.24),0_6px_0_rgba(203,213,225,0.75)] md:grid-cols-[1.02fr_1.1fr] dark:border-slate-700/80 dark:bg-[#111834]">
        {/* Left 3D Royal Navy Brand Panel */}
        <div
          className="relative hidden flex-col justify-between p-8 text-white md:flex"
          style={{
            backgroundImage:
              'radial-gradient(280px 240px at 95% 4%, rgba(220, 30, 42, 0.28) 0%, transparent 70%), linear-gradient(160deg, #1f2b75 0%, #151e54 55%, #0c1238 100%)',
            boxShadow: 'inset -6px 0 20px -10px rgba(0, 0, 0, 0.45)',
          }}
        >
          <div>
            <div className="inline-flex items-center gap-3 rounded-2xl border border-white/20 bg-white/10 px-3.5 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_10px_24px_-8px_rgba(0,0,0,0.45)] backdrop-blur-md">
              <div className="grid size-11 place-items-center rounded-xl bg-white p-1.5 shadow-sm">
                <TransparentLogo src="./kh-logo.jpg" alt="KH Dream" className="h-8 w-auto" />
              </div>
              <div>
                <div className="text-sm font-black tracking-tight text-white">KH Dream Services Ltd</div>
                <div className="text-[11px] font-semibold text-blue-200">Riyadh Operations Workspace</div>
              </div>
            </div>

            <div className="mt-9">
              <div className="mb-3 h-1 w-12 rounded-full bg-gradient-to-r from-[#D31D28] via-rose-400 to-sky-400 shadow-[0_0_12px_rgba(211,29,40,0.65)]" />
              <h2
                className="text-[25px] sm:text-[28px] leading-[1.18] font-bold tracking-[-0.03em] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
                style={{ fontFamily: "'Space Grotesk', 'Plus Jakarta Sans', sans-serif" }}
              >
                Executive Corporate CRM
                <span className="mt-0.5 block bg-gradient-to-r from-sky-200 via-white to-blue-200 bg-clip-text font-semibold text-transparent">
                  &amp; Client Operations
                </span>
              </h2>
            </div>
          </div>

          {/* 3D Feature Modules */}
          <div className="mt-8 space-y-3.5">
            {[
              {
                icon: <ShieldCheck size={18} className="text-emerald-300" />,
                title: '6-Digit Email OTP Security',
                accentBar: 'from-emerald-400 to-teal-300',
                iconBg: 'from-emerald-400/25 via-emerald-500/15 to-transparent ring-emerald-300/35 shadow-[0_4px_14px_-2px_rgba(16,185,129,0.4)]',
                dot: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]',
              },
              {
                icon: <Database size={18} className="text-sky-300" />,
                title: 'PostgreSQL Cloud Ready',
                accentBar: 'from-sky-400 to-indigo-400',
                iconBg: 'from-sky-400/25 via-blue-500/15 to-transparent ring-sky-300/35 shadow-[0_4px_14px_-2px_rgba(56,189,248,0.4)]',
                dot: 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.9)]',
              },
              {
                icon: <FileText size={18} className="text-rose-300" />,
                title: 'A4 & POS 80mm Billing',
                accentBar: 'from-rose-500 to-amber-400',
                iconBg: 'from-rose-500/25 via-rose-500/15 to-transparent ring-rose-300/35 shadow-[0_4px_14px_-2px_rgba(244,63,94,0.4)]',
                dot: 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.9)]',
              },
            ].map((feat) => (
              <div
                key={feat.title}
                className="group relative flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-white/15 border-t-white/30 bg-gradient-to-br from-white/[0.14] via-white/[0.07] to-white/[0.02] px-4 py-3.5 shadow-[0_12px_24px_-12px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.28)] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-white/30 hover:from-white/[0.18]"
              >
                <span className={`absolute inset-y-2.5 left-0 w-1 rounded-r-full bg-gradient-to-b ${feat.accentBar}`} />
                <div className="flex items-center gap-3.5 pl-1">
                  <div className={`grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br ring-1 ${feat.iconBg}`}>
                    {feat.icon}
                  </div>
                  <span
                    className="text-[14px] font-semibold tracking-[-0.01em] text-white/95"
                    style={{ fontFamily: "'Space Grotesk', 'Plus Jakarta Sans', sans-serif" }}
                  >
                    {feat.title}
                  </span>
                </div>
                <span className={`size-2 shrink-0 rounded-full ${feat.dot}`} />
              </div>
            ))}
          </div>
        </div>

        {/* Right Minimalist Auth Form Panel */}
        <div className="flex flex-col justify-center p-7 sm:p-10">
          <div className="flex flex-col items-center text-center md:items-start md:text-start">
            <div className="grid size-14 place-items-center rounded-2xl bg-white p-1.5 shadow-[0_8px_20px_-6px_rgba(16,23,66,0.35)] ring-1 ring-slate-200 md:hidden">
              <TransparentLogo src="./kh-logo.jpg" alt="KH Dream Services Ltd" className="h-10 w-auto" />
            </div>
            <div className="mt-3 flex items-center gap-2 md:mt-0">
              <h1
                className="text-2xl font-bold tracking-[-0.025em] text-[#0b1738] dark:text-white"
                style={{ fontFamily: "'Space Grotesk', 'Plus Jakarta Sans', sans-serif" }}
              >
                {screen === 'signup' ? 'Create Account' : 'Welcome Back'}
              </h1>
              <span
                title={isSupabaseConfigured ? 'PostgreSQL Cloud Connected' : 'Local Auth Mode'}
                className={`size-2 rounded-full ${
                  isSupabaseConfigured
                    ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]'
                    : 'bg-amber-500'
                }`}
              />
            </div>
            <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              {screen === 'signup'
                ? 'Register with 6-digit email OTP verification'
                : 'Sign in to access your corporate workspace'}
            </p>
          </div>

          {/* Minimalist Segmented Switcher */}
          {(screen === 'login' || screen === 'signup') && (
            <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100/90 p-1 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  setScreen('login');
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                  screen === 'login'
                    ? 'bg-white text-[#0b1738] shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  setScreen('signup');
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                  screen === 'signup'
                    ? 'bg-white text-[#0b1738] shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

        {/* Alerts */}
        {error && (
          <div className="mt-4 rounded-xl border border-[#dc1e2a]/35 bg-[#dc1e2a]/10 px-3.5 py-2.5 text-xs font-bold text-[#dc1e2a]">
            {error}
          </div>
        )}
        {info && (
          <div className="mt-4 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
            {info}
          </div>
        )}

        {/* 1. LOGIN FORM */}
        {screen === 'login' && (
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div className="relative">
              <Mail size={16} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Work email address"
                className={inputCls}
              />
            </div>

            <div className="relative">
              <Lock size={16} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type={showPw ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className={`${inputCls} pe-10`}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label="Toggle password visibility"
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            <div className="flex items-center justify-end text-xs">
              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  setScreen('forgot');
                }}
                className="font-semibold text-[#b91c28] transition hover:text-[#D31D28] hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#101742] py-3 text-[13.5px] font-semibold text-white shadow-[0_8px_20px_-6px_rgba(16,23,66,0.45)] transition hover:bg-[#192466] disabled:opacity-60"
            >
              <Lock size={14} /> {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        )}

        {/* 2. SIGN UP FORM */}
        {screen === 'signup' && (
          <form onSubmit={handleSignup} className="mt-5 space-y-3">
            <div className="relative">
              <User size={16} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className={inputCls}
              />
            </div>
            <div className="relative">
              <Mail size={16} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Work Email Address"
                className={inputCls}
              />
            </div>
            <div className="relative">
              <Phone size={16} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="Mobile Number"
                className={inputCls}
              />
            </div>
            <div className="relative">
              <Lock size={16} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type={showPw ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 chars)"
                className={`${inputCls} pe-10`}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400"
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="brand-cta flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm disabled:opacity-60"
            >
              <UserPlus size={15} /> {loading ? 'Sending OTP...' : 'Send 6-Digit Verification OTP'}
            </button>
          </form>
        )}

        {/* 3. FORGOT PASSWORD EMAIL STEP */}
        {screen === 'forgot' && (
          <form onSubmit={handleForgotSendOtp} className="mt-5 space-y-4">
            <div className="text-center">
              <h2 className="text-base font-extrabold text-[#0b1738] dark:text-white">Reset Password via OTP</h2>
              <p className="mt-1 text-xs text-slate-500">Enter your account email to receive a 6-digit recovery OTP.</p>
            </div>
            <div className="relative">
              <Mail size={16} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Registered Email Address"
                className={inputCls}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="brand-cta flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm"
            >
              <KeyRound size={15} /> {loading ? 'Sending OTP...' : 'Send Recovery OTP'}
            </button>
            <button
              type="button"
              onClick={() => {
                resetMessages();
                setScreen('login');
              }}
              className="flex w-full items-center justify-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 dark:text-slate-300"
            >
              <ArrowLeft size={13} /> Back to Sign In
            </button>
          </form>
        )}

        {/* 4. 6-DIGIT OTP VERIFICATION (SIGN UP OR FORGOT PASSWORD) */}
        {(screen === 'signup-otp' || screen === 'forgot-otp') && (
          <form
            onSubmit={screen === 'signup-otp' ? handleVerifySignupOtp : handleVerifyForgotOtp}
            className="mt-5 space-y-4"
          >
            <div className="text-center">
              <h2 className="text-base font-extrabold text-[#0b1738] dark:text-white">
                Enter 6-Digit OTP
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Sent to <strong className="text-slate-800 dark:text-slate-200">{email}</strong>
              </p>
            </div>

            <div className="flex justify-center gap-2" dir="ltr">
              {otpDigits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    otpRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  onPaste={handleOtpPaste}
                  className="size-11 rounded-xl border border-slate-300 bg-white text-center font-mono text-lg font-black text-[#1b2566] shadow-xs outline-none focus:border-[#dc1e2a] focus:ring-2 focus:ring-[#dc1e2a]/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="brand-cta flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm"
            >
              <CheckCircle2 size={15} /> {loading ? 'Verifying...' : 'Verify OTP & Continue'}
            </button>

            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resendTimer > 0}
                className="inline-flex items-center gap-1 font-bold text-[#1b2566] disabled:opacity-50 dark:text-blue-300"
              >
                <RefreshCw size={12} /> {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
              </button>
              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  setScreen('login');
                }}
                className="font-bold text-slate-500 hover:text-slate-800"
              >
                Back to Sign In
              </button>
            </div>
          </form>
        )}

        {/* 5. RESET PASSWORD */}
        {screen === 'reset-password' && (
          <form onSubmit={handleResetPassword} className="mt-5 space-y-4">
            <div className="text-center">
              <h2 className="text-base font-extrabold text-[#0b1738] dark:text-white">Set New Password</h2>
              <p className="mt-1 text-xs text-slate-500">
                {recoveryMode
                  ? 'Email reset link verified. Choose a new password for your account.'
                  : `Choose a strong new password for ${email}`}
              </p>
            </div>
            <div className="relative">
              <Lock size={16} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type={showPw ? 'text' : 'password'}
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New Password (min 6 chars)"
                className={inputCls}
              />
            </div>
            <button type="submit" disabled={loading} className="brand-cta w-full rounded-xl py-3 text-sm">
              {loading ? 'Updating...' : 'Update Password'}
            </button>
            <button
              type="button"
              onClick={async () => {
                resetMessages();
                if (isSupabaseConfigured && supabase) {
                  await supabase.auth.signOut();
                }
                if (typeof window !== 'undefined') {
                  window.history.replaceState(null, '', window.location.pathname);
                }
                onRecoveryExit?.();
                setScreen('login');
              }}
              className="flex w-full items-center justify-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 dark:text-slate-300"
            >
              <ArrowLeft size={13} /> Back to Sign In
            </button>
          </form>
        )}

        {onDemoAccess && (
          <div className="mt-5 border-t border-slate-200 pt-4 text-center dark:border-slate-700">
            <button
              type="button"
              onClick={onDemoAccess}
              className="text-xs font-bold text-slate-500 hover:text-[#1b2566] dark:text-slate-400 dark:hover:text-white"
            >
              Continue directly to CRM Workspace →
            </button>
          </div>
        )}
        </div>
      </div>
    </div>
  );
};
