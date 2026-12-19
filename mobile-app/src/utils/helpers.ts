import { API_BASE_URL } from '../config/api';
import { UserProfile } from '../types/models';

export interface ProfileCompletionResult {
  percentage: number;
  missingSections: string[];
}

export function calculateProfileCompletion(
  profile: UserProfile,
  userEmail?: string | null
): ProfileCompletionResult {
  const hasEmail = Boolean(userEmail?.trim() || profile.email?.trim());
  const hasName = Boolean(profile.name?.trim());
  const hasPhone = Boolean(profile.phoneNo?.trim());
  const hasResume = Boolean(profile.resumeUrl?.trim());
  const hasSkills = Boolean(profile.skills?.trim());
  const hasJobRole = Boolean(profile.jobRole?.trim());
  const hasLocation = Boolean(profile.location?.trim());
  const hasCollege = Boolean(profile.collegeName?.trim());
  const hasCourse = Boolean(profile.course?.trim());
  const hasDept = Boolean(profile.department?.trim());
  const hasCgpa = Boolean(profile.cgpa?.trim());
  const hasAbout = Boolean(profile.aboutMe?.trim());

  const checks = [
    hasEmail,
    hasName,
    hasPhone,
    hasResume,
    hasSkills,
    hasJobRole,
    hasLocation,
    hasCollege,
    hasCourse,
    hasDept,
    hasCgpa,
    hasAbout,
  ];
  const filled = checks.filter(Boolean).length;
  const percentage = Math.round((filled / checks.length) * 100);

  const missingSections: string[] = [];
  if (!hasSkills) {
    missingSections.push('Top Skills');
  }
  if (!hasCollege || !hasCourse || !hasDept || !hasCgpa) {
    missingSections.push('Education');
  }
  if (!hasResume) {
    missingSections.push('Resume');
  }
  if (!hasJobRole) {
    missingSections.push('Job Role');
  }
  if (!hasAbout) {
    missingSections.push('About Me');
  }
  if (!hasName || !hasPhone || !hasLocation || !hasEmail) {
    missingSections.push('Basic Details');
  }

  return { percentage, missingSections };
}

export const getInitials = (name?: string | null): string => {
  if (!name || !name.trim()) {
    return 'U';
  }
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return name.trim().substring(0, 2).toUpperCase();
};

export const resolveAssetUrl = (url?: string | null): string => {
  if (!url) {
    return '';
  }
  const normalized = url
    .replace(/^https?:\/\/localhost:\d+/i, '')
    .replace(/^\/uploads\//, '/api/uploads/');
  if (/^https?:\/\//i.test(normalized)) {
    return normalized;
  }
  if (normalized.startsWith('/')) {
    return `${API_BASE_URL}${normalized}`;
  }
  return `${API_BASE_URL}/${normalized}`;
};

export const formatSalaryDisplay = (salary?: string | null): string => {
  if (!salary || !String(salary).trim()) {
    return 'Not disclosed';
  }
  const raw = String(salary).trim();
  const monthlyMatch = raw.match(/^(\d[\d,]*)\s*(monthly|per month|\/mo|pm)$/i);
  if (monthlyMatch) {
    const num = Number(monthlyMatch[1].replace(/,/g, ''));
    if (!Number.isNaN(num)) {
      return `₹${num.toLocaleString('en-IN')} / mo`;
    }
  }
  const annualMatch = raw.match(/^(\d[\d,.]*(?:\s*-\s*\d[\d,.]*)?)\s*(lpa|yearly|per annum|pa)$/i);
  if (annualMatch) {
    return `₹${annualMatch[1].trim()} LPA`;
  }
  if (/^[₹$]/.test(raw)) {
    return raw;
  }
  if (/^\d/.test(raw)) {
    return `₹${raw}`;
  }
  return raw;
};

export const formatPostedDate = (postedAt?: string | null, fallbackTime?: string): string => {
  if (fallbackTime) {
    return fallbackTime;
  }
  if (!postedAt) {
    return 'Recently';
  }
  const date = new Date(postedAt);
  if (Number.isNaN(date.getTime())) {
    return 'Recently';
  }
  const diffDays = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) {
    return 'Today';
  }
  if (diffDays === 1) {
    return '1d ago';
  }
  if (diffDays <= 14) {
    return `${diffDays}d ago`;
  }
  return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
};

export function extractErrorMessage(err: unknown, fallback: string): string {
  const anyErr = err as { response?: { data?: unknown }; message?: string };
  const data = anyErr?.response?.data;
  if (typeof data === 'string' && data.trim()) {
    return data;
  }
  if (data && typeof data === 'object') {
    const obj = data as { message?: string; error?: string };
    if (typeof obj.message === 'string' && obj.message.trim()) {
      return obj.message;
    }
    if (typeof obj.error === 'string' && obj.error.trim()) {
      return obj.error;
    }
  }
  if (anyErr?.message && !anyErr.message.includes('status code')) {
    return anyErr.message;
  }
  return fallback;
}
