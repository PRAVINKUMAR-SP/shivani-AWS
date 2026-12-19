import { DeviceEventEmitter, NativeModules, Platform } from 'react-native';
import { apiClient } from '../config/api';
import { isSeekerAccessRole, Job, NotificationItem, UserSession } from '../types/models';
import { emitDataSync } from './dataSync';

export type NotificationSoundCategory = 'welcome' | 'job' | 'status' | 'admin' | 'digest';

export interface NotificationClickPayload {
  targetScreen: string;
  type: string;
  jobId: number;
  notificationId: number;
  title?: string;
  body?: string;
}

export interface DigestSchedules {
  daily: boolean;
  weekly: boolean;
  monthly: boolean;
}

export interface NotificationReliabilityStatus {
  notificationsEnabled: boolean;
  batteryUnrestricted: boolean;
  exactAlarmsAllowed: boolean;
}

interface NativeNotificationBridge {
  syncSession?: (
    token: string,
    email: string,
    name: string,
    role: string,
    jobRole: string,
    location: string
  ) => void;
  clearSession?: () => void;
  armPendingWelcome?: (name: string, location: string) => void;
  scheduleWelcomeAfterDelay?: (name: string, location: string, delayMs: number) => void;
  setDigestSchedules?: (
    daily: boolean,
    weekly: boolean,
    monthly: boolean
  ) => Promise<DigestSchedules>;
  getDigestSchedules?: () => Promise<DigestSchedules>;
  updateLastSeenIds?: (lastNotificationId: number, lastJobId: number) => void;
  showLocalNotification?: (
    title: string,
    body: string,
    category: string,
    type: string,
    targetScreen: string,
    jobId: number,
    backendNotificationId: number
  ) => void;
  scheduleDelayedNotification?: (
    title: string,
    body: string,
    category: string,
    targetScreen: string,
    delayMs: number
  ) => void;
  syncNotificationsNow?: () => Promise<number>;
  getInitialNotificationClick?: () => Promise<NotificationClickPayload | null>;
  getReliabilityStatus?: () => Promise<NotificationReliabilityStatus>;
  openReliabilitySettings?: () => void;
}

const getBridge = (): NativeNotificationBridge | null => {
  if (Platform.OS !== 'android') {
    return null;
  }
  return (NativeModules?.ShivaniNotifications as NativeNotificationBridge | undefined) ?? null;
};

let lastJsSeenNotificationId = 0;
let lastJsSeenJobId = 0;
let fallbackSchedules: DigestSchedules = { daily: true, weekly: true, monthly: true };

export function resolveNotificationCategory(
  type?: string,
  soundKey?: string
): NotificationSoundCategory {
  const sk = (soundKey || '').trim().toLowerCase();
  if (
    sk === 'welcome' ||
    sk === 'job' ||
    sk === 'status' ||
    sk === 'admin' ||
    sk === 'digest'
  ) {
    return sk;
  }
  const t = (type || '').trim().toUpperCase();
  if (t === 'WELCOME') {
    return 'welcome';
  }
  if (t.startsWith('ADMIN_') || t === 'NEW_APPLICATION') {
    return 'admin';
  }
  if (t.endsWith('_DIGEST')) {
    return 'digest';
  }
  if (t === 'APPLICATION_SUBMITTED' || t === 'STATUS_UPDATE' || t === 'TEST_COMPLETED') {
    return 'status';
  }
  return 'job';
}

export function resolveNotificationTitle(item: NotificationItem): string {
  if (item.title && item.title.trim()) {
    return item.title.trim();
  }
  const t = (item.type || '').trim().toUpperCase();
  switch (t) {
    case 'WELCOME':
      return 'Welcome to Shivani Technologies!';
    case 'NEW_JOB':
      return 'New Job Opening';
    case 'APPLICATION_SUBMITTED':
      return 'Application Tracked';
    case 'STATUS_UPDATE':
      return 'Application Status Updated';
    case 'TEST_COMPLETED':
      return 'Skill Assessment Completed';
    case 'ADMIN_NEW_USER':
      return 'Admin: New User Registered';
    case 'ADMIN_NEW_JOB':
      return 'Admin: New Job Added';
    case 'ADMIN_USER_TEST':
      return 'Admin: User Completed Test';
    case 'ADMIN_NEW_APPLY':
      return 'Admin: New Job Application';
    case 'ADMIN_STATUS_UPDATE':
      return 'Admin: Status Updated';
    case 'DAILY_DIGEST':
      return 'Daily Career Digest';
    case 'WEEKLY_DIGEST':
      return 'Weekly Job Roundup';
    case 'MONTHLY_DIGEST':
      return 'Monthly Career Summary';
    default:
      return 'Shivani Technologies';
  }
}

