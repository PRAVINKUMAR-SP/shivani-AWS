import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Search, MapPin, X, Briefcase } from 'lucide-react-native';
import { apiClient } from '../../config/api';
import { Application, isSeekerAccessRole, Job, SavedJob } from '../../types/models';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AppHeader } from '../../components/AppHeader';
import { JobCard } from '../../components/JobCard';
import { FilterChip, SelectPicker, EmptyState } from '../../components/FormPrimitives';
import { emitDataSync, subscribeDataSync } from '../../utils/dataSync';
import { extractErrorMessage } from '../../utils/helpers';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const QUICK_CHIPS = [
  { label: 'Remote', type: 'loc' as const, value: 'Remote' },
  { label: 'Chennai', type: 'loc' as const, value: 'Chennai' },
  { label: 'Java', type: 'q' as const, value: 'Java' },
  { label: 'React', type: 'q' as const, value: 'React' },
  { label: 'Fresher', type: 'q' as const, value: 'Fresher' },
];

export const JobsScreen: React.FC<{
  onOpenAuth: (role?: 'SEEKER' | 'EMPLOYER') => void;
  initialQuery?: string;
  initialLocation?: string;
}> = ({ onOpenAuth, initialQuery = '', initialLocation = '' }) => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const toast = useToast();
  const navigation = useNavigation<Nav>();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [savedJobIds, setSavedJobIds] = useState<number[]>([]);
  const [appliedStatuses, setAppliedStatuses] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [locationTerm, setLocationTerm] = useState(initialLocation);
  const [freshnessFilter, setFreshnessFilter] = useState('all');
  const loadedOnceRef = useRef(false);

  const fetchAll = useCallback(async (silent = false) => {
    try {
      const isSeeker = Boolean(user && isSeekerAccessRole(user.role));
      const [jobsRes, savedRes, appsRes] = await Promise.all([
        apiClient.get<Job[]>('/api/jobs'),
        isSeeker
          ? apiClient.get<SavedJob[]>('/api/seeker/saved-jobs').catch(() => ({ data: [] as SavedJob[] }))
          : Promise.resolve({ data: [] as SavedJob[] }),
        isSeeker
          ? apiClient.get<Application[]>('/api/applications/seeker').catch(() => ({ data: [] as Application[] }))
          : Promise.resolve({ data: [] as Application[] }),
      ]);
      setJobs(Array.isArray(jobsRes.data) ? jobsRes.data : []);
      loadedOnceRef.current = true;

      if (isSeeker) {
        setSavedJobIds(
          (savedRes.data || []).map((s) => s.job?.id).filter((id): id is number => Boolean(id))
        );
        const statusMap: Record<number, string> = {};
        (appsRes.data || []).forEach((a) => {
          if (a.job?.id) {
            statusMap[a.job.id] = a.status || 'PENDING';
          }
        });
        setAppliedStatuses(statusMap);
      } else {
        setSavedJobIds([]);
        setAppliedStatuses({});
      }
    } catch {
      if (!silent) {
        toast.error('Failed to load job listings');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user, toast]);

  useEffect(() => {
    fetchAll(false);
    return subscribeDataSync(['jobs', 'saved', 'applications', 'all'], () => {
      fetchAll(true);
    });
  }, [fetchAll]);

  useFocusEffect(
    useCallback(() => {
      if (loadedOnceRef.current) {
        fetchAll(true);
      }
    }, [fetchAll])
  );

  const handleToggleSave = async (jobId: number) => {
    if (!user) {
      toast.info('Please sign in to save jobs');
      onOpenAuth('SEEKER');
      return;
    }
    if (!isSeekerAccessRole(user.role)) {
      toast.warning('Only Job Seekers can bookmark jobs');
      return;
    }
    try {
      await apiClient.post(`/api/seeker/save-job/${jobId}`);
      const exists = savedJobIds.includes(jobId);
      setSavedJobIds((prev) => (exists ? prev.filter((id) => id !== jobId) : [...prev, jobId]));
      emitDataSync('saved');
      toast.success(exists ? 'Removed from saved jobs' : 'Job saved!');
    } catch {
      toast.error('Failed to update saved jobs');
    }
  };

  const handleApply = async (jobId: number) => {
    if (!user) {
      toast.info('Please sign in to apply for jobs');
      onOpenAuth('SEEKER');
      return;
    }
    if (!isSeekerAccessRole(user.role)) {
      toast.warning('Only Job Seekers can apply for jobs');
      return;
    }
    try {
      await apiClient.post(`/api/applications/${jobId}`);
      setAppliedStatuses((prev) => ({ ...prev, [jobId]: 'PENDING' }));
      emitDataSync('applications', 'notifications');
      toast.success('Application submitted successfully!');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to apply for this job'));
    }
  };

  const clearFilters = () => {
    setSearchTerm('');
    setLocationTerm('');
    setFreshnessFilter('all');
    toast.info('Filters cleared');
  };

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        job.title?.toLowerCase().includes(q) ||
        job.company?.toLowerCase().includes(q) ||
        job.description?.toLowerCase().includes(q) ||
        job.tags?.some((t) => t.toLowerCase().includes(q));

      const loc = locationTerm.trim().toLowerCase();
      const matchesLocation = !loc || job.location?.toLowerCase().includes(loc);

      let matchesFreshness = true;
      if (freshnessFilter !== 'all' && job.postedAt) {
        const diffDays = Math.floor(
          (Date.now() - new Date(job.postedAt).getTime()) / (1000 * 60 * 60 * 24)
        );
        matchesFreshness = diffDays <= Number(freshnessFilter);
      }
      return matchesSearch && matchesLocation && matchesFreshness;
    });
  }, [jobs, searchTerm, locationTerm, freshnessFilter]);

  const hasFilters = Boolean(searchTerm || locationTerm || freshnessFilter !== 'all');

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Explore Jobs"
        onPressSignIn={() => onOpenAuth()}
      />

      <FlatList
        data={filteredJobs}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchAll();
            }}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.filterHeader}>
            <Text style={[styles.pageTitle, { color: colors.text }]}>
              Explore Top Roles on <Text style={{ color: colors.primary }}>Shivani Tech</Text>
            </Text>

            <View
              style={[
                styles.filterCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={[styles.inputBox, { backgroundColor: colors.cardMuted, borderColor: colors.border }]}>
                <Search size={17} color={colors.textMuted} />
                <TextInput
                  placeholder="Job title, skills, or company"
                  placeholderTextColor={colors.textMuted}
                  value={searchTerm}
                  onChangeText={setSearchTerm}
                  returnKeyType="search"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[styles.inputText, { color: colors.text }]}
                />
                {searchTerm ? (
                  <TouchableOpacity onPress={() => setSearchTerm('')}>
                    <X size={16} color={colors.textMuted} />
                  </TouchableOpacity>
                ) : null}
              </View>

              <View style={[styles.inputBox, { backgroundColor: colors.cardMuted, borderColor: colors.border }]}>
                <MapPin size={17} color={colors.textMuted} />
                <TextInput
                  placeholder="Location or 'Remote'"
                  placeholderTextColor={colors.textMuted}
                  value={locationTerm}
                  onChangeText={setLocationTerm}
                  returnKeyType="search"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[styles.inputText, { color: colors.text }]}
                />
                {locationTerm ? (
                  <TouchableOpacity onPress={() => setLocationTerm('')}>
                    <X size={16} color={colors.textMuted} />
                  </TouchableOpacity>
                ) : null}
              </View>

              <SelectPicker
                value={freshnessFilter}
                onChange={setFreshnessFilter}
                options={[
                  { value: 'all', label: 'Posted: Any time' },
                  { value: '1', label: 'Past 24 hours' },
                  { value: '3', label: 'Past 3 days' },
                  { value: '7', label: 'Past 7 days' },
                  { value: '14', label: 'Past 14 days' },
                ]}
              />

              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow}>
                {QUICK_CHIPS.map((chip) => {
                  const active =
                    chip.type === 'loc'
                      ? locationTerm.toLowerCase() === chip.value.toLowerCase()
                      : searchTerm.toLowerCase() === chip.value.toLowerCase();
                  return (
                    <FilterChip
                      key={chip.label}
                      label={chip.label}
                      active={active}
                      onPress={() => {
                        if (chip.type === 'loc') {
                          setLocationTerm(active ? '' : chip.value);
                        } else {
                          setSearchTerm(active ? '' : chip.value);
                        }
                      }}
                    />
                  );
                })}
              </ScrollView>

              <View style={[styles.countRow, { borderTopColor: colors.borderSubtle }]}>
                <Text style={[styles.countText, { color: colors.textMuted }]}>
                  Showing <Text style={{ color: colors.text, fontWeight: '700' }}>{filteredJobs.length}</Text>{' '}
                  {filteredJobs.length === 1 ? 'role' : 'roles'}
                </Text>
                {hasFilters ? (
                  <TouchableOpacity onPress={clearFilters}>
                    <Text style={[styles.clearText, { color: colors.primaryText }]}>Clear filters</Text>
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
            isSaved={savedJobIds.includes(item.id)}
            onToggleSave={handleToggleSave}
            applied={Object.prototype.hasOwnProperty.call(appliedStatuses, item.id)}
            appStatus={appliedStatuses[item.id]}
            onApply={handleApply}
          />
        )}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator size="large" color={colors.primary} style={styles.loaderPad} />
          ) : (
            <EmptyState
              icon={<Briefcase size={28} color={colors.primary} />}
              title="No jobs match your filters"
              subtitle="Try clearing your search terms or checking other locations."
              actionTitle={hasFilters ? 'Show All Jobs' : undefined}
              onAction={hasFilters ? clearFilters : undefined}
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
  filterHeader: { marginBottom: 8 },
  pageTitle: { fontSize: 22, fontWeight: '800', marginBottom: 12 },
  filterCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 44,
  },
  inputText: {
    flex: 1,
    fontSize: 14,
    height: 40,
    paddingVertical: 0,
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  chipsRow: { marginTop: -2 },
  countRow: {
    borderTopWidth: 1,
    paddingTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  countText: { fontSize: 13 },
  clearText: { fontSize: 13, fontWeight: '700' },
  loaderPad: { paddingVertical: 40 },
});
