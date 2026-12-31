import React, { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import Seo from '../components/Seo';

const MobileAuth = () => {
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const role = searchParams.get('role') || localStorage.getItem('mobile_auth_role') || 'SEEKER';
  const { loginWithGoogle } = useAuth();
  const [returnUrl, setReturnUrl] = useState('');

  const handleGoogleResponse = useCallback(async (accessToken) => {
    try {
      const data = await loginWithGoogle(accessToken, role);
      if (data && data.token) {
        let url = `shivaniapp://login?token=${data.token}&role=${data.role}`;
        if (data.companyName) {
          url += `&companyName=${encodeURIComponent(data.companyName)}`;
        }
        setReturnUrl(url);
        toast.success('Signed in with Google! Returning to app...');
        window.location.href = url;
      } else if (data && (data.requireDetails || data.pendingApproval)) {
        toast.error(data.pendingApproval
          ? (data.message || "Your employer account is pending admin approval.")
          : "Please register your account first on the website before logging into the app via Google.");
        const errCode = data.pendingApproval ? 'pending_approval' : 'not_registered';
        const url = `shivaniapp://login?error=${errCode}`;
        setReturnUrl(url);
        toast.success('Signed in with Google! Returning to app...');
        window.location.href = url;
      }
    } catch (err) {
      const msg = typeof err?.response?.data === 'string'
        ? err.response.data
        : err?.response?.data?.message || 'Login failed. Please try again.';
      toast.error(msg);
      setLoading(false);
    }
  }, [loginWithGoogle, role]);

  useEffect(() => {
    if (searchParams.get('role')) {
      localStorage.setItem('mobile_auth_role', searchParams.get('role'));
    }

    const hash = window.location.hash;
    if (hash && hash.includes('access_token=')) {
      setLoading(true);
      const params = new URLSearchParams(hash.substring(1));
      const accessToken = params.get('access_token');

      if (accessToken) {
        handleGoogleResponse(accessToken);
      } else {
        setLoading(false);
      }
    }
  }, [handleGoogleResponse, searchParams]);

  const handleGoogleLogin = () => {
    toast.info('Redirecting to Google Sign-In...');
    localStorage.setItem('mobile_auth_role', role);
    const clientId = '409550030080-3us131eki79rkudl2843ocg31m4t5aa9.apps.googleusercontent.com';
    const redirectUri = 'https://shivanitech.in/mobile-auth';
    const scope = 'email profile';
    const url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=${encodeURIComponent(scope)}`;
    window.location.href = url;
  };

  return (
    <div className="min-h-[calc(100dvh-80px)] bg-slate-50 dark:bg-[#0f172a] flex items-center justify-center p-4 transition-colors duration-300">
      <Seo title="Mobile Sign In | Shivani Technologies" path="/mobile-auth" noindex={true} />
      <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-3xl shadow-xl max-w-md w-full p-6 sm:p-8 text-center space-y-6">
        <img src="/logo.webp" alt="Shivani Technologies" width="64" height="64" decoding="async" className="w-16 h-16 rounded-full mx-auto shadow-sm" />
        <div className="space-y-2">
          <div className="inline-flex items-center px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-bold uppercase tracking-wider">
            {role === 'EMPLOYER' ? 'Employer Portal' : 'Job Seeker Portal'}
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Sign in to App</h1>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">
            Tap below to securely authenticate with Google and return to the Shivani Tech app.
          </p>
        </div>
        {returnUrl ? (
          <div className="space-y-4">
            <div className="p-4 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800/50 rounded-xl text-sm">
              Authentication successful! If you are not automatically redirected, please click the button below.
            </div>
            <button
              type="button"
              onClick={() => { window.location.href = returnUrl; }}
              className="w-full btn-primary"
            >
              Return to App
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 px-4 py-3.5 min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors font-semibold text-slate-700 dark:text-slate-200 shadow-sm disabled:opacity-50"
          >
            {loading ? 'Processing...' : 'Continue with Google'}
          </button>
        )}
        <div className="pt-2">
          <Link to="/" className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-medium text-blue-600 dark:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors">
            Return to Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default MobileAuth;
