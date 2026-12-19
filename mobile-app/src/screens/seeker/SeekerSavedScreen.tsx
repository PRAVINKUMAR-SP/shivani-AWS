import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, FlatList, RefreshControl, ActivityIndicator, StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Bookmark } from 'lucide-react-native';
import { apiClient } from '../../config/api';
import { Application, Job, SavedJob } from '../../types/models';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { AppHeader } from '../../components/AppHeader';
import { JobCard } from '../../components/JobCard';
import { EmptyState } from '../../components/FormPrimitives';
import { emitDataSync, subscribeDataSync } from '../../utils/dataSync';
import { extractErrorMessage } from '../../utils/helpers';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export const SeekerSavedScreen: React.FC = () => {
  const { colors } = useTheme();
  const toast = useToast();
  const navigation = useNavigation<Nav>();

  const [savedJobs, setSavedJobs] = useState<Job[]>([]);
  const [appliedStatuses, setAppliedStatuses] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const loadedOnceRef = useRef(false);

  const fetchSaved = useCallback(async (silent = false) => {
    try {
      const [savedRes, appsRes] = await Promise.all([
        apiClient.get<SavedJob[]>('/api/seeker/saved-jobs'),
        apiClient.get<Application[]>('/api/applications/seeker').catch(() => ({ data: [] as Application[] })),
      ]);
      const jobsList = (savedRes.data || [])
        .map((s) => s.job)
        .filter((j): j is Job => Boolean(j && j.id));
      setSavedJobs(jobsList);
      loadedOnceRef.current = true;

      const map: Record<number, string> = {};
      (appsRes.data || []).forEach((a) => {
        if (a.job?.id) {
          map[a.job.id] = a.status || 'PENDING';
        }
      });
      setAppliedStatuses(map);
    } catch {
      if (!silent) {
        toast.error('Failed to load saved jobs');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchSaved(false);
    return subscribeDataSync(['saved', 'applications', 'jobs', 'all'], () => {
      fetchSaved(true);
    });
  }, [fetchSaved]);

  useFocusEffect(
    useCallback(() => {
      if (loadedOnceRef.current) {
        fetchSaved(true);
      }
    }, [fetchSaved])
  );

  const handleUnsave = async (jobId: number) => {
    try {
      await apiClient.post(`/api/seeker/save-job/${jobId}`);
      setSavedJobs((prev) => prev.filter((j) => j.id !== jobId));
      emitDataSync('saved');
      toast.info('Removed from saved jobs');
    } catch {
      toast.error('Failed to update saved jobs');
    }
  };

  const handleApply = async (jobId: number) => {
    try {
      await apiClient.post(`/api/applications/${jobId}`);
      setAppliedStatuses((prev) => ({ ...prev, [jobId]: 'PENDING' }));
      emitDataSync('applications', 'notifications');
      toast.success('Application submitted successfully!');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to apply'));
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Saved Jobs"
        onPressNotifications={() => navigation.navigate('Notifications')}
      />
      <FlatList
        data={savedJobs}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchSaved();
            }}
            tintColor={colors.primary}
          />
        }
        renderItem={({ item }) => (
          <JobCard
            job={item}
            isSaved
            onToggleSave={handleUnsave}
            applied={Object.prototype.hasOwnProperty.call(appliedStatuses, item.id)}
            appStatus={appliedStatuses[item.id]}
            onApply={handleApply}
            onPress={(jobId) => navigation.navigate('JobDetails', { jobId, initialJob: item })}
          />
        )}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator size="large" color={colors.primary} style={styles.loaderPad} />
          ) : (
            <EmptyState
              icon={<Bookmark size={28} color={colors.primary} />}
              title="No Saved Jobs Yet"
              subtitle="Bookmark jobs you are interested in to view and apply later."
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
});
