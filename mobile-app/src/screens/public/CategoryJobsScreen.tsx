import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { View, Text, FlatList, RefreshControl, ActivityIndicator, StyleSheet } from 'react-native';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Briefcase } from 'lucide-react-native';
import { apiClient } from '../../config/api';
import { Application, isSeekerAccessRole, Job, SavedJob } from '../../types/models';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AppHeader } from '../../components/AppHeader';
import { JobCard } from '../../components/JobCard';
import { EmptyState } from '../../components/FormPrimitives';
import { emitDataSync, subscribeDataSync } from '../../utils/dataSync';
import { extractErrorMessage } from '../../utils/helpers';
import { RootStackParamList } from '../../navigation/types';

type RouteType = RouteProp<RootStackParamList, 'CategoryJobs'>;
type Nav = NativeStackNavigationProp<RootStackParamList>;

const CATEGORY_PRESETS: Record<
  string,
  { heading: string; intro: string; key: 'location' | 'tag' | 'title'; value: string }
> = {
  chennai: {
    heading: 'IT & Software Developer Jobs in Chennai',
    intro: 'Top software development, engineering, and tech roles across Chennai.',
    key: 'location',
    value: 'chennai',
  },
  fresher: {
    heading: 'Top IT Jobs for Freshers',
    intro: 'Entry-level tech opportunities designed for recent graduates and freshers.',
    key: 'tag',
    value: 'fresher',
  },
  'software-developer': {
    heading: 'Software Developer & Engineering Careers',
    intro: 'Verified Software Developer job openings across product and IT companies.',
    key: 'title',
    value: 'developer',
  },
  'java-developer': {
    heading: 'Java Developer & Spring Boot Vacancies',
    intro: 'Core Java, Spring Boot, and Full Stack vacancies across top employers.',
    key: 'title',
    value: 'java',
  },
};

export const CategoryJobsScreen: React.FC<{
  onOpenAuth: (role?: 'SEEKER' | 'EMPLOYER') => void;
}> = ({ onOpenAuth }) => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const toast = useToast();
  const route = useRoute<RouteType>();
  const navigation = useNavigation<Nav>();

  const { slug, title, q = '', location = '' } = route.params;
  const preset = CATEGORY_PRESETS[slug.toLowerCase()];

  const [jobs, setJobs] = useState<Job[]>([]);
  const [savedIds, setSavedIds] = useState<number[]>([]);
  const [appliedStatuses, setAppliedStatuses] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const loadedOnceRef = useRef(false);

  const fetchData = useCallback(async (silent = false) => {
    try {
      const isSeeker = Boolean(user && isSeekerAccessRole(user.role));
      const [res, savedRes, appsRes] = await Promise.all([
        apiClient.get<Job[]>('/api/jobs'),
        isSeeker
          ? apiClient.get<SavedJob[]>('/api/seeker/saved-jobs').catch(() => ({ data: [] as SavedJob[] }))
          : Promise.resolve({ data: [] as SavedJob[] }),
        isSeeker
          ? apiClient.get<Application[]>('/api/applications/seeker').catch(() => ({ data: [] as Application[] }))
          : Promise.resolve({ data: [] as Application[] }),
      ]);
      setJobs(Array.isArray(res.data) ? res.data : []);
      loadedOnceRef.current = true;
      if (isSeeker) {
        setSavedIds((savedRes.data || []).map((s) => s.job?.id).filter((id): id is number => Boolean(id)));
        const map: Record<number, string> = {};
        (appsRes.data || []).forEach((a) => {
          if (a.job?.id) {
            map[a.job.id] = a.status || 'PENDING';
          }
        });
        setAppliedStatuses(map);
      } else {
        setSavedIds([]);
        setAppliedStatuses({});
      }
    } catch {
      if (!silent) {
        toast.error('Failed to fetch category jobs');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user, toast]);

  useEffect(() => {
    fetchData(false);
    return subscribeDataSync(['jobs', 'saved', 'applications', 'all'], () => {
      fetchData(true);
    });
  }, [fetchData]);

  useFocusEffect(
    useCallback(() => {
      if (loadedOnceRef.current) {
        fetchData(true);
      }
    }, [fetchData])
  );

  const filtered = useMemo(() => {
    if (slug === 'all') {
      return jobs;
    }
    return jobs.filter((job) => {
      if (preset) {
        const v = preset.value.toLowerCase();
        if (preset.key === 'location') {
          return job.location?.toLowerCase().includes(v);
        }
        if (preset.key === 'tag') {
          return job.tags?.some((t) => t.toLowerCase().includes(v)) || job.title?.toLowerCase().includes(v);
        }
        return job.title?.toLowerCase().includes(v) || job.tags?.some((t) => t.toLowerCase().includes(v));
      }
      const qLower = q.trim().toLowerCase();
      const lLower = location.trim().toLowerCase();
      const okQ =
        !qLower ||
        job.title?.toLowerCase().includes(qLower) ||
        job.company?.toLowerCase().includes(qLower) ||
        job.tags?.some((t) => t.toLowerCase().includes(qLower));
      const okL = !lLower || job.location?.toLowerCase().includes(lLower);
      return okQ && okL;
    });
  }, [jobs, slug, preset, q, location]);

  const handleToggleSave = async (jobId: number) => {
    if (!user) {
      toast.info('Please sign in to bookmark jobs');
      onOpenAuth('SEEKER');
      return;
    }
    if (!isSeekerAccessRole(user.role)) {
      toast.warning('Only Job Seekers can save jobs');
      return;
    }
    try {
      await apiClient.post(`/api/seeker/save-job/${jobId}`);
      const exists = savedIds.includes(jobId);
      setSavedIds((prev) => (exists ? prev.filter((id) => id !== jobId) : [...prev, jobId]));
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
      toast.error(extractErrorMessage(err, 'Failed to submit application'));
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader
        title={title || preset?.heading || 'Jobs'}
        showBack
        onBack={() => navigation.goBack()}
      />

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchData();
            }}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            <Text style={[styles.heading, { color: colors.text }]}>
              {preset?.heading || title || 'Matching Job Openings'}
            </Text>
            <Text style={[styles.intro, { color: colors.textMuted }]}>
              {preset?.intro || `${filtered.length} verified open position(s)`}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <JobCard
            job={item}
            onPress={(jobId) => navigation.navigate('JobDetails', { jobId, initialJob: item })}
            isSaved={savedIds.includes(item.id)}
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
              title="No matching openings right now"
              subtitle="Check back soon or browse all available roles on Shivani Tech."
              actionTitle="Browse All Jobs"
              onAction={() => navigation.goBack()}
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
  headerWrap: { marginBottom: 14 },
  heading: { fontSize: 22, fontWeight: '800', marginBottom: 4 },
  intro: { fontSize: 13.5, lineHeight: 19 },
  loaderPad: { paddingVertical: 40 },
});
