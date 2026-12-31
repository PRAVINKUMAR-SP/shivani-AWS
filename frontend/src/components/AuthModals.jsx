import React, { useState, useEffect, useRef } from 'react';
import { X, Mail, Lock, ArrowLeft, Eye, EyeOff, Briefcase, UserCheck, ChevronRight, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import CountryCodeDropdown from './CountryCodeDropdown';
import { GoogleOAuthProvider, useGoogleLogin } from '@react-oauth/google';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import axios from 'axios';

const isNative = Capacitor.isNativePlatform();

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{6,}$/;
const NAME_INPUT_REGEX = /^[a-zA-Z\s.'-]*$/;

function extractErrorMessage(err, fallback) {
  const data = err?.response?.data;
  if (typeof data === 'string' && data.trim()) return data;
  if (data && typeof data === 'object') {
    if (typeof data.message === 'string' && data.message.trim()) return data.message;
    if (typeof data.error === 'string' && data.error.trim()) return data.error;
  }
  if (err?.message && !err.message.includes('status code')) return err.message;
  return fallback;
}

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

const INPUT_CLASS =
  'w-full px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-[border-color,background-color,box-shadow] duration-150 text-sm sm:text-base';

const PHONE_WRAPPER_CLASS =
  'flex bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus-within:bg-white dark:focus-within:bg-slate-800 focus-within:ring-2 focus-within:ring-blue-500 overflow-hidden transition-[border-color,box-shadow] duration-150';

const PasswordInput = ({ value, onChange, showPassword, onToggle, autoComplete, withIcon = false }) => (
  <div className="relative">
    {withIcon && <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />}
    <input
      type={showPassword ? 'text' : 'password'}
      placeholder="Password"
      autoComplete={autoComplete}
      value={value}
      onChange={onChange}
      className={`${INPUT_CLASS} ${withIcon ? 'pl-11 pr-11' : 'pr-11'}`}
      required
    />
    <button
      type="button"
      onClick={onToggle}
      aria-label={showPassword ? 'Hide password' : 'Show password'}
      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 w-9 h-9 flex items-center justify-center rounded-lg"
    >
      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
    </button>
  </div>
);

const PasswordChecklist = ({ password }) => {
  if (!password) return null;
  const rules = [
    { ok: password.length >= 6, label: '6+ chars' },
    { ok: /[A-Z]/.test(password), label: 'A-Z' },
    { ok: /[a-z]/.test(password), label: 'a-z' },
    { ok: /\d/.test(password), label: '0-9' },
    { ok: /[^A-Za-z0-9\s]/.test(password), label: 'Symbol' },
  ];
  return (
    <div className="flex flex-wrap gap-1.5 mt-2">
      {rules.map((r) => (
        <span
          key={r.label}
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold transition-colors ${
            r.ok
              ? 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
          }`}
        >
          {r.ok && <Check className="w-3 h-3" />}
          {r.label}
        </span>
      ))}
    </div>
  );
};

const AuthModals = ({ isOpen, onClose }) => {
  const [step, setStep] = useState('select-role');
  const navigate = useNavigate();
  const { login, register, loginWithGoogle } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [phoneNo, setPhoneNo] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [companyName, setCompanyName] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [googleToken, setGoogleToken] = useState('');
  const [currentRole, setCurrentRole] = useState('SEEKER');
  const [submitting, setSubmitting] = useState(false);

  const googleRoleRef = useRef('SEEKER');

  const showError = (msg) => {
    setError(msg);
    toast.error(msg);
  };

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setShowPassword(false);
    setName('');
    setPhoneNo('');
    setCompanyName('');
    setGoogleToken('');
    setError('');
    setSuccess('');
    setSubmitting(false);
  };

  useEffect(() => {
    if (isOpen) {
      setStep('select-role');
      resetForm();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isNative) return;

    const urlListener = App.addListener('appUrlOpen', async event => {
      try {
        const url = new URL(event.url);
        if (url.protocol === 'shivaniapp:') {
          const tokenStr = url.searchParams.get('token');
          const roleStr = url.searchParams.get('role');
          const companyNameStr = url.searchParams.get('companyName');
          const errorStr = url.searchParams.get('error');

          await Browser.close().catch(() => { });

          if (errorStr === 'not_registered') {
            toast.error('Please register your account first on the website before logging into the app via Google.');
            return;
          }

          if (tokenStr) {
            localStorage.setItem('token', tokenStr);
            if (companyNameStr) {
              localStorage.setItem('user_info', JSON.stringify({ companyName: companyNameStr }));
            }
            window.location.href = roleStr === 'SEEKER' ? '/seeker-dashboard' : roleStr === 'EMPLOYER' ? '/employer-dashboard' : '/admin-dashboard';
          }
        }
      } catch (e) {
        console.error('Error handling deep link:', e);
      }
    });

    return () => {
      urlListener.then(listener => listener.remove());
    };
  }, []);

  const doGoogleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      const targetRole = googleRoleRef.current;
      try {
        setError('');
        setSuccess('');
        setSubmitting(true);
        const data = await loginWithGoogle(tokenResponse.access_token, targetRole, undefined, undefined, undefined, targetRole);
        if (data && data.requireDetails) {
          setGoogleToken(tokenResponse.access_token);
          setEmail(data.email || '');
          setName((data.name || '').replace(/[^a-zA-Z\s.'-]/g, ''));
          setStep(targetRole === 'SEEKER' ? 'google-register-seeker' : 'google-register-employer');
          toast.info('Please complete a few details to finish registration.');
          return;
        }

        if (data?.pendingApproval) {
          const msg = data.message || 'Company registered! Your employer account is pending admin approval.';
          setStep('login-employer');
          setSuccess(msg);
          toast.info(msg);
          return;
        }

        if (data?.roleMismatch) {
          showError(`This account is registered as a ${data.actualRole}. Please sign in through the ${data.actualRole === 'EMPLOYER' ? 'Employer' : 'Job Seeker'} portal.`);
          return;
        }

        toast.success(`Signed in with Google as ${data?.name || 'User'}!`);
        onClose();
        let finalRedirect = targetRole === 'SEEKER' ? '/seeker-dashboard' : '/employer-dashboard';
        if (data?.role === 'ADMIN') {
          finalRedirect = '/admin-dashboard';
        }
        navigate(finalRedirect);
      } catch (err) {
        showError(extractErrorMessage(err, 'Google login failed.'));
      } finally {
        setSubmitting(false);
      }
    },
    onError: () => {
      showError('Google login cancelled or failed.');
      setSubmitting(false);
    }
  });

  const startGoogleLogin = (role) => {
    setCurrentRole(role);
    googleRoleRef.current = role;
    setError('');
    setSuccess('');
    if (isNative) {
      Browser.open({ url: `https://shivanitech.in/mobile-auth?role=${role}` });
    } else {
      doGoogleLogin();
    }
  };

  if (!isOpen) return null;

  const handleLogin = async (e, role, redirect) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const data = await login(email, password, role);
      if (data?.roleMismatch) {
        showError(`This account is registered as a ${data.actualRole}. Please sign in through the ${data.actualRole === 'EMPLOYER' ? 'Employer' : 'Job Seeker'} portal.`);
        return;
      }
      toast.success(data?.role === 'ADMIN' ? 'Welcome back, Admin!' : `Welcome back${data?.name ? `, ${data.name}` : ''}!`);
      onClose();
      let finalRedirect = redirect;
      if (data?.role === 'ADMIN') {
        finalRedirect = '/admin-dashboard';
      }
      navigate(finalRedirect);
    } catch (err) {
      showError(extractErrorMessage(err, 'Invalid email or password. Please check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e, role, redirectStep) => {
    e.preventDefault();
    if (submitting) return;
    const trimmedName = name.trim();
    if (trimmedName.length < 2 || !NAME_INPUT_REGEX.test(trimmedName)) {
      showError('Please enter a valid full name (at least 2 letters).');
      return;
    }
    if (role === 'EMPLOYER' && companyName.trim().length < 2) {
      showError('Please enter a valid company name.');
      return;
    }
    if (!/^\d{10}$/.test(phoneNo)) {
      showError('Mobile number must be exactly 10 digits.');
      return;
    }
    if (!PASSWORD_REGEX.test(password)) {
      showError('Password must be 6+ characters with at least 1 uppercase, 1 lowercase, 1 number, and 1 special character.');
      return;
    }
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const fullPhone = `${countryCode} ${phoneNo}`;
      await register(trimmedName, email, password, role, fullPhone, companyName);
      setPassword('');
      setShowPassword(false);
      setPhoneNo('');
      setCompanyName('');
      setStep(redirectStep);
      const okMsg = role === 'EMPLOYER'
        ? 'Company registered! Your employer account is pending admin approval before sign in.'
        : 'Registration successful! Please sign in with your credentials.';
      setSuccess(okMsg);
      toast.success(okMsg);
    } catch (err) {
      showError(extractErrorMessage(err, 'Registration failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const changeStep = (newStep) => {
    resetForm();
    setStep(newStep);
  };

  const getBackStep = () => {
    if (step === 'register-seeker' || step === 'google-register-seeker') return 'login-seeker';
    if (step === 'register-employer' || step === 'google-register-employer') return 'login-employer';
    if (step === 'forgot-password') return currentRole === 'EMPLOYER' ? 'login-employer' : 'login-seeker';
    return 'select-role';
  };

  const portalBadgeLabel = step === 'select-role'
    ? null
    : (step.includes('employer') || (step === 'forgot-password' && currentRole === 'EMPLOYER'))
      ? 'Employer Portal'
      : 'Job Seeker Portal';

  return (
    <div
      className="fixed inset-0 bg-slate-900/55 sm:backdrop-blur-sm z-[110] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 w-full max-w-md max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-2xl shadow-2xl pb-[env(safe-area-inset-bottom)] animate-sheet-up sm:animate-modal-pop">
        {/* Sticky Mobile Sheet Header */}
        <div className="sticky top-0 z-10 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-100/80 dark:border-slate-800/80">
          <div className="sm:hidden flex justify-center pt-2.5">
            <span className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
          </div>
          <div className="flex items-center justify-between px-4 py-2.5 sm:px-5 sm:py-3">
            {step !== 'select-role' ? (
              <button
                type="button"
                onClick={() => changeStep(getBackStep())}
                aria-label="Go back"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white px-2.5 py-2 min-h-[40px] rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
            ) : (
              <div className="flex items-center gap-2 pl-1">
                <img src="/logo.webp" alt="Shivani Technologies Logo" width="28" height="28" decoding="async" className="w-7 h-7 rounded-full shadow-sm" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-400">Shivani Tech</span>
              </div>
            )}

            {portalBadgeLabel && (
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase ${
                portalBadgeLabel.startsWith('Employer')
                  ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
                  : 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
              }`}>
                {portalBadgeLabel}
              </span>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="text-slate-400 hover:text-slate-700 dark:hover:text-white w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div key={step} className="px-5 sm:px-8 pt-5 pb-6 sm:pb-8 animate-page-enter">
          {error && (
            <div className="mb-4 text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-3 rounded-xl border border-red-200 dark:border-red-800/50">
              {error}
            </div>
          )}
          {success && (
            <div className="mb-4 text-green-700 dark:text-green-400 text-sm bg-green-50 dark:bg-green-900/20 p-3 rounded-xl border border-green-200 dark:border-green-800/50">
              {success}
            </div>
          )}

          {step === 'select-role' && (
            <div className="space-y-5">
              <div className="text-center space-y-1.5">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">How would you like to login?</h2>
                <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm">Choose your portal to sign in or create an account.</p>
              </div>

              <div className="space-y-3 pt-1">
                <button
                  type="button"
                  onClick={() => { setCurrentRole('SEEKER'); changeStep('login-seeker'); }}
                  className="w-full text-left p-4 rounded-2xl border-2 border-slate-200 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-400 hover:bg-blue-50/70 dark:hover:bg-blue-900/20 transition-all bg-white dark:bg-slate-800/70 shadow-sm flex items-center gap-3.5 group active:scale-[0.99]"
                >
                  <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <UserCheck className="w-6 h-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-slate-900 dark:text-white">I'm a Job Seeker</div>
                    <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">Find jobs, take skill tests &amp; track applications</div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-blue-600 shrink-0 transition-colors" />
                </button>

                <button
                  type="button"
                  onClick={() => { setCurrentRole('EMPLOYER'); changeStep('login-employer'); }}
                  className="w-full text-left p-4 rounded-2xl border-2 border-amber-400/80 dark:border-amber-500/60 hover:bg-amber-50/70 dark:hover:bg-amber-900/20 transition-all bg-white dark:bg-slate-800/70 shadow-sm flex items-center gap-3.5 group active:scale-[0.99]"
                >
                  <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Briefcase className="w-6 h-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-slate-900 dark:text-white">I'm an Employer</div>
                    <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">Post open roles &amp; shortlist candidates fast</div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-amber-400 group-hover:text-amber-600 shrink-0 transition-colors" />
                </button>
              </div>
            </div>
          )}

          {step === 'login-seeker' && (
            <div className="space-y-4 sm:space-y-5">
              <div className="text-center space-y-1">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Sign in as Job Seeker</h2>
                <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm">Welcome back! Enter your registered credentials.</p>
              </div>

              <form onSubmit={(e) => handleLogin(e, 'SEEKER', '/seeker-dashboard')} className="space-y-3.5 sm:space-y-4">
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="email"
                    inputMode="email"
                    placeholder="Email Address"
                    autoCapitalize="none"
                    autoCorrect="off"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`${INPUT_CLASS} pl-11`}
                    required
                  />
                </div>
                <PasswordInput
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  showPassword={showPassword}
                  onToggle={() => setShowPassword(p => !p)}
                  autoComplete="current-password"
                  withIcon
                />
                <div className="flex justify-end">
                  <button type="button" onClick={() => { setCurrentRole('SEEKER'); changeStep('forgot-password'); }} className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline py-1">
                    Forgot password?
                  </button>
                </div>

                <button type="submit" disabled={submitting} className="btn-primary w-full min-h-[48px] text-base font-semibold py-3.5 disabled:opacity-60">
                  {submitting ? 'Signing in...' : 'Sign In'}
                </button>
              </form>

              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200 dark:border-slate-700"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-white dark:bg-slate-900 text-slate-400 uppercase font-semibold text-xs tracking-wider">Or</span>
                </div>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={() => startGoogleLogin('SEEKER')}
                className="w-full flex items-center justify-center gap-3 px-4 py-3.5 min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/60 transition-colors font-semibold text-slate-700 dark:text-slate-200 shadow-sm disabled:opacity-60"
              >
                <GoogleIcon />
                Continue with Google
              </button>

              <div className="text-center text-sm text-slate-600 dark:text-slate-400 pt-1">
                Don't have an account?{' '}
                <button type="button" onClick={() => changeStep('register-seeker')} className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
                  Sign up
                </button>
              </div>
            </div>
          )}

          {step === 'register-seeker' && (
            <div className="space-y-4 sm:space-y-5">
              <div className="text-center space-y-1">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Create Seeker Account</h2>
                <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm">Join Shivani Tech and start applying today.</p>
              </div>

              <form onSubmit={(e) => handleRegister(e, 'SEEKER', 'login-seeker')} className="space-y-3.5">
                <input type="text" placeholder="Full Name" autoComplete="name" value={name} onChange={(e) => { const val = e.target.value; if (NAME_INPUT_REGEX.test(val)) setName(val); }} className={INPUT_CLASS} required />
                <div className={PHONE_WRAPPER_CLASS}>
                  <div className="flex items-center px-3 border-r border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-700/60 shrink-0">
                    <CountryCodeDropdown value={countryCode} onChange={setCountryCode} className="text-sm bg-transparent" />
                  </div>
                  <input type="tel" inputMode="numeric" maxLength={10} placeholder="Mobile Number" autoComplete="tel" value={phoneNo} onChange={(e) => { const val = e.target.value; if (/^\d{0,10}$/.test(val)) setPhoneNo(val); }} className="w-full min-w-0 px-4 py-3.5 bg-transparent border-none text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none text-sm sm:text-base" required />
                </div>
                <input type="email" inputMode="email" placeholder="Email address" autoCapitalize="none" autoCorrect="off" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={INPUT_CLASS} required />
                <div>
                  <PasswordInput
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    showPassword={showPassword}
                    onToggle={() => setShowPassword(p => !p)}
                    autoComplete="new-password"
                  />
                  <PasswordChecklist password={password} />
                </div>
                <button type="submit" disabled={submitting} className="btn-primary w-full min-h-[48px] disabled:opacity-60">
                  {submitting ? 'Creating Account...' : 'Sign Up'}
                </button>
              </form>

              <div className="text-center text-sm text-slate-600 dark:text-slate-400 pt-1">
                Already have an account?{' '}
                <button type="button" onClick={() => changeStep('login-seeker')} className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
                  Sign in
                </button>
              </div>
            </div>
          )}

          {step === 'login-employer' && (
            <div className="space-y-4 sm:space-y-5">
              <div className="text-center space-y-1">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Sign in as Employer</h2>
                <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm">Manage open positions and shortlisted talent.</p>
              </div>

              <form onSubmit={(e) => handleLogin(e, 'EMPLOYER', '/employer-dashboard')} className="space-y-3.5 sm:space-y-4">
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="email"
                    inputMode="email"
                    placeholder="Email Address"
                    autoCapitalize="none"
                    autoCorrect="off"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`${INPUT_CLASS} pl-11`}
                    required
                  />
                </div>
                <PasswordInput
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  showPassword={showPassword}
                  onToggle={() => setShowPassword(p => !p)}
                  autoComplete="current-password"
                  withIcon
                />
                <div className="flex justify-end">
                  <button type="button" onClick={() => { setCurrentRole('EMPLOYER'); changeStep('forgot-password'); }} className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline py-1">
                    Forgot password?
                  </button>
                </div>
                <button type="submit" disabled={submitting} className="btn-primary w-full min-h-[48px] text-base font-semibold py-3.5 disabled:opacity-60">
                  {submitting ? 'Signing in...' : 'Sign In'}
                </button>
              </form>

              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200 dark:border-slate-700"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-white dark:bg-slate-900 text-slate-400 uppercase font-semibold text-xs tracking-wider">Or</span>
                </div>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={() => startGoogleLogin('EMPLOYER')}
                className="w-full flex items-center justify-center gap-3 px-4 py-3.5 min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/60 transition-colors font-semibold text-slate-700 dark:text-slate-200 shadow-sm disabled:opacity-60"
              >
                <GoogleIcon />
                Continue with Google
              </button>
              <div className="text-center text-sm text-slate-600 dark:text-slate-400 pt-1">
                New company?{' '}
                <button type="button" onClick={() => changeStep('register-employer')} className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
                  Register here
                </button>
              </div>
            </div>
          )}

          {step === 'register-employer' && (
            <div className="space-y-4 sm:space-y-5">
              <div className="text-center space-y-1">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Register Company</h2>
                <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm">Start hiring top verified talent today.</p>
              </div>

              <form onSubmit={(e) => handleRegister(e, 'EMPLOYER', 'login-employer')} className="space-y-3.5">
                <input type="text" placeholder="Your Name" autoComplete="name" value={name} onChange={(e) => { const val = e.target.value; if (NAME_INPUT_REGEX.test(val)) setName(val); }} className={INPUT_CLASS} required />
                <input type="text" placeholder="Company Name" autoComplete="organization" value={companyName} onChange={(e) => setCompanyName(e.target.value)} className={INPUT_CLASS} required />
                <div className={PHONE_WRAPPER_CLASS}>
                  <div className="flex items-center px-3 border-r border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-700/60 shrink-0">
                    <CountryCodeDropdown value={countryCode} onChange={setCountryCode} className="text-sm bg-transparent" />
                  </div>
                  <input type="tel" inputMode="numeric" maxLength={10} placeholder="Mobile Number" autoComplete="tel" value={phoneNo} onChange={(e) => { const val = e.target.value; if (/^\d{0,10}$/.test(val)) setPhoneNo(val); }} className="w-full min-w-0 px-4 py-3.5 bg-transparent border-none text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none text-sm sm:text-base" required />
                </div>
                <input type="email" inputMode="email" placeholder="Work Email" autoCapitalize="none" autoCorrect="off" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={INPUT_CLASS} required />
                <div>
                  <PasswordInput
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    showPassword={showPassword}
                    onToggle={() => setShowPassword(p => !p)}
                    autoComplete="new-password"
                  />
                  <PasswordChecklist password={password} />
                </div>
                <button type="submit" disabled={submitting} className="btn-primary w-full min-h-[48px] disabled:opacity-60">
                  {submitting ? 'Registering...' : 'Register'}
                </button>
              </form>

              <div className="text-center text-sm text-slate-600 dark:text-slate-400 pt-1">
                Already registered?{' '}
                <button type="button" onClick={() => changeStep('login-employer')} className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
                  Sign in
                </button>
              </div>
            </div>
          )}

          {step === 'forgot-password' && (
            <div className="space-y-4 sm:space-y-5">
              <div className="text-center space-y-1">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Reset Password</h2>
                <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm">Enter your registered email to receive a reset link.</p>
              </div>

              <form onSubmit={async (e) => {
                e.preventDefault();
                if (submitting) return;
                setError('');
                setSuccess('');
                const cleanEmail = email.trim().toLowerCase();
                if (!cleanEmail) {
                  showError('Please enter your email.');
                  return;
                }
                setSubmitting(true);
                try {
                  const res = await axios.post('/api/auth/forgot-password', { email: cleanEmail });
                  const msg = typeof res.data === 'string' ? res.data : 'If an account exists with that email, a password reset link has been sent.';
                  setSuccess(msg);
                  toast.success(msg);
                } catch (err) {
                  showError(extractErrorMessage(err, 'Could not process password reset request.'));
                } finally {
                  setSubmitting(false);
                }
              }} className="space-y-4">
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="email"
                    inputMode="email"
                    placeholder="Email Address"
                    autoCapitalize="none"
                    autoCorrect="off"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`${INPUT_CLASS} pl-11`}
                    required
                  />
                </div>

                <button type="submit" disabled={submitting} className="btn-primary w-full min-h-[48px] text-base font-semibold py-3.5 disabled:opacity-60">
                  {submitting ? 'Sending...' : 'Send Reset Link'}
                </button>
              </form>

              <div className="text-center text-sm text-slate-600 dark:text-slate-400 pt-1">
                Remember your password?{' '}
                <button type="button" onClick={() => changeStep(getBackStep())} className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
                  Back to login
                </button>
              </div>
            </div>
          )}

          {step === 'google-register-seeker' && (
            <div className="space-y-4 sm:space-y-5">
              <div className="text-center space-y-1">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Complete Profile</h2>
                <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm">Add your phone number to finish setting up your seeker account.</p>
              </div>

              <form onSubmit={async (e) => {
                e.preventDefault();
                if (submitting) return;
                const trimmedName = name.trim();
                if (trimmedName.length < 2 || !NAME_INPUT_REGEX.test(trimmedName)) {
                  showError('Please enter a valid full name (at least 2 letters).');
                  return;
                }
                if (!/^\d{10}$/.test(phoneNo)) {
                  showError('Mobile number must be exactly 10 digits.');
                  return;
                }
                setError('');
                setSubmitting(true);
                try {
                  const fullPhone = `${countryCode} ${phoneNo}`;
                  const data = await loginWithGoogle(googleToken, 'SEEKER', fullPhone, trimmedName, undefined, 'SEEKER');
                  if (data?.roleMismatch) {
                    showError(`This account is registered as a ${data.actualRole}.`);
                    return;
                  }
                  toast.success('Registration complete! Welcome to Shivani Tech.');
                  onClose();
                  navigate('/seeker-dashboard');
                } catch (err) {
                  showError(extractErrorMessage(err, 'Registration failed.'));
                } finally {
                  setSubmitting(false);
                }
              }} className="space-y-3.5">
                <input type="text" placeholder="Full Name" value={name} onChange={(e) => { const val = e.target.value; if (NAME_INPUT_REGEX.test(val)) setName(val); }} className={INPUT_CLASS} required />
                <input type="email" value={email} disabled className={`${INPUT_CLASS} opacity-70 cursor-not-allowed`} />
                <div className={PHONE_WRAPPER_CLASS}>
                  <div className="flex items-center px-3 border-r border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-700/60 shrink-0">
                    <CountryCodeDropdown value={countryCode} onChange={setCountryCode} className="text-sm bg-transparent" />
                  </div>
                  <input type="tel" inputMode="numeric" maxLength={10} placeholder="Mobile Number" value={phoneNo} onChange={(e) => { const val = e.target.value; if (/^\d{0,10}$/.test(val)) setPhoneNo(val); }} className="w-full min-w-0 px-4 py-3.5 bg-transparent border-none text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none text-sm sm:text-base" required />
                </div>
                <button type="submit" disabled={submitting} className="btn-primary w-full min-h-[48px] disabled:opacity-60">
                  {submitting ? 'Completing...' : 'Complete Registration'}
                </button>
              </form>
            </div>
          )}

          {step === 'google-register-employer' && (
            <div className="space-y-4 sm:space-y-5">
              <div className="text-center space-y-1">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Complete Employer Profile</h2>
                <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm">Provide your company details to finish registration.</p>
              </div>

              <form onSubmit={async (e) => {
                e.preventDefault();
                if (submitting) return;
                const trimmedName = name.trim();
                if (trimmedName.length < 2 || !NAME_INPUT_REGEX.test(trimmedName)) {
                  showError('Please enter a valid full name (at least 2 letters).');
                  return;
                }
                if (companyName.trim().length < 2) {
                  showError('Please enter a valid company name.');
                  return;
                }
                if (!/^\d{10}$/.test(phoneNo)) {
                  showError('Mobile number must be exactly 10 digits.');
                  return;
                }
                setError('');
                setSubmitting(true);
                try {
                  const fullPhone = `${countryCode} ${phoneNo}`;
                  const data = await loginWithGoogle(googleToken, 'EMPLOYER', fullPhone, trimmedName, companyName, 'EMPLOYER');
                  if (data?.pendingApproval) {
                    const msg = data.message || 'Company registered! Your employer account is pending admin approval.';
                    setStep('login-employer');
                    setSuccess(msg);
                    toast.info(msg);
                    return;
                  }
                  if (data?.roleMismatch) {
                    showError(`This account is registered as a ${data.actualRole}.`);
                    return;
                  }
                  if (data && data.token) {
                    toast.success('Registration complete! Welcome to Shivani Tech.');
                    onClose();
                    navigate('/employer-dashboard');
                  } else {
                    const msg = 'Company registered! Your account is pending admin approval.';
                    setStep('login-employer');
                    setSuccess(msg);
                    toast.info(msg);
                  }
                } catch (err) {
                  showError(extractErrorMessage(err, 'Registration failed.'));
                } finally {
                  setSubmitting(false);
                }
              }} className="space-y-3.5">
                <input type="text" placeholder="Your Name" value={name} onChange={(e) => { const val = e.target.value; if (NAME_INPUT_REGEX.test(val)) setName(val); }} className={INPUT_CLASS} required />
                <input type="email" value={email} disabled className={`${INPUT_CLASS} opacity-70 cursor-not-allowed`} />
                <input type="text" placeholder="Company Name" value={companyName} onChange={(e) => setCompanyName(e.target.value)} className={INPUT_CLASS} required />
                <div className={PHONE_WRAPPER_CLASS}>
                  <div className="flex items-center px-3 border-r border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-700/60 shrink-0">
                    <CountryCodeDropdown value={countryCode} onChange={setCountryCode} className="text-sm bg-transparent" />
                  </div>
                  <input type="tel" inputMode="numeric" maxLength={10} placeholder="Mobile Number" value={phoneNo} onChange={(e) => { const val = e.target.value; if (/^\d{0,10}$/.test(val)) setPhoneNo(val); }} className="w-full min-w-0 px-4 py-3.5 bg-transparent border-none text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none text-sm sm:text-base" required />
                </div>
                <button type="submit" disabled={submitting} className="btn-primary w-full min-h-[48px] disabled:opacity-60">
                  {submitting ? 'Completing...' : 'Complete Registration'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default function AuthModalsWithProvider(props) {
  return (
    <GoogleOAuthProvider clientId="409550030080-3us131eki79rkudl2843ocg31m4t5aa9.apps.googleusercontent.com">
      <AuthModals {...props} />
    </GoogleOAuthProvider>
  );
}
