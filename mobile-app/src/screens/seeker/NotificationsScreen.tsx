import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  AppState,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Switch,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Bell,
  CheckCheck,
  Briefcase,
  Award,
  Shield,
  CalendarClock,
  Sparkles,
  Volume2,
  SlidersHorizontal,
} from 'lucide-react-native';
import { apiClient } from '../../config/api';
import { NotificationItem } from '../../types/models';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { AppHeader } from '../../components/AppHeader';
import { EmptyState } from '../../components/FormPrimitives';
import { emitDataSync, subscribeDataSync } from '../../utils/dataSync';
import { formatPostedDate } from '../../utils/helpers';
import {
  DigestSchedules,
  getDigestSchedules,
  getNotificationReliabilityStatus,
  NotificationReliabilityStatus,
  NotificationSoundCategory,
  openNotificationReliabilitySettings,
  previewSoundNotification,
  resolveNotificationCategory,
  resolveNotificationTargetScreen,
  resolveNotificationTitle,
  updateDigestSchedules,
} from '../../utils/notifications';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const SOUND_PREVIEWS: Array<{
  key: NotificationSoundCategory;
  label: string;
  delaySec?: number;
}> = [
  { key: 'welcome', label: 'Welcome (10s close test)', delaySec: 10 },
  { key: 'job', label: 'New Job Tone' },
  { key: 'status', label: 'Tracker / Status Tone' },
  { key: 'admin', label: 'Admin Alert Tone' },
  { key: 'digest', label: 'Digest Tone' },
];

