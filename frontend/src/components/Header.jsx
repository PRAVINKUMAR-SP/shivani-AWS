import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Moon, Sun, User as UserIcon, LogOut, Shield, Briefcase, Menu, X, CheckCircle, Bell, Compass, Building2, Wrench, IndianRupee, PhoneCall, Home, Award, Download, BookOpen } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { Capacitor } from '@capacitor/core';
import { toast } from 'react-toastify';
import { getInitials } from '../utils/helpers';
import { subscribeLiveSync } from '../utils/liveSync';
import { trackEvent } from '../utils/analytics';

const Header = ({ onLoginClick }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dashboardSidebarOpen, setDashboardSidebarOpen] = useState(false);
  const [testCompleted, setTestCompleted] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const dropdownRef = useRef(null);
  const isDashboardRoute = location.pathname.includes('-dashboard');

  useEffect(() => {
    const syncHeaderState = () => {
      if (user && (user.role === 'SEEKER' || user.role === 'ADMIN')) {
        axios.get('/api/test/status')
          .then(res => setTestCompleted(Boolean(res.data?.completed)))
          .catch(() => {});

        axios.get('/api/seeker/notifications')
          .then(res => {
            const unread = Array.isArray(res.data) ? res.data.filter(n => !n.read).length : 0;
            setUnreadNotifications(unread);
          })
          .catch(() => {});
      } else {
        setUnreadNotifications(0);
      }
    };

    syncHeaderState();
    return subscribeLiveSync(syncHeaderState, { intervalMs: 25000, minGapMs: 1200 });
  }, [user, location.pathname]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setDashboardSidebarOpen(false);
    setRoleMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    if (window.innerWidth < 1024) {
      document.body.style.overflow = 'hidden';
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        document.body.style.overflow = prevOverflow;
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const handleSidebarSync = (e) => {
      if (typeof e.detail?.open === 'boolean') {
        setDashboardSidebarOpen(e.detail.open);
      }
    };
    const handleUnreadSync = (e) => {
      if (typeof e.detail?.count === 'number') {
        setUnreadNotifications(e.detail.count);
      }
    };
    window.addEventListener('dashboard-sidebar-state', handleSidebarSync);
    window.addEventListener('seeker-unread-count', handleUnreadSync);
    return () => {
      window.removeEventListener('dashboard-sidebar-state', handleSidebarSync);
      window.removeEventListener('seeker-unread-count', handleUnreadSync);
    };
  }, []);

  const getAdminViewText = () => {
    if (location.pathname.includes('employer')) return 'Employer';
    if (location.pathname.includes('seeker')) return 'Seeker';
    return 'Admin';
  };

  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setRoleMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const getUserInitials = () => {
    if (user.name) return getInitials(user.name);
    return user.email.substring(0, 2).toUpperCase();
  };

  const getDashboardPath = () => {
    if (!user) return '/';
    if (user.role === 'SEEKER') return '/seeker-dashboard';
    if (user.role === 'EMPLOYER') return '/employer-dashboard';
    return '/admin-dashboard';
  };

  const handleNotificationClick = () => {
    if (isDashboardRoute) {
      window.dispatchEvent(new CustomEvent('open-notifications'));
    } else if (user.role === 'SEEKER') {
      navigate('/seeker-dashboard?tab=notifications');
    } else if (user.role === 'EMPLOYER') {
      navigate('/employer-dashboard?tab=Applicants');
    } else {
      navigate('/admin-dashboard?tab=messages');
    }
  };

  const navLinks = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/jobs', label: 'Explore Jobs', icon: Compass },
    { to: '/jobs-in-chennai', label: 'Jobs in Chennai', icon: Briefcase },
    { to: '/career-guides', label: 'Career Guides', icon: BookOpen },
    { to: '/companies', label: 'Companies', icon: Building2 },
    { to: '/services', label: 'Services', icon: Wrench },
    { to: '/financial', label: 'Financial', icon: IndianRupee },
    { to: '/contact', label: 'Contact Us', icon: PhoneCall },
  ];

  const drawerOpen = isDashboardRoute ? dashboardSidebarOpen : mobileMenuOpen;

  const publicMobileSidebar = !isDashboardRoute && createPortal(
    <div
      aria-hidden={!mobileMenuOpen}
      data-open={mobileMenuOpen ? 'true' : 'false'}
      className="lg:hidden fixed inset-0 z-[100] drawer-portal"
    >
      <div
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 bg-slate-900/55 sm:backdrop-blur-[2px] transition-opacity duration-300 ease-out ${mobileMenuOpen ? 'opacity-100' : 'opacity-0'
          }`}
      />
      <aside
        role="dialog"
        aria-modal={mobileMenuOpen}
        aria-label="Mobile Navigation"
        className={`fixed inset-y-0 left-0 w-[82%] max-w-[300px] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="flex justify-between items-center mb-5 pb-3.5 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <Link to="/" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2.5 min-w-0">
            <img src="/logo.webp" alt="Shivani Technologies" width="32" height="32" decoding="async" className="w-8 h-8 rounded-full shrink-0" />
            <span className="font-extrabold text-base text-blue-700 dark:text-blue-400 uppercase tracking-tight truncate">Shivani Tech</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
            className="p-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-300 dark:hover:text-white transition-colors min-w-[38px] min-h-[38px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {user && (
          <Link
            to={getDashboardPath()}
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 p-3 mb-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700 shrink-0"
          >
            <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-full flex items-center justify-center font-bold text-sm shrink-0">
              {getUserInitials()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{user.name || user.email}</div>
              <div className="text-xs font-medium text-blue-600 dark:text-blue-400">Open {user.role.toLowerCase()} dashboard</div>
            </div>
          </Link>
        )}

        <nav className="space-y-1">
          {navLinks.map(({ to, label, icon: Icon }) => {
            const isActive = to === '/'
              ? location.pathname === '/'
              : location.pathname === to || (to === '/jobs' && location.pathname.startsWith('/jobs'));
            return (
              <Link
                key={to}
                to={to}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm sm:text-base font-semibold transition-colors ${isActive
                  ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
              >
                <Icon className="w-5 h-5 shrink-0 opacity-80" />
                <span className="flex-1">{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2 flex-1">
          <div className="px-3 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            Skill Assessment
          </div>
          <Link
            to="/test"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-3 px-3.5 py-3 rounded-2xl border transition-all ${
              location.pathname === '/test'
                ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-700 text-blue-700 dark:text-blue-300'
                : 'bg-gradient-to-r from-blue-50/80 to-indigo-50/70 dark:from-slate-800/90 dark:to-slate-800 border-blue-100 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-blue-300 dark:hover:border-blue-600'
            }`}
          >
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Award className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold truncate">Skill Assessments</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {user && user.role === 'SEEKER' && testCompleted ? 'Completed • View or Retake' : '20-question domain tests'}
              </div>
            </div>
            {user && user.role === 'SEEKER' && testCompleted && (
              <CheckCircle className="w-4 h-4 text-green-500 shrink-0" title="Completed" />
            )}
          </Link>
          {!Capacitor.isNativePlatform() && (
            <a
              href="/shivani-app.apk"
              download="ShivaniTech.apk"
              onClick={() => {
                trackEvent('download_app', { source: 'mobile_drawer' });
                toast.info('Downloading latest Shivani Tech Android App...');
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-3 px-3.5 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white transition-colors"
            >
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Download className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold truncate">Get Android App</div>
                <div className="text-[11px] text-slate-300 truncate">Download latest APK</div>
              </div>
            </a>
          )}
        </div>

        <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => { logout(); setMobileMenuOpen(false); }}
              className="px-3.5 py-3 rounded-xl text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 text-sm sm:text-base font-semibold flex items-center gap-2.5 w-full text-left"
            >
              <LogOut className="w-5 h-5" /> Logout
            </button>
          ) : (
            <button
              type="button"
              onClick={() => { setMobileMenuOpen(false); onLoginClick(); }}
              className="w-full btn-primary py-3 text-center text-sm font-semibold"
            >
              Sign in / Register
            </button>
          )}
        </div>
      </aside>
    </div>,
    document.body
  );

  return (
    <>
      <header className="glass-header fixed top-0 left-0 right-0 z-[60] pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] w-full transition-all duration-200">
        <div className="px-3 sm:px-6 lg:px-8 w-full h-16 lg:h-20 flex justify-between items-center relative">
          {/* Left Section: Mobile Menu Button & Brand Logo & Nav */}
          <div className="flex items-center gap-2 sm:gap-4 lg:gap-6 xl:gap-8 shrink-0 min-w-0">
            <div className="flex items-center lg:hidden">
              <button
                type="button"
                aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={drawerOpen}
                onClick={() => {
                  if (isDashboardRoute) {
                    window.dispatchEvent(new CustomEvent('toggle-dashboard-sidebar'));
                  } else {
                    setMobileMenuOpen((prev) => !prev);
                  }
                }}
                className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white p-2 -ml-1 rounded-xl hover:bg-slate-100/80 dark:hover:bg-slate-800 transition-colors min-w-[42px] min-h-[42px] flex items-center justify-center"
              >
                {drawerOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>

            <Link to="/" className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
              <img src="/logo.webp" alt="Shivani Technologies Logo" width="40" height="40" decoding="async" className="h-9 lg:h-10 w-9 lg:w-10 rounded-full shrink-0 shadow-sm" />
              <span className="text-[15px] font-extrabold text-blue-700 dark:text-blue-400 uppercase tracking-tight sm:hidden truncate">Shivani Tech</span>
              <span className="text-lg sm:text-xl font-bold text-blue-700 dark:text-blue-400 uppercase tracking-tight hidden sm:block transition-colors whitespace-nowrap">Shivani Technologies</span>
            </Link>

            <nav className="hidden lg:flex lg:items-center lg:space-x-4 xl:space-x-8 shrink-0">
              <Link to="/companies" className={`inline-flex items-center text-sm xl:text-base font-semibold transition-colors whitespace-nowrap ${location.pathname === '/companies' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'}`}>
                Companies
              </Link>
              <Link to="/services" className={`inline-flex items-center text-sm xl:text-base font-semibold transition-colors whitespace-nowrap ${location.pathname === '/services' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'}`}>
                Services
              </Link>
              <Link to="/financial" className={`inline-flex items-center text-sm xl:text-base font-semibold transition-colors whitespace-nowrap ${location.pathname === '/financial' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'}`}>
                Financial
              </Link>
              <Link to="/career-guides" className={`inline-flex items-center text-sm xl:text-base font-semibold transition-colors whitespace-nowrap ${location.pathname.startsWith('/career-guides') ? 'text-blue-600 dark:text-blue-400' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'}`}>
                Guides
              </Link>
              <Link to="/contact" className={`inline-flex items-center text-sm xl:text-base font-semibold transition-colors whitespace-nowrap ${location.pathname === '/contact' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'}`}>
                Contact Us
              </Link>
              <Link to="/test" className={`inline-flex items-center gap-1 text-sm xl:text-base font-semibold transition-colors whitespace-nowrap ${location.pathname === '/test' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'}`}>
                Skill Assessments {user && user.role === 'SEEKER' && testCompleted && <CheckCircle className="w-4 h-4 text-green-500" title="Completed" />}
              </Link>
            </nav>
          </div>

          {/* Right Section */}
          <div className="flex items-center gap-1 sm:gap-2 lg:gap-4 ml-auto lg:ml-0 shrink-0">
            {!Capacitor.isNativePlatform() && (
              <a
                href="/shivani-app.apk"
                download="ShivaniTech.apk"
                onClick={() => {
                  trackEvent('download_app', { source: 'header' });
                  toast.info('Downloading latest Shivani Tech Android App...');
                }}
                className="hidden xl:inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition-colors shadow-sm"
                title="Download Latest Android APK"
              >
                <Download className="w-3.5 h-3.5" />
                Get App
              </a>
            )}
            {user && user.role === 'ADMIN' && (
              <div className="relative hidden lg:block" ref={dropdownRef}>
                <button
                  onClick={() => setRoleMenuOpen(!roleMenuOpen)}
                  className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-700 hover:to-fuchsia-700 text-white px-4 py-1.5 rounded-lg font-semibold text-sm shadow-sm transition-all duration-300"
                  title="Switch Portal"
                >
                  <Shield className="w-4 h-4" />
                  <span>{getAdminViewText()}</span>
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform ${roleMenuOpen ? 'rotate-180' : ''}`}><path d="m6 9 6 6 6-6" /></svg>
                </button>
                {roleMenuOpen && (
                  <div className="absolute top-full mt-2 right-0 bg-white dark:bg-slate-900 shadow-xl rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden w-52 z-50 py-1">
                    <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Switch Portal</div>
                    <Link to="/admin-dashboard" onClick={() => setRoleMenuOpen(false)} className={`flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium transition-colors ${location.pathname.includes('/admin-dashboard') ? 'bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 font-bold' : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-purple-600'}`}>
                      <Shield className="w-4 h-4 text-purple-600 dark:text-purple-400" /> Admin Dashboard
                    </Link>
                    <Link to="/employer-dashboard" onClick={() => setRoleMenuOpen(false)} className={`flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium transition-colors ${location.pathname.includes('/employer-dashboard') ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 font-bold' : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-blue-600'}`}>
                      <Briefcase className="w-4 h-4 text-blue-600 dark:text-blue-400" /> Employer Dashboard
                    </Link>
                    <Link to="/seeker-dashboard" onClick={() => setRoleMenuOpen(false)} className={`flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium transition-colors ${location.pathname.includes('/seeker-dashboard') ? 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300 font-bold' : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-green-600'}`}>
                      <UserIcon className="w-4 h-4 text-green-600 dark:text-green-400" /> Seeker Dashboard
                    </Link>
                  </div>
                )}
              </div>
            )}

            {user && (
              <button
                type="button"
                aria-label="Notifications"
                onClick={handleNotificationClick}
                className="text-slate-500 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400 p-2 rounded-full hover:bg-slate-100/80 dark:hover:bg-slate-800 transition-colors relative min-w-[40px] min-h-[40px] flex items-center justify-center"
              >
                <Bell className="w-5 h-5" />
                {unreadNotifications > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white dark:ring-slate-900">
                    {unreadNotifications > 9 ? '9+' : unreadNotifications}
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={() => setIsDark(!isDark)}
              className="text-slate-500 hover:text-slate-700 dark:text-slate-300 dark:hover:text-white p-2 rounded-full hover:bg-slate-100/80 dark:hover:bg-slate-800 transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
            >
              {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {user ? (
              <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-3">
                {user.role === 'EMPLOYER' && (
                  <Link to="/employer-dashboard" className="hidden sm:flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-3 sm:px-4 py-1.5 rounded-lg font-semibold text-xs sm:text-sm transition-colors">
                    <Briefcase className="w-4 h-4" /> Employer
                  </Link>
                )}

                <Link to={getDashboardPath()} aria-label="Go to dashboard" className="text-slate-700 font-medium hover:text-blue-600 flex items-center justify-center min-w-[40px] min-h-[40px] rounded-full">
                  <div className="w-9 h-9 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-full flex items-center justify-center font-bold text-xs sm:text-sm shadow-sm ring-2 ring-white/40 dark:ring-slate-800">
                    {getUserInitials()}
                  </div>
                </Link>
                <button
                  type="button"
                  aria-label="Logout"
                  onClick={logout}
                  className="text-slate-400 hover:text-red-500 dark:text-slate-300 dark:hover:text-red-400 transition-colors p-2 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20 hidden sm:flex items-center justify-center"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onLoginClick}
                className="inline-flex items-center justify-center min-h-[40px] bg-blue-600 hover:bg-blue-700 text-white sm:bg-transparent sm:hover:bg-blue-50 sm:text-blue-600 dark:sm:text-blue-400 dark:sm:hover:bg-blue-900/30 font-bold text-sm sm:text-base px-4 sm:px-5 py-2 rounded-xl transition-colors whitespace-nowrap shadow-sm sm:shadow-none"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>
      {publicMobileSidebar}
    </>
  );
};

export default Header;
