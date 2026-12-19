import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { FileText, MapPin, Mail, Check, X } from 'lucide-react-native';
import { apiClient } from '../../config/api';
import { Application, Invite } from '../../types/models';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { getStatusStyle } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { JobCard } from '../../components/JobCard';
import { EmptyState } from '../../components/FormPrimitives';
import { emitDataSync, subscribeDataSync } from '../../utils/dataSync';
import { formatPostedDate, getInitials, resolveAssetUrl } from '../../utils/helpers';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export const SeekerApplicationsScreen: React.FC = () => {
  const { colors } = useTheme();
  const toast = useToast();
  const navigation = useNavigation<Nav>();

  const [mode, setMode] = useState<'applied' | 'tracker' | 'invites'>('tracker');
  const [applications, setApplications] = useState<Application[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const loadedOnceRef = useRef(false);

  const loadData = useCallback(async () => {
    try {
      const [appsRes, invRes] = await Promise.all([
        apiClient.get<Application[]>('/api/applications/seeker').catch(() => ({ data: [] as Application[] })),
        apiClient.get<Invite[]>('/api/seeker/invites').catch(() => ({ data: [] as Invite[] })),
      ]);
      setApplications(Array.isArray(appsRes.data) ? appsRes.data : []);
      setInvites(Array.isArray(invRes.data) ? invRes.data : []);
      loadedOnceRef.current = true;
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    return subscribeDataSync(['applications', 'all'], () => {
      loadData();
    });
  }, [loadData]);

  useFocusEffect(
    useCallback(() => {
      if (loadedOnceRef.current) {
        loadData();
      }
    }, [loadData])
  );

  const handleInviteResponse = async (inviteId: number, status: 'ACCEPTED' | 'DECLINED') => {
    try {
      await apiClient.post(`/api/seeker/invites/${inviteId}/status?status=${status}`);
      emitDataSync('applications', 'notifications');
      toast.success(`Invite ${status.toLowerCase()}`);
      loadData();
    } catch {
      toast.error('Failed to update invite');
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Applications"
        onPressNotifications={() => navigation.navigate('Notifications')}
      />

      <View style={[styles.tabsWrap, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        {[
          { key: 'tracker' as const, label: `Tracker (${applications.length})` },
          { key: 'applied' as const, label: 'Applied Jobs' },
          { key: 'invites' as const, label: `Invites (${invites.length})` },
        ].map((t) => {
          const active = mode === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              onPress={() => setMode(t.key)}
              style={[
                styles.segBtn,
                { backgroundColor: active ? colors.primary : colors.surfaceAlt },
              ]}
            >
              <Text style={[styles.segText, { color: active ? '#ffffff' : colors.textSecondary }]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={styles.loaderPad} />
      ) : mode === 'invites' ? (
        <FlatList
          data={invites}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadData();
              }}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => {
            const st = getStatusStyle(item.status, colors);
            return (
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.cardTop}>
                  <View style={styles.cardInfo}>
                    <Text style={[styles.roleTitle, { color: colors.text }]}>
                      {item.job?.title || 'Role Invitation'}
                    </Text>
                    <Text style={[styles.companySub, { color: colors.textMuted }]}>
                      {item.employer?.companyName || item.employer?.name || 'Hiring Partner'}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: st.bg, borderColor: st.border }]}>
                    <Text style={[styles.statusText, { color: st.text }]}>{item.status}</Text>
                  </View>
                </View>

                {item.message ? (
                  <Text style={[styles.inviteMsg, { color: colors.textSecondary }]}>{item.message}</Text>
                ) : null}

                {item.status === 'PENDING' ? (
                  <View style={styles.inviteActions}>
                    <TouchableOpacity
                      onPress={() => handleInviteResponse(item.id, 'ACCEPTED')}
                      style={[styles.actionPill, { backgroundColor: colors.successSoft, borderColor: colors.successBorder }]}
                    >
                      <Check size={15} color={colors.success} />
                      <Text style={[styles.actionText, { color: colors.success }]}>Accept</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleInviteResponse(item.id, 'DECLINED')}
                      style={[styles.actionPill, { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder }]}
                    >
                      <X size={15} color={colors.danger} />
                      <Text style={[styles.actionText, { color: colors.danger }]}>Decline</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon={<Mail size={28} color={colors.primary} />}
              title="No Employer Invites Yet"
              subtitle="Complete your profile and skill test so recruiters can invite you directly."
            />
          }
        />
      ) : (
        <FlatList
          data={applications}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadData();
              }}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => {
            if (mode === 'applied' && item.job) {
              return (
                <JobCard
                  job={item.job}
                  applied
                  appStatus={item.status || 'PENDING'}
                  onPress={(jobId) => navigation.navigate('JobDetails', { jobId, initialJob: item.job })}
                />
              );
            }
            const logoUri = resolveAssetUrl(item.job?.employer?.profilePicUrl);
            const st = getStatusStyle(item.status, colors);
            return (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() =>
                  item.job?.id && navigation.navigate('JobDetails', { jobId: item.job.id, initialJob: item.job })
                }
                style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={styles.cardTop}>
                  <View style={styles.rowStart}>
                    <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
                      {logoUri ? (
                        <Image source={{ uri: logoUri }} style={styles.avatarImg} />
                      ) : (
                        <Text style={[styles.avatarText, { color: colors.primary }]}>
                          {getInitials(item.job?.company || 'C')}
                        </Text>
                      )}
                    </View>
                    <View style={styles.cardInfo}>
                      <Text style={[styles.roleTitle, { color: colors.text }]}>
                        {item.job?.title || 'Job Opening'}
                      </Text>
                      <Text style={[styles.companySub, { color: colors.textMuted }]}>
                        {item.job?.company || 'Company'}
                      </Text>
                      <View style={styles.metaLine}>
                        <MapPin size={12} color={colors.textMuted} />
                        <Text style={[styles.metaSmall, { color: colors.textMuted }]}>
                          {item.job?.location || 'India'} • Applied {formatPostedDate(item.appliedAt)}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                <View style={styles.trackerFooter}>
                  <View style={[styles.statusBadge, { backgroundColor: st.bg, borderColor: st.border }]}>
                    <Text style={[styles.statusText, { color: st.text }]}>{item.status || 'PENDING'}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon={<FileText size={28} color={colors.primary} />}
              title="No Applications Yet"
              subtitle="Apply to matching jobs to follow every status update live here."
            />
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  tabsWrap: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  segText: { fontSize: 12.5, fontWeight: '700' },
  listContent: { padding: 16, paddingBottom: 28 },
  loaderPad: { paddingVertical: 40 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, marginBottom: 12 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  rowStart: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, flex: 1 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarText: { fontSize: 15, fontWeight: '800' },
  cardInfo: { flex: 1 },
  roleTitle: { fontSize: 16, fontWeight: '700' },
  companySub: { fontSize: 13.5, fontWeight: '600', marginTop: 2 },
  metaLine: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  metaSmall: { fontSize: 12 },
  trackerFooter: { marginTop: 10, alignItems: 'flex-start' },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusText: { fontSize: 11.5, fontWeight: '800' },
  inviteMsg: { fontSize: 13.5, lineHeight: 19, marginTop: 8 },
  inviteActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  actionPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  actionText: { fontSize: 13, fontWeight: '700' },
});