export const NotificationsScreen: React.FC = () => {
  const { colors } = useTheme();
  const toast = useToast();
  const navigation = useNavigation<Nav>();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [schedules, setSchedules] = useState<DigestSchedules>({
    daily: true,
    weekly: true,
    monthly: true,
  });
  const [reliability, setReliability] = useState<NotificationReliabilityStatus>({
    notificationsEnabled: true,
    batteryUnrestricted: true,
    exactAlarmsAllowed: true,
  });
  const hasLoadedOnce = useRef(false);
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const loadNotifications = useCallback(async (silent = false) => {
    try {
      const [notifRes, schedRes, relRes] = await Promise.all([
        apiClient.get<NotificationItem[]>('/api/seeker/notifications'),
        getDigestSchedules(),
        getNotificationReliabilityStatus(),
      ]);
      setNotifications(Array.isArray(notifRes.data) ? notifRes.data : []);
      setSchedules(schedRes);
      setReliability(relRes);
      hasLoadedOnce.current = true;
    } catch {
      if (!silent) {
        toastRef.current.error('Failed to load notifications');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications(false);
    const unsub = subscribeDataSync(['notifications', 'all'], () => {
      loadNotifications(true);
    });
    const appSub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && hasLoadedOnce.current) {
        loadNotifications(true);
      }
    });
    return () => {
      unsub();
      appSub.remove();
    };
  }, [loadNotifications]);

  useFocusEffect(
    useCallback(() => {
      if (hasLoadedOnce.current) {
        loadNotifications(true);
      }
    }, [loadNotifications])
  );

  const markAsRead = async (id: number) => {
    try {
      await apiClient.put(`/api/seeker/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      emitDataSync('notifications');
    } catch {
      toast.error('Failed to update notification');
    }
  };

  const markAllRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) {
      return;
    }
    try {
      await apiClient.put('/api/seeker/notifications/read-all').catch(async () => {
        await Promise.all(unread.map((n) => apiClient.put(`/api/seeker/notifications/${n.id}/read`)));
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      emitDataSync('notifications');
      toast.success('All notifications marked as read');
    } catch {
      toast.error('Failed to update notifications');
    }
  };

  const toggleSchedule = async (field: keyof DigestSchedules, value: boolean) => {
    const next = { ...schedules, [field]: value };
    setSchedules(next);
    const updated = await updateDigestSchedules(next);
    setSchedules(updated);
    const label = field === 'daily' ? 'Daily' : field === 'weekly' ? 'Weekly' : 'Monthly';
    toast.success(`${label} notifications ${value ? 'enabled' : 'paused'}`);
  };

  const handleOpenNotification = (item: NotificationItem) => {
    if (!item.read) {
      markAsRead(item.id);
    }
    const target = resolveNotificationTargetScreen(item);
    const navAny = navigation as unknown as { navigate: (s: string, p?: unknown) => void };
    if (item.jobId && item.jobId > 0 && target === 'JobDetails') {
      navigation.navigate('JobDetails', { jobId: item.jobId });
      return;
    }
    if (target === 'Track') {
      navAny.navigate('MainTabs', { screen: 'Track' });
      return;
    }
    if (target === 'Home') {
      navAny.navigate('MainTabs', { screen: 'Home' });
      return;
    }
    if (target === 'EditSeekerProfile') {
      navigation.navigate('EditSeekerProfile');
    }
  };

  const renderCategoryVisual = (item: NotificationItem) => {
    const cat = resolveNotificationCategory(item.type, item.soundKey);
    switch (cat) {
      case 'welcome':
        return {
          Icon: Sparkles,
          bg: colors.successSoft,
          color: colors.success,
          tag: 'Welcome',
          cta: 'Open Home',
        };
      case 'status':
        return {
          Icon: Award,
          bg: colors.primarySoft,
          color: colors.primary,
          tag: 'Tracker',
          cta: 'Open Tracker',
        };
      case 'admin':
        return {
          Icon: Shield,
          bg: colors.purpleSoft,
          color: colors.purple,
          tag: 'Admin',
          cta: 'Review Activity',
        };
      case 'digest':
        return {
          Icon: CalendarClock,
          bg: colors.warningSoft,
          color: colors.warning,
          tag: 'Digest',
          cta: 'Browse Openings',
        };
      default:
        return {
          Icon: Briefcase,
          bg: colors.primarySoft,
          color: colors.primary,
          tag: 'Job Alert',
          cta: item.jobId ? 'View Job' : 'Explore Jobs',
        };
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const needsBackgroundOptimization =
    !reliability.notificationsEnabled ||
    !reliability.batteryUnrestricted ||
    !reliability.exactAlarmsAllowed;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader title="Notifications" showBack onBack={() => navigation.goBack()} />

      <FlatList
        data={notifications}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadNotifications(false);
            }}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerControls}>
            <View style={styles.topActionRow}>
              <TouchableOpacity
                onPress={() => setShowPrefs((prev) => !prev)}
                accessibilityLabel="Notification schedules and sound settings"
                style={[
                  styles.prefsToggleBtn,
                  {
                    backgroundColor: showPrefs ? colors.primarySoft : colors.surface,
                    borderColor: showPrefs ? colors.primaryBorder : colors.border,
                  },
                ]}
              >
                <SlidersHorizontal size={15} color={colors.primary} />
                <Text style={[styles.prefsToggleText, { color: colors.primaryText }]}>
                  Schedules & Sounds
                </Text>
              </TouchableOpacity>

              {notifications.length > 0 && unreadCount > 0 ? (
                <TouchableOpacity onPress={markAllRead} style={styles.markAllRow}>
                  <CheckCheck size={16} color={colors.primary} />
                  <Text style={[styles.markAllText, { color: colors.primaryText }]}>
                    Mark all read ({unreadCount})
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {needsBackgroundOptimization ? (
              <View
                style={[
                  styles.reliabilityBanner,
                  {
                    backgroundColor: colors.warningSoft,
                    borderColor: colors.warning,
                  },
                ]}
              >
                <View style={styles.reliabilityTextCol}>
                  <Text style={[styles.reliabilityTitle, { color: colors.text }]}>
                    Keep Alerts Active When Screen Is Off
                  </Text>
                  <Text style={[styles.reliabilitySub, { color: colors.textSecondary }]}>
                    Allow unrestricted background battery & exact alerts so job, tracker, and digest
                    sounds fire reliably outside the app.
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    openNotificationReliabilitySettings();
                    toast.info('Select Unrestricted / Allow so alerts fire even when locked.');
                  }}
                  style={[styles.reliabilityBtn, { backgroundColor: colors.primary }]}
                >
                  <Text style={styles.reliabilityBtnText}>Allow</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {showPrefs ? (
              <View
                style={[
                  styles.prefsCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.prefsSectionTitle, { color: colors.text }]}>
                  Scheduled Digests (Even Outside App / Screen Off)
                </Text>
                {[
                  { key: 'daily' as const, label: 'Daily Notification', sub: 'Daily 9:00 AM job & tracker updates' },
                  { key: 'weekly' as const, label: 'Weekly Notification', sub: 'Mondays 10:00 AM career roundup' },
                  { key: 'monthly' as const, label: 'Monthly Notification', sub: '1st of month hiring & profile report' },
                ].map((row, idx, arr) => (
                  <View
                    key={row.key}
                    style={[
                      styles.scheduleRow,
                      idx < arr.length - 1
                        ? [styles.scheduleRowBorder, { borderBottomColor: colors.borderSubtle }]
                        : null,
                    ]}
                  >
                    <View style={styles.scheduleTextWrap}>
                      <Text style={[styles.scheduleTitle, { color: colors.text }]}>{row.label}</Text>
                      <Text style={[styles.scheduleSub, { color: colors.textMuted }]}>{row.sub}</Text>
                    </View>
                    <Switch
                      accessibilityLabel={`Toggle ${row.label}`}
                      value={schedules[row.key]}
                      onValueChange={(val) => toggleSchedule(row.key, val)}
                      trackColor={{ false: colors.border, true: colors.primary }}
                    />
                  </View>
                ))}

                <Text style={[styles.prefsSectionTitle, styles.soundHeader, { color: colors.text }]}>
                  Notification Sounds (Distinct Alert Tones)
                </Text>
                <View style={styles.soundPillsWrap}>
                  {SOUND_PREVIEWS.map((sp) => (
                    <TouchableOpacity
                      key={sp.key}
                      onPress={() => {
                        previewSoundNotification(sp.key, sp.delaySec || 0);
                        toast.info(
                          sp.delaySec
                            ? `Close or lock phone now — welcome chime fires in ${sp.delaySec}s!`
                            : `Playing ${sp.label}`
                        );
                      }}
                      style={[
                        styles.soundPill,
                        { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                      ]}
                    >
                      <Volume2 size={13} color={colors.primary} />
                      <Text style={[styles.soundPillText, { color: colors.textSecondary }]}>
                        {sp.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) => {
          const { Icon, bg, color, tag, cta } = renderCategoryVisual(item);
          const displayTitle = resolveNotificationTitle(item);
          return (
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => handleOpenNotification(item)}
              style={[
                styles.card,
                {
                  backgroundColor: item.read ? colors.surface : colors.primarySoft,
                  borderColor: item.read ? colors.border : colors.primaryBorder,
                  borderLeftColor: item.read ? colors.border : color,
                },
                !item.read ? styles.unreadCard : null,
              ]}
            >
              <View style={styles.row}>
                <View style={[styles.catIconBox, { backgroundColor: bg }]}>
                  <Icon size={18} color={color} />
                </View>
                <View style={styles.body}>
                  <View style={styles.cardTopRow}>
                    <View style={styles.titleRow}>
                      {!item.read ? <View style={[styles.unreadDot, { backgroundColor: color }]} /> : null}
                      <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={1}>
                        {displayTitle}
                      </Text>
                    </View>
                    <View style={[styles.typeTag, { backgroundColor: bg }]}>
                      <Text style={[styles.typeTagText, { color }]}>{tag}</Text>
                    </View>
                  </View>
                  <Text style={[styles.msg, { color: colors.textSecondary }]}>{item.message}</Text>
                  <View style={styles.footerRow}>
                    <Text style={[styles.time, { color: colors.textMuted }]}>
                      {formatPostedDate(item.createdAt)} {!item.read ? '• New' : ''}
                    </Text>
                    <Text style={[styles.ctaLink, { color }]}>{cta} →</Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator size="large" color={colors.primary} style={styles.loaderPad} />
          ) : (
            <EmptyState
              icon={<Bell size={28} color={colors.primary} />}
              title="All caught up!"
              subtitle="Updates for new jobs, application tracking, status changes, and daily/weekly digests will appear here."
            />
          )
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 28 },
  headerControls: { marginBottom: 12 },
  topActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  prefsToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  prefsToggleText: { fontSize: 13, fontWeight: '700' },
  markAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  markAllText: { fontSize: 13, fontWeight: '700' },
  reliabilityBanner: {
    marginTop: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  reliabilityTextCol: { flex: 1 },
  reliabilityTitle: { fontSize: 13, fontWeight: '800', marginBottom: 2 },
  reliabilitySub: { fontSize: 11.5, lineHeight: 16 },
  reliabilityBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
  },
  reliabilityBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  prefsCard: {
    marginTop: 10,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  prefsSectionTitle: { fontSize: 13.5, fontWeight: '800', marginBottom: 8 },
  soundHeader: { marginTop: 12 },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    gap: 10,
  },
  scheduleRowBorder: { borderBottomWidth: 1 },
  scheduleTextWrap: { flex: 1 },
  scheduleTitle: { fontSize: 13.5, fontWeight: '700' },
  scheduleSub: { fontSize: 11.5, marginTop: 1 },
  soundPillsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  soundPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  soundPillText: { fontSize: 12, fontWeight: '600' },
  card: {
    borderRadius: 15,
    borderWidth: 1,
    padding: 14,
    marginBottom: 11,
  },
  unreadCard: {
    borderLeftWidth: 4,
  },
  row: { flexDirection: 'row', gap: 11, alignItems: 'flex-start' },
  catIconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  body: { flex: 1 },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  titleRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  unreadDot: { width: 7, height: 7, borderRadius: 4 },
  cardTitle: { flex: 1, fontSize: 14.2, fontWeight: '800' },
  typeTag: { borderRadius: 7, paddingHorizontal: 8, paddingVertical: 3 },
  typeTagText: { fontSize: 10.5, fontWeight: '800' },
  msg: { fontSize: 13.4, lineHeight: 19.5 },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  time: { fontSize: 11.5 },
  ctaLink: { fontSize: 12, fontWeight: '800' },
  loaderPad: { paddingVertical: 40 },
});
