import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { X, Compass, Building2, Wrench, IndianRupee, PhoneCall, CheckCircle, Home, LogOut, Award } from 'lucide-react';

const PORTAL_SHORTCUTS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/jobs', label: 'Explore Jobs', icon: Compass },
  { to: '/companies', label: 'Companies', icon: Building2 },
  { to: '/services', label: 'Services', icon: Wrench },
  { to: '/financial', label: 'Financial', icon: IndianRupee },
  { to: '/contact', label: 'Contact Us', icon: PhoneCall },
];

/**
 * Responsive sidebar shell:
 * - Desktop (lg+): sticky left rail inside the dashboard flex layout.
 * - Mobile (< lg): rendered into document.body via a portal so ancestor
 *   backdrop-filter/overflow containers cannot clip or trap the drawer.
 */
const DashboardSidebar = ({
  isOpen,
  onClose,
  title = 'Menu',
  includePortalLinks = true,
  showSkillAssessment = false,
  skillAssessmentCompleted = false,
  onLogout,
  children,
}) => {
  const location = useLocation();

  const skillAssessmentBlock = showSkillAssessment && (
    <div className="pt-4 mt-2 border-t border-slate-100 dark:border-slate-800 space-y-2 shrink-0">
      <div className="px-3 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
        Skill Assessment
      </div>
      <Link
        to="/test"
        onClick={onClose}
        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl border transition-all ${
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
            {skillAssessmentCompleted ? 'Completed • Retake' : 'Take domain test'}
          </div>
        </div>
        {skillAssessmentCompleted && (
          <CheckCircle className="w-4 h-4 text-green-500 shrink-0" title="Completed" />
        )}
      </Link>
    </div>
  );

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    if (window.innerWidth < 1024) {
      document.body.style.overflow = 'hidden';
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        document.body.style.overflow = prevOverflow;
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [isOpen, onClose]);

  const mobileDrawer = createPortal(
    <div
      aria-hidden={!isOpen}
      data-open={isOpen ? 'true' : 'false'}
      className="lg:hidden fixed inset-0 z-[100] drawer-portal"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 bg-slate-900/55 sm:backdrop-blur-[2px] transition-opacity duration-300 ease-out ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Slide-in Drawer */}
      <aside
        role="dialog"
        aria-modal={isOpen}
        aria-label={title}
        className={`fixed inset-y-0 left-0 w-[82%] max-w-[300px] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex justify-between items-center mb-5 pb-3.5 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/logo.webp" alt="Shivani Technologies Logo" width="32" height="32" decoding="async" className="w-8 h-8 rounded-full shrink-0" />
            <span className="font-bold text-lg text-slate-900 dark:text-white truncate">{title}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="p-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-300 dark:hover:text-white transition-colors min-w-[38px] min-h-[38px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 flex flex-col min-h-0">
          {children}
          {skillAssessmentBlock}

          {includePortalLinks && (
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-1 shrink-0">
              <div className="px-3 mb-2 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Explore Portal
              </div>
              {PORTAL_SHORTCUTS.map(({ to, label, icon: Icon }) => {
                const isActive = location.pathname === to;
                return (
                  <Link
                    key={to}
                    to={to}
                    onClick={onClose}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </div>
          )}

          {onLogout && (
            <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 font-semibold text-sm transition-colors"
              >
                <LogOut className="w-5 h-5 shrink-0" />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </aside>
    </div>,
    document.body
  );

  return (
    <>
      {mobileDrawer}
      <aside className="hidden lg:flex lg:fixed lg:top-[calc(5rem+env(safe-area-inset-top))] lg:left-[env(safe-area-inset-left)] lg:bottom-0 lg:w-64 lg:z-[40] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex-col p-4 overflow-y-auto overscroll-contain shrink-0">
        {children}
        {skillAssessmentBlock}
      </aside>
    </>
  );
};

export default DashboardSidebar;
