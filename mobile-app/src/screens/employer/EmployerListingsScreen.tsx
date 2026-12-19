import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Briefcase, Users, MapPin, Clock, Edit3, Trash2, Plus } from 'lucide-react-native';
import { apiClient } from '../../config/api';
import { Application, Job } from '../../types/models';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { AppHeader } from '../../components/AppHeader';
import { EmptyState } from '../../components/FormPrimitives';
import { formatPostedDate, formatSalaryDisplay } from '../../utils/helpers';

export const EmployerListingsScreen: React.FC<{ onEditJob: (job?: Job) => void }> = ({
  onEditJob,
}) => {
  const { colors } = useTheme();
  const toast = useToast();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [jobsRes, appsRes] = await Promise.all([
        apiClient.get<Job[]>('/api/jobs/employer').catch(() => ({ data: [] as Job[] })),
        apiClient
          .get<Application[]>('/api/applications/employer')
          .catch(() => ({ data: [] as Application[] })),
      ]);
      setJobs(Array.isArray(jobsRes.data) ? jobsRes.data : []);
      setApps(Array.isArray(appsRes.data) ? appsRes.data : []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleDelete = (jobId: number) => {
    Alert.alert('Delete Job', 'Remove this job listing and its related applications?', [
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
      <AppHeader title="My Job Listings" />
      <FlatList
        data={jobs}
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
          const appCount = apps.filter((a) => a.job?.id === item.id).length;
          return (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.topRow}>
                <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
                <View style={[styles.typeBadge, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
                  <Text style={[styles.typeText, { color: colors.textSecondary }]}>
                    {item.type || 'Full-time'}
                  </Text>
                </View>
              </View>

              <View style={styles.metaLine}>
                <MapPin size={13} color={colors.textMuted} />
                <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                  {item.location || 'Chennai'}
                </Text>
                <Text style={[styles.salary, { color: colors.text }]}>
                  • {formatSalaryDisplay(item.salary)}
                </Text>
              </View>

              <View style={styles.statsRow}>
                <View style={[styles.appPill, { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }]}>
                  <Users size={13} color={colors.primary} />
                  <Text style={[styles.appText, { color: colors.primaryText }]}>
                    {appCount} Applicants
                  </Text>
                </View>
                <View style={styles.metaLine}>
                  <Clock size={12} color={colors.textMuted} />
                  <Text style={[styles.timeText, { color: colors.textMuted }]}>
                    {formatPostedDate(item.postedAt)}
                  </Text>
                </View>
              </View>

              <View style={[styles.actionsRow, { borderTopColor: colors.borderSubtle }]}>
                <TouchableOpacity
                  onPress={() => onEditJob(item)}
                  style={[styles.actionBtn, { backgroundColor: colors.primarySoft }]}
                >
                  <Edit3 size={15} color={colors.primary} />
                  <Text style={[styles.actionText, { color: colors.primaryText }]}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleDelete(item.id)}
                  style={[styles.actionBtn, { backgroundColor: colors.dangerSoft }]}
                >
                  <Trash2 size={15} color={colors.danger} />
                  <Text style={[styles.actionText, { color: colors.danger }]}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator size="large" color={colors.primary} style={styles.loaderPad} />
          ) : (
            <EmptyState
              icon={<Briefcase size={28} color={colors.primary} />}
              title="No jobs posted yet"
              subtitle="Create your first job listing to start receiving applications."
              actionTitle="Post a Job Now"
              onAction={() => onEditJob(undefined)}
            />
          )
        }
      />

      <TouchableOpacity
        onPress={() => onEditJob(undefined)}
        style={[styles.fab, { backgroundColor: colors.primary }]}
        accessibilityLabel="Post new job"
      >
        <Plus size={24} color="#ffffff" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 86 },
  loaderPad: { paddingVertical: 40 },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, marginBottom: 12 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 8 },
  title: { flex: 1, fontSize: 16.5, fontWeight: '700' },
  typeBadge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 8, borderWidth: 1 },
  typeText: { fontSize: 11.5, fontWeight: '600' },
  metaLine: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontSize: 13, textTransform: 'capitalize' },
  salary: { fontSize: 13, fontWeight: '700' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  appPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  appText: { fontSize: 12, fontWeight: '700' },
  timeText: { fontSize: 12 },
  actionsRow: { flexDirection: 'row', gap: 10, borderTopWidth: 1, paddingTop: 12, marginTop: 12 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 40,
    borderRadius: 10,
  },
  actionText: { fontSize: 13.5, fontWeight: '700' },
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 18,
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },
});
