export type UserRole = 'SEEKER' | 'EMPLOYER' | 'ADMIN';

export function isSeekerAccessRole(role?: UserRole | string | null): boolean {
  const normalized = (role || '').toUpperCase();
  return normalized === 'SEEKER' || normalized === 'ADMIN';
}

export type ApplicationStatus =
  | 'PENDING'
  | 'RESUME VIEWED'
  | 'CONTACT VIEWED'
  | 'SHORTLISTED'
  | 'ACCEPTED'
  | 'REJECTED';

export interface UserSession {
  id?: number;
  email: string;
  role: UserRole;
  name?: string;
  companyName?: string;
}

export interface UserProfile {
  id?: number;
  name: string;
  email?: string;
  phoneNo?: string;
  resumeUrl?: string;
  profilePicUrl?: string;
  jobRole?: string;
  location?: string;
  skills?: string;
  collegeName?: string;
  course?: string;
  department?: string;
  cgpa?: string;
  aboutMe?: string;
  companyName?: string;
  companyDescription?: string;
}

export interface EmployerBrief {
  id?: number;
  name?: string;
  email?: string;
  companyName?: string;
  companyDescription?: string;
  location?: string;
  profilePicUrl?: string;
}

export interface Job {
  id: number;
  title: string;
  company: string;
  location?: string;
  salary?: string;
  type?: string;
  description?: string;
  tags?: string[];
  postedAt?: string;
  employer?: EmployerBrief;
}

export interface Application {
  id: number;
  job?: Job;
  seeker?: UserProfile & { email?: string };
  status?: string;
  appliedAt?: string;
}

export interface SavedJob {
  id: number;
  job?: Job;
  savedAt?: string;
}

export interface NotificationItem {
  id: number;
  title?: string;
  message: string;
  type?: string;
  jobId?: number;
  applicationId?: number;
  targetScreen?: string;
  soundKey?: string;
  read: boolean;
  createdAt?: string;
}

export interface Invite {
  id: number;
  employer?: EmployerBrief;
  job?: Job;
  message?: string;
  status: string;
  createdAt?: string;
}

export interface SeekerStats {
  appliedCount: number;
  shortlistedCount: number;
  matchingCount: number;
}

export interface EmployerStats {
  activeListings: number;
  totalApplications: number;
  shortlistedCount?: number;
}

export interface CompanySummary {
  id?: number;
  companyName?: string;
  name?: string;
  companyDescription?: string;
  location?: string;
  profilePicUrl?: string;
}

export interface TestQuestion {
  q: string;
  options: string[];
  ans: number;
}

export interface AssessmentCategory {
  id: string;
  title: string;
  color: string;
  bgLight: string;
  bgDark: string;
  qBank: TestQuestion[];
}
