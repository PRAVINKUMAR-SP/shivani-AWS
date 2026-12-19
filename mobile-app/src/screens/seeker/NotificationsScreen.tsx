import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Switch,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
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
import { formatPostedDate } from '../../utils/helpers';
import {
  DigestSchedules,
  getDigestSchedules,
  NotificationSoundCategory,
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

  const loadNotifications = useCallback(async () => {
    try {
      const [notifRes, schedRes] = await Promise.all([
        apiClient.get<NotificationItem[]>('/api/seeker/notifications'),
        getDigestSchedules(),
      ]);
      setNotifications(Array.isArray(notifRes.data) ? notifRes.data : []);
      setSchedules(schedRes);
    } catch {
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markAsRead = async (id: number) => {
    try {
      await apiClient.put(`/api/seeker/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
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
        return { Icon: Sparkles, bg: colors.successSoft, color: colors.success, tag: 'Welcome' };
      case 'status':
        return { Icon: Award, bg: colors.primarySoft, color: colors.primary, tag: 'Tracker' };
      case 'admin':
        return { Icon: Shield, bg: colors.purpleSoft, color: colors.purple, tag: 'Admin' };
      case 'digest':
        return { Icon: CalendarClock, bg: colors.warningSoft, color: colors.warning, tag: 'Digest' };
      default:
        return { Icon: Briefcase, bg: colors.primarySoft, color: colors.primary, tag: 'Job Alert' };
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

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
              loadNotifications();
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
                            ? `Close app now — welcome alert fires in ${sp.delaySec}s!`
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
          const { Icon, bg, color, tag } = renderCategoryVisual(item);
          const displayTitle = resolveNotificationTitle(item);
          return (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => handleOpenNotification(item)}
              style={[
                styles.card,
                {
                  backgroundColor: item.read ? colors.surface : colors.primarySoft,
                  borderColor: item.read ? colors.border : colors.primaryBorder,
                },
              ]}
            >
              <View style={styles.row}>
                <View style={[styles.catIconBox, { backgroundColor: bg }]}>
                  <Icon size={17} color={color} />
                </View>
                <View style={styles.body}>
                  <View style={styles.cardTopRow}>
                    <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={1}>
                      {displayTitle}
                    </Text>
                    <View style={[styles.typeTag, { backgroundColor: bg }]}>
                      <Text style={[styles.typeTagText, { color }]}>{tag}</Text>
                    </View>
                  </View>
                  <Text style={[styles.msg, { color: colors.textSecondary }]}>{item.message}</Text>
                  <Text style={[styles.time, { color: colors.textMuted }]}>
                    {formatPostedDate(item.createdAt)} {!item.read ? '• Unread' : ''}
                  </Text>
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
  card: { borderRadius: 14, borderWidth: 1, padding: 13, marginBottom: 10 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  catIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  body: { flex: 1 },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 3,
  },
  cardTitle: { flex: 1, fontSize: 14, fontWeight: '800' },
  typeTag: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  typeTagText: { fontSize: 10.5, fontWeight: '800' },
  msg: { fontSize: 13.2, lineHeight: 19 },
  time: { fontSize: 11.5, marginTop: 4 },
  loaderPad: { paddingVertical: 40 },
});
