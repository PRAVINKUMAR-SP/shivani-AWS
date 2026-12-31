import React, { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Lock, Eye, EyeOff, CheckCircle, AlertCircle } from 'lucide-react';
import { toast } from 'react-toastify';
import axios from 'axios';
import Seo from '../components/Seo';

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{6,}$/;

export default function ResetPasswordPage({ onLoginClick }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!token) {
      const msg = 'Invalid or missing password reset token.';
      setError(msg);
      toast.error(msg);
      return;
    }
    if (!PASSWORD_REGEX.test(password)) {
      const msg = 'Password must be 6+ characters with uppercase, lowercase, a number, and a special character.';
      setError(msg);
      toast.error(msg);
      return;
    }
    if (password !== confirmPassword) {
      const msg = 'Passwords do not match.';
      setError(msg);
      toast.error(msg);
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await axios.post('/api/auth/reset-password', { token, password });
      setDone(true);
      toast.success('Password updated successfully! You can now sign in.');
    } catch (err) {
      const data = err?.response?.data;
      const msg = typeof data === 'string' ? data : data?.message || 'Could not reset password.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-80px)] bg-slate-50 dark:bg-[#0f172a] flex items-center justify-center p-4 transition-colors duration-300">
      <Seo
        title="Reset Password | Shivani Technologies"
        description="Reset your Shivani Technologies account password securely."
        path="/reset-password"
        noindex={true}
      />
      <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-3xl shadow-xl max-w-md w-full p-6 sm:p-8 space-y-5">
        {done ? (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 flex items-center justify-center mx-auto">
              <CheckCircle className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Password Updated</h1>
            <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">
              Your password has been changed successfully. You can now sign in with your new credentials.
            </p>
            <button
              type="button"
              onClick={() => {
                navigate('/');
                if (onLoginClick) onLoginClick();
              }}
              className="w-full min-h-[48px] btn-primary"
            >
              Sign In
            </button>
          </div>
        ) : !token ? (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Invalid Reset Link</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              This password reset link is incomplete or expired. Please request a new reset email.
            </p>
            <Link to="/" className="inline-flex items-center justify-center w-full min-h-[48px] btn-primary">
              Return to Home
            </Link>
          </div>
        ) : (
          <>
            <div className="text-center space-y-1.5">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Set New Password</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Choose a strong password for your Shivani Tech account.
              </p>
            </div>

            {error && (
              <div className="text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-3 rounded-xl border border-red-200 dark:border-red-800/50">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="New Password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pl-11 pr-11"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(p => !p)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 w-9 h-9 flex items-center justify-center rounded-lg"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Confirm New Password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="input-field"
                  required
                />
              </div>
              <button type="submit" disabled={submitting} className="w-full min-h-[48px] btn-primary disabled:opacity-60">
                {submitting ? 'Updating...' : 'Reset Password'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
