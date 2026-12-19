import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  Linking,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Users, Mail, Phone, FileText } from 'lucide-react-native';
import { apiClient } from '../../config/api';
import { Application } from '../../types/models';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { getStatusStyle } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { EmptyState, SelectPicker } from '../../components/FormPrimitives';
import { formatPostedDate, getInitials, resolveAssetUrl } from '../../utils/helpers';

const STATUS_OPTIONS = [
  { value: 'PENDING', label: 'PENDING' },
  { value: 'RESUME VIEWED', label: 'RESUME VIEWED' },
  { value: 'CONTACT VIEWED', label: 'CONTACT VIEWED' },
  { value: 'SHORTLISTED', label: 'SHORTLISTED' },
  { value: 'REJECTED', label: 'REJECTED' },
];

export const EmployerApplicantsScreen: React.FC = () => {
  const { colors } = useTheme();
  const toast = useToast();

  const [applications, setApplications] = useState<Application[]>([]);
  const [filterJob, setFilterJob] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadApplications = useCallback(async () => {
    try {
      const res = await apiClient.get<Application[]>('/api/applications/employer');
      setApplications(Array.isArray(res.data) ? res.data : []);
    } catch {
      toast.error('Failed to load applications');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

  useFocusEffect(
    useCallback(() => {
      loadApplications();
    }, [loadApplications])
  );

  const handleStatusChange = async (appId: number, status: string) => {
    try {
      await apiClient.put(`/api/applications/${appId}/status?status=${encodeURIComponent(status)}`);
      setApplications((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status } : a))
      );
      toast.success(`Applicant marked as ${status}`);
    } catch {
      toast.error('Failed to update applicant status');
    }
  };

  const jobOptions = useMemo(() => {
    const uniqueTitles = [...new Set(applications.map((a) => a.job?.title).filter(Boolean))] as string[];
    return [{ value: '', label: 'All Jobs' }, ...uniqueTitles.map((t) => ({ value: t, label: t }))];
  }, [applications]);

  const filtered = useMemo(() => {
    return applications.filter(
      (a) =>
        (!filterJob || a.job?.title === filterJob) &&
        (!filterStatus || (a.status || 'PENDING') === filterStatus)
    );
  }, [applications, filterJob, filterStatus]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader title="Applicants" />

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadApplications();
            }}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View style={[styles.filterCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.heading, { color: colors.text }]}>Recent Applications</Text>
            <View style={styles.filterGrid}>
              <View style={styles.filterHalf}>
                <SelectPicker
                  value={filterJob}
                  onChange={setFilterJob}
                  options={jobOptions}
                  placeholder="All Jobs"
                />
              </View>
              <View style={styles.filterHalf}>
                <SelectPicker
                  value={filterStatus}
                  onChange={setFilterStatus}
                  options={[{ value: '', label: 'All Statuses' }, ...STATUS_OPTIONS]}
                  placeholder="All Statuses"
                />
              </View>
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const picUri = resolveAssetUrl(item.seeker?.profilePicUrl);
          const resumeUri = resolveAssetUrl(item.seeker?.resumeUrl);
          const currentStatus = item.status || 'PENDING';
          const st = getStatusStyle(currentStatus, colors);

          return (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.topRow}>
                <View style={[styles.avatar, { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }]}>
                  {picUri ? (
                    <Image source={{ uri: picUri }} style={styles.avatarImg} />
                  ) : (
                    <Text style={[styles.avatarText, { color: colors.primary }]}>
                      {getInitials(item.seeker?.name || 'Applicant')}
                    </Text>
                  )}
                </View>

                <View style={styles.infoCol}>
                  <Text style={[styles.seekerName, { color: colors.text }]}>
                    {item.seeker?.name || 'Applicant'}
                  </Text>
                  <Text style={[styles.appliedFor, { color: colors.primaryText }]}>
                    Applied for: {item.job?.title || 'Role'}
                  </Text>

                  {item.seeker?.email ? (
                    <View style={styles.contactLine}>
                      <Mail size={12} color={colors.textMuted} />
                      <Text style={[styles.contactText, { color: colors.textMuted }]}>
                        {item.seeker.email}
                      </Text>
                    </View>
                  ) : null}

                  {item.seeker?.phoneNo ? (
                    <View style={styles.contactLine}>
                      <Phone size={12} color={colors.textMuted} />
                      <Text style={[styles.contactText, { color: colors.textMuted }]}>
                        {item.seeker.phoneNo}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>

              {item.seeker?.skills || item.seeker?.collegeName ? (
                <View style={styles.tagsWrap}>
                  {item.seeker?.collegeName ? (
                    <View style={[styles.chip, { backgroundColor: colors.surfaceAlt }]}>
                      <Text style={[styles.chipText, { color: colors.textSecondary }]}>
                        {item.seeker.collegeName}
                      </Text>
                    </View>
                  ) : null}
                  {item.seeker?.skills ? (
                    <View style={[styles.chip, { backgroundColor: colors.primarySoft }]}>
                      <Text style={[styles.chipText, { color: colors.primaryText }]}>
                        Skills: {item.seeker.skills}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : null}

              <View style={[styles.controlsDivider, { borderTopColor: colors.borderSubtle }]}>
                <View style={styles.statusPickerWrap}>
                  <SelectPicker
                    label="Status"
                    value={currentStatus}
                    onChange={(newStatus) => handleStatusChange(item.id, newStatus)}
                    options={STATUS_OPTIONS}
                  />
                </View>

                <View style={styles.bottomActions}>
                  <View style={[styles.statusBadge, { backgroundColor: st.bg, borderColor: st.border }]}>
                    <Text style={[styles.statusBadgeText, { color: st.text }]}>{currentStatus}</Text>
                  </View>

                  {resumeUri ? (
                    <TouchableOpacity
                      onPress={() => Linking.openURL(resumeUri).catch(() => {})}
                      style={[styles.resumeBtn, { backgroundColor: colors.primarySoft }]}
                    >
                      <FileText size={14} color={colors.primary} />
                      <Text style={[styles.resumeText, { color: colors.primaryText }]}>
                        Download Resume
                      </Text>
                    </TouchableOpacity>
                  ) : null}

                  <Text style={[styles.dateText, { color: colors.textMuted }]}>
                    {formatPostedDate(item.appliedAt)}
                  </Text>
                </View>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator size="large" color={colors.primary} style={styles.loaderPad} />
          ) : (
            <EmptyState
              icon={<Users size={28} color={colors.primary} />}
              title="No applications yet"
              subtitle="Applications for your job postings will appear here."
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
  loaderPad: { paddingVertical: 40 },
  filterCard: { borderRadius: 16, borderWidth: 1, padding: 14, marginBottom: 14 },
  heading: { fontSize: 17, fontWeight: '700', marginBottom: 10 },
  filterGrid: { flexDirection: 'row', gap: 10 },
  filterHalf: { flex: 1 },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, marginBottom: 12 },
  topRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarText: { fontSize: 16, fontWeight: '800' },
  infoCol: { flex: 1 },
  seekerName: { fontSize: 16.5, fontWeight: '700', textTransform: 'capitalize' },
  appliedFor: { fontSize: 13, fontWeight: '600', marginTop: 2, marginBottom: 4 },
  contactLine: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  contactText: { fontSize: 12.5 },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  chip: { borderRadius: 8, paddingHorizontal: 9, paddingVertical: 4 },
  chipText: { fontSize: 12, fontWeight: '600' },
  controlsDivider: { borderTopWidth: 1, marginTop: 12, paddingTop: 12 },
  statusPickerWrap: { marginBottom: 4 },
  bottomActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  statusBadgeText: { fontSize: 11, fontWeight: '800' },
  resumeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 9,
  },
  resumeText: { fontSize: 12.5, fontWeight: '700' },
  dateText: { fontSize: 12 },
});