export function resolveNotificationTargetScreen(item: NotificationItem): string {
  if (item.targetScreen && item.targetScreen.trim()) {
    return item.targetScreen.trim();
  }
  if (item.jobId && item.jobId > 0) {
    return 'JobDetails';
  }
  const t = (item.type || '').trim().toUpperCase();
  if (t === 'APPLICATION_SUBMITTED' || t === 'STATUS_UPDATE') {
    return 'Track';
  }
  if (t === 'WELCOME' || t.endsWith('_DIGEST')) {
    return 'Home';
  }
  return 'Notifications';
}

export function syncSessionToNative(
  token: string | null,
  user: UserSession | null,
  location = '',
  jobRole = ''
): void {
  const bridge = getBridge();
  if (!bridge) {
    return;
  }
  if (token && user) {
    bridge.syncSession?.(
      token,
      user.email || '',
      user.name || '',
      user.role || 'SEEKER',
      jobRole,
      location
    );
  } else {
    bridge.clearSession?.();
  }
}

export function clearNativeNotificationSession(): void {
  lastJsSeenNotificationId = 0;
  getBridge()?.clearSession?.();
}

export function armPendingWelcomeNotification(name: string, location = ''): void {
  getBridge()?.armPendingWelcome?.(name || '', location || '');
}

export function scheduleWelcomeNotificationAfterDelay(
  name: string,
  location = '',
  delayMs = 10000
): void {
  getBridge()?.scheduleWelcomeAfterDelay?.(name || '', location || '', delayMs);
}

export async function getDigestSchedules(): Promise<DigestSchedules> {
  const bridge = getBridge();
  if (!bridge?.getDigestSchedules) {
    return fallbackSchedules;
  }
  try {
    const res = await bridge.getDigestSchedules();
    fallbackSchedules = res;
    return res;
  } catch {
    return fallbackSchedules;
  }
}

export async function updateDigestSchedules(schedules: DigestSchedules): Promise<DigestSchedules> {
  fallbackSchedules = schedules;
  const bridge = getBridge();
  if (!bridge?.setDigestSchedules) {
    return schedules;
  }
  try {
    return await bridge.setDigestSchedules(schedules.daily, schedules.weekly, schedules.monthly);
  } catch {
    return schedules;
  }
}

export async function getNotificationReliabilityStatus(): Promise<NotificationReliabilityStatus> {
  const bridge = getBridge();
  if (!bridge?.getReliabilityStatus) {
    return { notificationsEnabled: true, batteryUnrestricted: true, exactAlarmsAllowed: true };
  }
  try {
    return await bridge.getReliabilityStatus();
  } catch {
    return { notificationsEnabled: true, batteryUnrestricted: true, exactAlarmsAllowed: true };
  }
}

export function openNotificationReliabilitySettings(): void {
  getBridge()?.openReliabilitySettings?.();
}

export function previewSoundNotification(
  category: NotificationSoundCategory,
  delayedSeconds = 0
): void {
  const bridge = getBridge();
  if (!bridge) {
    return;
  }

  const samples: Record<
    NotificationSoundCategory,
    { title: string; body: string; targetScreen: string; type: string }
  > = {
    welcome: {
      title: 'Welcome to Shivani Technologies!',
      body: 'Your job seeker profile is ready. Tap to explore matching roles and assessments.',
      targetScreen: 'Home',
      type: 'WELCOME',
    },
    job: {
      title: 'New Job Match: Software Engineer',
      body: 'Shivani Partner posted a new role matching your skills. Tap to view and apply!',
      targetScreen: 'Notifications',
      type: 'NEW_JOB',
    },
    status: {
      title: 'Application Shortlisted!',
      body: 'Recruiter updated your application status to SHORTLISTED. Tap to open your Job Tracker.',
      targetScreen: 'Track',
      type: 'STATUS_UPDATE',
    },
    admin: {
      title: 'Admin Alert: New Activity',
      body: 'New user registered, job posted, skill test completed, or application submitted.',
      targetScreen: 'Notifications',
      type: 'ADMIN_NEW_APPLY',
    },
    digest: {
      title: 'Daily / Weekly / Monthly Digest',
      body: 'Fresh job matches and application tracker updates await you on Shivani Technologies.',
      targetScreen: 'Home',
      type: 'DAILY_DIGEST',
    },
  };

  const sample = samples[category];
  if (delayedSeconds > 0 && bridge.scheduleDelayedNotification) {
    bridge.scheduleDelayedNotification(
      sample.title,
      sample.body,
      category,
      sample.targetScreen,
      delayedSeconds * 1000
    );
    return;
  }

  bridge.showLocalNotification?.(
    sample.title,
    sample.body,
    category,
    sample.type,
    sample.targetScreen,
    0,
    Date.now() % 100000
  );
}

