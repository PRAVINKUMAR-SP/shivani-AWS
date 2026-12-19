export interface AppColors {
  isDark: boolean;
  background: string;
  surface: string;
  surfaceAlt: string;
  cardMuted: string;
  border: string;
  borderSubtle: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primaryDark: string;
  indigo: string;
  primarySoft: string;
  primaryBorder: string;
  primaryText: string;
  success: string;
  successSoft: string;
  successBorder: string;
  warning: string;
  warningSoft: string;
  warningBorder: string;
  danger: string;
  dangerSoft: string;
  dangerBorder: string;
  purple: string;
  purpleSoft: string;
  tabBarBg: string;
  tabBarBorder: string;
  overlay: string;
}

export const LIGHT_COLORS: AppColors = {
  isDark: false,
  background: '#f8fafc',
  surface: '#ffffff',
  surfaceAlt: '#f1f5f9',
  cardMuted: '#f8fafc',
  border: '#e2e8f0',
  borderSubtle: '#f1f5f9',
  text: '#0f172a',
  textSecondary: '#475569',
  textMuted: '#64748b',
  primary: '#2563eb',
  primaryDark: '#1d4ed8',
  indigo: '#4f46e5',
  primarySoft: '#eff6ff',
  primaryBorder: '#bfdbfe',
  primaryText: '#1d4ed8',
  success: '#059669',
  successSoft: '#ecfdf5',
  successBorder: '#a7f3d0',
  warning: '#d97706',
  warningSoft: '#fffbeb',
  warningBorder: '#fde68a',
  danger: '#dc2626',
  dangerSoft: '#fef2f2',
  dangerBorder: '#fecaca',
  purple: '#7c3aed',
  purpleSoft: '#f5f3ff',
  tabBarBg: '#ffffff',
  tabBarBorder: '#e2e8f0',
  overlay: 'rgba(15, 23, 42, 0.58)',
};

export const DARK_COLORS: AppColors = {
  isDark: true,
  background: '#0f172a',
  surface: '#1e293b',
  surfaceAlt: '#0b1220',
  cardMuted: 'rgba(15, 23, 42, 0.65)',
  border: '#334155',
  borderSubtle: '#1e293b',
  text: '#f8fafc',
  textSecondary: '#cbd5e1',
  textMuted: '#94a3b8',
  primary: '#3b82f6',
  primaryDark: '#2563eb',
  indigo: '#6366f1',
  primarySoft: 'rgba(37, 99, 235, 0.2)',
  primaryBorder: 'rgba(59, 130, 246, 0.38)',
  primaryText: '#60a5fa',
  success: '#34d399',
  successSoft: 'rgba(16, 185, 129, 0.16)',
  successBorder: 'rgba(16, 185, 129, 0.35)',
  warning: '#fbbf24',
  warningSoft: 'rgba(245, 158, 11, 0.16)',
  warningBorder: 'rgba(245, 158, 11, 0.35)',
  danger: '#f87171',
  dangerSoft: 'rgba(239, 68, 68, 0.16)',
  dangerBorder: 'rgba(239, 68, 68, 0.35)',
  purple: '#a78bfa',
  purpleSoft: 'rgba(139, 92, 246, 0.18)',
  tabBarBg: '#0f172a',
  tabBarBorder: '#1e293b',
  overlay: 'rgba(2, 6, 23, 0.72)',
};

export function getStatusStyle(status: string | undefined, colors: AppColors) {
  const normalized = (status || 'PENDING').toUpperCase();
  if (normalized === 'SHORTLISTED' || normalized === 'ACCEPTED' || normalized === 'APPROVED') {
    return {
      bg: colors.successSoft,
      border: colors.successBorder,
      text: colors.success,
    };
  }
  if (normalized === 'RESUME VIEWED') {
    return {
      bg: colors.primarySoft,
      border: colors.primaryBorder,
      text: colors.primaryText,
    };
  }
  if (normalized === 'CONTACT VIEWED') {
    return {
      bg: colors.purpleSoft,
      border: colors.isDark ? 'rgba(167,139,250,0.35)' : '#ddd6fe',
      text: colors.purple,
    };
  }
  if (normalized === 'REJECTED' || normalized === 'DECLINED') {
    return {
      bg: colors.dangerSoft,
      border: colors.dangerBorder,
      text: colors.danger,
    };
  }
  return {
    bg: colors.warningSoft,
    border: colors.warningBorder,
    text: colors.warning,
  };
}
