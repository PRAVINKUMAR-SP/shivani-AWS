import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Keyboard,
  StyleSheet,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Search,
  MapPin,
  Briefcase,
  Check,
  Award,
  ArrowRight,
  SlidersHorizontal,
  X,
} from 'lucide-react-native';
import { apiClient } from '../../config/api';
import {
  Application,
  Job,
  NotificationItem,
  SavedJob,
  SeekerStats,
  UserProfile,
} from '../../types/models';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AppHeader } from '../../components/AppHeader';
import { JobCard } from '../../components/JobCard';
import { EmptyState, FilterChip, SelectPicker } from '../../components/FormPrimitives';
import { emitDataSync, subscribeDataSync } from '../../utils/dataSync';
import { calculateProfileCompletion, extractErrorMessage } from '../../utils/helpers';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export const SeekerHomeScreen: React.FC = () => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const toast = useToast();
  const navigation = useNavigation<Nav>();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [appliedIds, setAppliedIds] = useState<number[]>([]);
  const [savedIds, setSavedIds] = useState<number[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [testCompleted, setTestCompleted] = useState(false);
  const [stats, setStats] = useState<SeekerStats>({
    appliedCount: 0,
    shortlistedCount: 0,
    matchingCount: 0,
  });
  const [profile, setProfile] = useState<UserProfile>({ name: '' });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [filterType, setFilterType] = useState('All');
  const [filterSalary, setFilterSalary] = useState('All');
  const [showFilters, setShowFilters] = useState(false);
  const loadedOnceRef = useRef(false);

  const loadDashboard = useCallback(async () => {
    try {
      const [jobsRes, appsRes, savedRes, notifsRes, statsRes, profRes, testRes] =
        await Promise.all([
          apiClient.get<Job[]>('/api/jobs').catch(() => ({ data: [] as Job[] })),
          apiClient
            .get<Application[]>('/api/applications/seeker')
            .catch(() => ({ data: [] as Application[] })),
          apiClient
            .get<SavedJob[]>('/api/seeker/saved-jobs')
            .catch(() => ({ data: [] as SavedJob[] })),
          apiClient
            .get<NotificationItem[]>('/api/seeker/notifications')
            .catch(() => ({ data: [] as NotificationItem[] })),
          apiClient
            .get<SeekerStats>('/api/seeker/stats')
            .catch(() => ({ data: { appliedCount: 0, shortlistedCount: 0, matchingCount: 0 } })),
          apiClient.get<UserProfile>('/api/users/profile').catch(() => ({ data: { name: '' } })),
          apiClient
            .get<{ completed?: boolean }>('/api/test/status')
            .catch(() => ({ data: { completed: false } })),
        ]);

      setJobs(Array.isArray(jobsRes.data) ? jobsRes.data : []);
      setAppliedIds(
        (appsRes.data || []).map((a) => a.job?.id).filter((id): id is number => Boolean(id))
      );
      setSavedIds(
        (savedRes.data || []).map((s) => s.job?.id).filter((id): id is number => Boolean(id))
      );
      setUnreadCount((notifsRes.data || []).filter((n) => !n.read).length);
      if (statsRes.data) {
        setStats(statsRes.data);
      }
      if (profRes.data) {
        setProfile(profRes.data);
      }
      setTestCompleted(Boolean(testRes.data?.completed));
      loadedOnceRef.current = true;
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    return subscribeDataSync(
      ['jobs', 'applications', 'saved', 'profile', 'notifications', 'tests', 'all'],
      () => {
        loadDashboard();
      }
    );
  }, [loadDashboard]);

  useFocusEffect(
    useCallback(() => {
      if (loadedOnceRef.current) {
        loadDashboard();
      }
    }, [loadDashboard])
  );

  const profileCompletion = useMemo(
    () => calculateProfileCompletion(profile, user?.email),
    [profile, user?.email]
  );

  const handleApply = async (jobId: number) => {
    if (!profile.name || !profile.phoneNo || !profile.resumeUrl) {
      toast.error(
        'Please complete your profile (Full Name, Phone Number, and Resume) before applying.'
      );
      navigation.navigate('EditSeekerProfile');
      return;
    }
    try {
      await apiClient.post(`/api/applications/${jobId}`);
      setAppliedIds((prev) => [...prev, jobId]);
      emitDataSync('applications', 'notifications');
      toast.success('Application submitted successfully!');
      loadDashboard();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to apply'));
    }
  };

  const handleToggleSave = async (jobId: number) => {
    try {
      await apiClient.post(`/api/seeker/save-job/${jobId}`);
      const exists = savedIds.includes(jobId);
      setSavedIds((prev) => (exists ? prev.filter((id) => id !== jobId) : [...prev, jobId]));
      emitDataSync('saved');
      toast.success(exists ? 'Removed from saved jobs' : 'Job saved to bookmarks!');
    } catch {
      toast.error('Failed to update saved jobs');
    }
  };

  const recommendedJobs = useMemo(() => {
    return jobs.filter((job) => {
      if (appliedIds.includes(job.id)) {
        return false;
      }
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        job.title?.toLowerCase().includes(q) ||
        job.company?.toLowerCase().includes(q) ||
        job.description?.toLowerCase().includes(q) ||
        job.type?.toLowerCase().includes(q) ||
        job.tags?.some((tag) => tag.toLowerCase().includes(q));
      const loc = locationQuery.trim().toLowerCase();
      const matchesLoc = !loc || job.location?.toLowerCase().includes(loc);
      const matchesType = filterType === 'All' || job.type === filterType;
      const matchesSalary =
        filterSalary === 'All' ||
        (job.salary &&
          parseInt(job.salary.replace(/[^0-9]/g, ''), 10) >= parseInt(filterSalary, 10));
      return matchesSearch && matchesLoc && matchesType && matchesSalary;
    });
  }, [jobs, appliedIds, searchQuery, locationQuery, filterType, filterSalary]);

  const firstName = (profile.name || user?.name || 'Job Seeker').split(' ')[0];
  const hasActiveSearch = Boolean(
    searchQuery.trim() || locationQuery.trim() || filterType !== 'All' || filterSalary !== 'All'
  );

  const missingSummary = useMemo(() => {
    if (profileCompletion.missingSections.length === 0) {
      return 'Complete profile & upload resume to apply faster';
    }
    const visible = profileCompletion.missingSections.slice(0, 3).join(', ');
    const extra = profileCompletion.missingSections.length > 3 ? ' & more' : '';
    return `Add ${visible}${extra} to complete profile`;
  }, [profileCompletion.missingSections]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader
        unreadCount={unreadCount}
        onPressNotifications={() => navigation.navigate('Notifications')}
      />

      <FlatList
        data={recommendedJobs}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadDashboard();
            }}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View>
            {/* Greeting Row (Skill Test shown only until 1 test is attended) */}
            <View style={styles.greetingRow}>
              <View style={styles.greetingLeft}>
                <Text style={[styles.greetingTitle, { color: colors.text }]}>
                  Hi, {firstName}
                </Text>
                <Text style={[styles.greetingSub, { color: colors.textMuted }]} numberOfLines={1}>
                  {profile.jobRole || 'Discover verified job matches'}
                </Text>
              </View>

              {!testCompleted ? (
                <TouchableOpacity
                  onPress={() => navigation.navigate('SkillTest')}
                  accessibilityLabel="Take Skill Test"
                  style={[
                    styles.skillBadge,
                    {
                      backgroundColor: colors.primarySoft,
                      borderColor: colors.primaryBorder,
                    },
                  ]}
                >
                  <Award size={14} color={colors.primary} />
                  <Text style={[styles.skillBadgeText, { color: colors.primaryText }]}>
                    Skill Test
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Profile Completeness CTA (shown only when profile < 100%) */}
            {profileCompletion.percentage < 100 ? (
              <TouchableOpacity
                activeOpacity={0.88}
                accessibilityLabel="Complete your profile"
                onPress={() => navigation.navigate('EditSeekerProfile')}
                style={[styles.completeBanner, { backgroundColor: colors.primary }]}
              >
                <View style={styles.completeLeft}>
                  <Text style={styles.completeKicker}>
                    PROFILE {profileCompletion.percentage}% READY
                  </Text>
                  <Text style={styles.completeText} numberOfLines={2}>
                    {missingSummary}
                  </Text>
                </View>
                <ArrowRight size={18} color="#ffffff" />
              </TouchableOpacity>
            ) : null}

            {/* Compact 3-Column Stats Bar */}
            <View style={styles.statsGrid}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() =>
                  (navigation as unknown as { navigate: (n: string, p?: unknown) => void }).navigate(
                    'MainTabs',
                    { screen: 'Track' }
                  )
                }
                style={[
                  styles.statCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderTopColor: colors.primary,
                  },
                ]}
              >
                <View style={[styles.statIcon, { backgroundColor: colors.primarySoft }]}>
                  <Briefcase size={13} color={colors.primary} />
                </View>
                <View style={styles.statTextWrap}>
                  <Text style={[styles.statCount, { color: colors.text }]}>
                    {stats.appliedCount}
                  </Text>
                  <Text style={[styles.statLabel, { color: colors.textMuted }]} numberOfLines={1}>
                    Applied
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() =>
                  (navigation as unknown as { navigate: (n: string, p?: unknown) => void }).navigate(
                    'MainTabs',
                    { screen: 'Track' }
                  )
                }
                style={[
                  styles.statCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderTopColor: colors.success,
                  },
                ]}
              >
                <View style={[styles.statIcon, { backgroundColor: colors.successSoft }]}>
                  <Check size={13} color={colors.success} />
                </View>
                <View style={styles.statTextWrap}>
                  <Text style={[styles.statCount, { color: colors.text }]}>
                    {stats.shortlistedCount}
                  </Text>
                  <Text style={[styles.statLabel, { color: colors.textMuted }]} numberOfLines={1}>
                    Shortlist
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() =>
                  (navigation as unknown as { navigate: (n: string, p?: unknown) => void }).navigate(
                    'MainTabs',
                    { screen: 'Saved' }
                  )
                }
                style={[
                  styles.statCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderTopColor: colors.purple,
                  },
                ]}
              >
                <View style={[styles.statIcon, { backgroundColor: colors.purpleSoft }]}>
                  <Search size={13} color={colors.purple} />
                </View>
                <View style={styles.statTextWrap}>
                  <Text style={[styles.statCount, { color: colors.text }]}>
                    {stats.matchingCount}
                  </Text>
                  <Text style={[styles.statLabel, { color: colors.textMuted }]} numberOfLines={1}>
                    Matches
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            {/* Search & Location Panel */}
            <View
              style={[
                styles.searchPanel,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={[styles.searchField, { borderBottomColor: colors.borderSubtle }]}>
                <Search size={16} color={colors.primary} />
                <TextInput
                  placeholder="Job title, company, skills..."
                  placeholderTextColor={colors.textMuted}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  returnKeyType="search"
                  autoCapitalize="none"
                  autoCorrect={false}
                  onSubmitEditing={() => Keyboard.dismiss()}
                  style={[styles.searchInput, { color: colors.text }]}
                />
                {searchQuery ? (
                  <TouchableOpacity
                    onPress={() => setSearchQuery('')}
                    accessibilityLabel="Clear keyword search"
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <X size={16} color={colors.textMuted} />
                  </TouchableOpacity>
                ) : null}
              </View>
              <View style={styles.searchFieldNoBorder}>
                <MapPin size={15} color={colors.textMuted} />
                <TextInput
                  placeholder="Location or Remote"
                  placeholderTextColor={colors.textMuted}
                  value={locationQuery}
                  onChangeText={setLocationQuery}
                  returnKeyType="search"
                  autoCapitalize="none"
                  autoCorrect={false}
                  onSubmitEditing={() => Keyboard.dismiss()}
                  style={[styles.searchInput, { color: colors.text }]}
                />
                {locationQuery ? (
                  <TouchableOpacity
                    onPress={() => setLocationQuery('')}
                    accessibilityLabel="Clear location filter"
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <X size={16} color={colors.textMuted} />
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>

            <View style={styles.filterToolbar}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {['All', 'Full-time', 'Part-time', 'Internship', 'Contract'].map((type) => (
                  <FilterChip
                    key={type}
                    label={type === 'All' ? 'All Roles' : type}
                    active={filterType === type}
                    onPress={() => setFilterType(type)}
                  />
                ))}
              </ScrollView>
              <TouchableOpacity
                onPress={() => setShowFilters((s) => !s)}
                accessibilityLabel="Toggle salary filters"
                style={[
                  styles.moreFilterBtn,
                  {
                    backgroundColor: filterSalary !== 'All' ? colors.primarySoft : colors.surface,
                    borderColor: filterSalary !== 'All' ? colors.primaryBorder : colors.border,
                  },
                ]}
              >
                <SlidersHorizontal size={16} color={colors.primary} />
              </TouchableOpacity>
            </View>

            {showFilters ? (
              <View
                style={[
                  styles.advancedCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <SelectPicker
                  label="Minimum Salary"
                  value={filterSalary}
                  onChange={setFilterSalary}
                  options={[
                    { value: 'All', label: 'Any Salary' },
                    { value: '50000', label: '₹50,000+' },
                    { value: '100000', label: '₹1,00,000+' },
                    { value: '200000', label: '₹2,00,000+' },
                    { value: '500000', label: '₹5,00,000+' },
                  ]}
                />
              </View>
            ) : null}

            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderRow}>
                <View>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    {hasActiveSearch ? 'Search Results' : 'Recommended Jobs'}
                  </Text>
                  <Text style={[styles.sectionSub, { color: colors.textMuted }]}>
                    {hasActiveSearch
                      ? `${recommendedJobs.length} matching job(s) found`
                      : 'Based on your profile and preferences'}
                  </Text>
                </View>
                {hasActiveSearch ? (
                  <TouchableOpacity
                    onPress={() => {
                      setSearchQuery('');
                      setLocationQuery('');
                      setFilterType('All');
                      setFilterSalary('All');
                    }}
                    hitSlop={{ top: 6, bottom: 6, left: 8, right: 8 }}
                  >
                    <Text style={[styles.clearAllText, { color: colors.primaryText }]}>Clear</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <JobCard
            job={item}
            onPress={(jobId) => navigation.navigate('JobDetails', { jobId, initialJob: item })}
            isSaved={savedIds.includes(item.id)}
            onToggleSave={handleToggleSave}
            applied={appliedIds.includes(item.id)}
            onApply={handleApply}
          />
        )}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator size="large" color={colors.primary} style={styles.loaderPad} />
          ) : (
            <EmptyState
              icon={<Briefcase size={28} color={colors.primary} />}
              title="No jobs found"
              subtitle="Adjust your search or filters to discover new opportunities."
              actionTitle={hasActiveSearch ? 'Clear Filters' : undefined}
              onAction={() => {
                setSearchQuery('');
                setLocationQuery('');
                setFilterType('All');
                setFilterSalary('All');
              }}
            />
          )
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  listContent: { padding: 14, paddingBottom: 28 },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  greetingLeft: { flex: 1, marginRight: 10 },
  greetingTitle: { fontSize: 19, fontWeight: '800' },
  greetingSub: { fontSize: 12.5, marginTop: 1 },
  skillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 11,
    borderWidth: 1,
  },
  skillBadgeText: { fontSize: 12, fontWeight: '700' },
  completeBanner: {
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  completeLeft: { flex: 1, marginRight: 10 },
  completeKicker: { color: '#dbeafe', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.6 },
  completeText: { color: '#ffffff', fontSize: 13, fontWeight: '700', marginTop: 2 },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
  },
  statCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 12,
    borderWidth: 1,
    borderTopWidth: 2.5,
    paddingVertical: 7,
    paddingHorizontal: 6,
  },
  statIcon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statTextWrap: {
    alignItems: 'flex-start',
  },
  statCount: { fontSize: 15, fontWeight: '800', lineHeight: 18 },
  statLabel: { fontSize: 10.5, fontWeight: '600', lineHeight: 13 },
  searchPanel: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  searchField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderBottomWidth: 1,
    height: 42,
  },
  searchFieldNoBorder: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    height: 40,
    paddingVertical: 0,
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  filterToolbar: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  moreFilterBtn: {
    width: 38,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  advancedCard: { borderRadius: 16, borderWidth: 1, padding: 12, marginBottom: 10 },
  sectionHeader: { marginBottom: 8 },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitle: { fontSize: 18.5, fontWeight: '800' },
  sectionSub: { fontSize: 12.5, marginTop: 1 },
  clearAllText: { fontSize: 13, fontWeight: '700' },
  loaderPad: { paddingVertical: 32 },
});