/**
 * Syncs notifications & new jobs while the app is open, showing heads-up alerts with distinct sounds
 * for newly arrived unseen items without repeating past alerts.
 */
export async function syncForegroundNotifications(
  user: UserSession | null
): Promise<NotificationItem[]> {
  const bridge = getBridge();
  let notifications: NotificationItem[] = [];
  const notifiedJobIds = new Set<number>();

  if (user && isSeekerAccessRole(user.role)) {
    try {
      const res = await apiClient.get<NotificationItem[]>('/api/seeker/notifications');
      if (Array.isArray(res.data)) {
        notifications = res.data;
        const maxId = notifications.reduce((acc, n) => Math.max(acc, n.id || 0), 0);

        if (lastJsSeenNotificationId > 0) {
          const unseenNew = notifications.filter(
            (n) => !n.read && (n.id || 0) > lastJsSeenNotificationId
          );
          for (const item of unseenNew.slice(0, 4).reverse()) {
            const category = resolveNotificationCategory(item.type, item.soundKey);
            const title = resolveNotificationTitle(item);
            const target = resolveNotificationTargetScreen(item);
            if (item.jobId && (item.type === 'NEW_JOB' || item.type === 'ADMIN_NEW_JOB')) {
              notifiedJobIds.add(item.jobId);
            }
            bridge?.showLocalNotification?.(
              title,
              item.message,
              category,
              item.type || 'INFO',
              target,
              item.jobId || 0,
              item.id || 0
            );
          }
        }

        if (maxId > lastJsSeenNotificationId) {
          const hadPrevNotif = lastJsSeenNotificationId > 0;
          lastJsSeenNotificationId = maxId;
          bridge?.updateLastSeenIds?.(maxId, 0);
          if (hadPrevNotif) {
            emitDataSync('notifications');
          }
        }
      }
    } catch {
      // Non-blocking sync
    }
  }

  try {
    const jobsRes = await apiClient.get<Job[]>('/api/jobs');
    if (Array.isArray(jobsRes.data)) {
      const maxJobId = jobsRes.data.reduce((acc, j) => Math.max(acc, j.id || 0), 0);
      if (lastJsSeenJobId > 0) {
        const freshJobs = jobsRes.data.filter(
          (j) => (j.id || 0) > lastJsSeenJobId && !notifiedJobIds.has(j.id)
        );
        for (const job of freshJobs.slice(0, 2)) {
          bridge?.showLocalNotification?.(
            `New Job: ${job.title}`,
            `${job.company || 'Hiring Partner'} is hiring in ${job.location || 'India'}. Tap to apply!`,
            'job',
            'NEW_JOB',
            'JobDetails',
            job.id,
            0
          );
        }
      }
      if (maxJobId > lastJsSeenJobId) {
        const hadPrevJobs = lastJsSeenJobId > 0;
        lastJsSeenJobId = maxJobId;
        bridge?.updateLastSeenIds?.(0, maxJobId);
        if (hadPrevJobs) {
          emitDataSync('jobs');
        }
      }
    }
  } catch {
    // Keep foreground responsive offline
  }

  return notifications;
}

export function subscribeNotificationClicks(
  onClick: (payload: NotificationClickPayload) => void
): () => void {
  const bridge = getBridge();
  if (!bridge) {
    return () => {};
  }

  bridge
    .getInitialNotificationClick?.()
    .then((initial) => {
      if (initial) {
        onClick(initial);
      }
    })
    .catch(() => {});

  const sub = DeviceEventEmitter.addListener(
    'ShivaniNotificationClicked',
    (payload: NotificationClickPayload) => {
      if (payload) {
        onClick(payload);
      }
    }
  );

  return () => {
    sub.remove();
  };
}
