import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  StyleSheet,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Briefcase,
  Users,
  Star,
  Plus,
  MapPin,
  Clock,
  Edit3,
  Trash2,
  CheckCircle2,
  Building2,
  PhoneCall,
  Wrench,
  ChevronRight,
} from 'lucide-react-native';
import { apiClient } from '../../config/api';
import { EmployerStats, Job } from '../../types/models';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton } from '../../components/FormPrimitives';
import { formatPostedDate, formatSalaryDisplay } from '../../utils/helpers';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export const EmployerHomeScreen: React.FC<{
  onGoPostJob: (job?: Job) => void;
  onGoTab: (tab: string) => void;
}> = ({ onGoPostJob, onGoTab }) => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const toast = useToast();
  const navigation = useNavigation<Nav>();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [stats, setStats] = useState<EmployerStats>({
    activeListings: 0,
    totalApplications: 0,
    shortlistedCount: 0,
  });
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [jobsRes, statsRes] = await Promise.all([
        apiClient.get<Job[]>('/api/jobs/employer').catch(() => ({ data: [] as Job[] })),
        apiClient
          .get<EmployerStats>('/api/jobs/employer/stats')
          .catch(() => ({ data: { activeListings: 0, totalApplications: 0, shortlistedCount: 0 } })),
      ]);
      setJobs(Array.isArray(jobsRes.data) ? jobsRes.data : []);
      if (statsRes.data) {
        setStats(statsRes.data);
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const confirmDelete = (jobId: number) => {
    Alert.alert('Delete Job', 'Are you sure you want to delete this job listing?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.delete(`/api/jobs/${jobId}`);
            toast.success('Job deleted.');
            loadData();
          } catch {
            toast.error('Failed to delete job.');
          }
        },
      },
    ]);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader title="Employer Portal" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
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
      >
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <View style={styles.titleLine}>
              <CheckCircle2 size={20} color={colors.primary} />
              <Text style={[styles.title, { color: colors.text }]}>Employer Dashboard</Text>
            </View>
            <Text style={[styles.sub, { color: colors.textMuted }]} numberOfLines={1}>
              Welcome back, {user?.name || user?.companyName || user?.email?.split('@')[0]}
            </Text>
          </View>
          <PrimaryButton
            title="Post Job"
            compact
            onPress={() => onGoPostJob(undefined)}
            leftIcon={<Plus size={16} color="#ffffff" />}
          />
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <TouchableOpacity
            onPress={() => onGoTab('Listings')}
            style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={[styles.statIcon, { backgroundColor: colors.purpleSoft }]}>
              <Briefcase size={17} color={colors.purple} />
            </View>
            <Text style={[styles.statVal, { color: colors.text }]}>{stats.activeListings}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Active Jobs</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => onGoTab('Applicants')}
            style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={[styles.statIcon, { backgroundColor: colors.primarySoft }]}>
              <Users size={17} color={colors.primary} />
            </View>
            <Text style={[styles.statVal, { color: colors.text }]}>{stats.totalApplications}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Applicants</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => onGoTab('Applicants')}
            style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={[styles.statIcon, { backgroundColor: colors.warningSoft }]}>
              <Star size={17} color={colors.warning} />
            </View>
            <Text style={[styles.statVal, { color: colors.text }]}>
              {stats.shortlistedCount || 0}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Shortlisted</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Listings */}
        <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.panelHeader, { borderBottomColor: colors.borderSubtle }]}>
            <Text style={[styles.panelTitle, { color: colors.text }]}>Recent Job Listings</Text>
            <TouchableOpacity onPress={() => onGoTab('Listings')}>
              <Text style={[styles.viewAll, { color: colors.primaryText }]}>View all</Text>
            </TouchableOpacity>
          </View>

          {jobs.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>Ready to hire?</Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                You haven't posted any jobs yet. Create your first listing to start receiving applications.
              </Text>
              <PrimaryButton
                title="Create Job Listing"
                compact
                onPress={() => onGoPostJob(undefined)}
                leftIcon={<Plus size={16} color="#ffffff" />}
              />
            </View>
          ) : (
            jobs.slice(0, 5).map((job, idx) => (
              <View
                key={job.id}
                style={[
                  styles.jobRow,
                  idx < Math.min(jobs.length, 5) - 1
                    ? { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle }
                    : null,
                ]}
              >
                <View style={styles.jobInfo}>
                  <Text style={[styles.jobTitle, { color: colors.text }]}>{job.title}</Text>
                  <View style={styles.metaRow}>
                    <MapPin size={12} color={colors.textMuted} />
                    <Text style={[styles.metaText, { color: colors.textMuted }]}>
                      {job.location || 'Chennai'}
                    </Text>
                    <Text style={[styles.salaryText, { color: colors.textSecondary }]}>
                      • {formatSalaryDisplay(job.salary)}
                    </Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Clock size={11} color={colors.textMuted} />
                    <Text style={[styles.metaSmall, { color: colors.textMuted }]}>
                      {formatPostedDate(job.postedAt)} • {job.type || 'Full-time'}
                    </Text>
                  </View>
                </View>

                <View style={styles.rowActions}>
                  <TouchableOpacity
                    onPress={() => onGoPostJob(job)}
                    style={[styles.miniBtn, { backgroundColor: colors.primarySoft }]}
                  >
                    <Edit3 size={16} color={colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => confirmDelete(job.id)}
                    style={[styles.miniBtn, { backgroundColor: colors.dangerSoft }]}
                  >
                    <Trash2 size={16} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Explore Platform Shortcuts */}
        <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {[
            { label: 'Hiring Companies Directory', Icon: Building2, onPress: () => navigation.navigate('Companies') },
            { label: 'Career & IT Services', Icon: Wrench, onPress: () => navigation.navigate('Services') },
            { label: 'Contact Shivani Tech', Icon: PhoneCall, onPress: () => navigation.navigate('Contact') },
          ].map(({ label, Icon, onPress }, idx, arr) => (
            <TouchableOpacity
              key={label}
              onPress={onPress}
              style={[
                styles.shortcutRow,
                idx < arr.length - 1 ? { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle } : null,
              ]}
            >
              <Icon size={18} color={colors.primary} />
              <Text style={[styles.shortcutText, { color: colors.text }]}>{label}</Text>
              <ChevronRight size={17} color={colors.textMuted} />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 28 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  headerText: { flex: 1 },
  titleLine: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  title: { fontSize: 20, fontWeight: '800' },
  sub: { fontSize: 13, marginTop: 2 },
  statsGrid: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginBottom: 16 },
  statCard: { flex: 1, borderRadius: 16, borderWidth: 1, paddingVertical: 12, paddingHorizontal: 8, alignItems: 'center' },
  statIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  statVal: { fontSize: 19, fontWeight: '800' },
  statLabel: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  panel: { borderRadius: 18, borderWidth: 1, overflow: 'hidden', marginBottom: 14 },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  panelTitle: { fontSize: 16, fontWeight: '700' },
  viewAll: { fontSize: 13, fontWeight: '700' },
  emptyBox: { padding: 24, alignItems: 'center' },
  emptyTitle: { fontSize: 18, fontWeight: '700', marginBottom: 6 },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 19, marginBottom: 16 },
  jobRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 10 },
  jobInfo: { flex: 1, gap: 4 },
  jobTitle: { fontSize: 15.5, fontWeight: '700' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  metaText: { fontSize: 12.5, textTransform: 'capitalize' },
  salaryText: { fontSize: 12.5, fontWeight: '700' },
  metaSmall: { fontSize: 11.5 },
  rowActions: { flexDirection: 'row', gap: 8 },
  miniBtn: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  shortcutRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  shortcutText: { flex: 1, fontSize: 14.5, fontWeight: '600' },
});
