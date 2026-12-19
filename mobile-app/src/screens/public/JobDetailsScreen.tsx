import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  Share,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  MapPin,
  Briefcase,
  Clock,
  Bookmark,
  Share2,
  CheckCircle2,
  Send,
  Building2,
} from 'lucide-react-native';
import { apiClient } from '../../config/api';
import { Application, isSeekerAccessRole, Job, SavedJob } from '../../types/models';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton } from '../../components/FormPrimitives';
import { emitDataSync, subscribeDataSync } from '../../utils/dataSync';
import {
  extractErrorMessage,
  formatPostedDate,
  formatSalaryDisplay,
  getInitials,
  resolveAssetUrl,
} from '../../utils/helpers';
import { RootStackParamList } from '../../navigation/types';

type RouteType = RouteProp<RootStackParamList, 'JobDetails'>;
type Nav = NativeStackNavigationProp<RootStackParamList>;

export const JobDetailsScreen: React.FC<{ onOpenAuth: (role?: 'SEEKER' | 'EMPLOYER') => void }> = ({
  onOpenAuth,
}) => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const toast = useToast();
  const route = useRoute<RouteType>();
  const navigation = useNavigation<Nav>();

  const { jobId, initialJob } = route.params;
  const [job, setJob] = useState<Job | null>(initialJob || null);
  const [relatedJobs, setRelatedJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(!initialJob);
  const [isSaved, setIsSaved] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const [applying, setApplying] = useState(false);
  const loadedOnceRef = useRef(false);

  const loadJobDetails = useCallback(async () => {
    const isSeeker = Boolean(user && isSeekerAccessRole(user.role));
    try {
      const [detailRes, allRes, appsRes, savedRes] = await Promise.all([
        apiClient.get<Job>(`/api/jobs/${jobId}`),
        apiClient.get<Job[]>('/api/jobs').catch(() => ({ data: [] as Job[] })),
        isSeeker
          ? apiClient.get<Application[]>('/api/applications/seeker').catch(() => ({ data: [] as Application[] }))
          : Promise.resolve({ data: [] as Application[] }),
        isSeeker
          ? apiClient.get<SavedJob[]>('/api/seeker/saved-jobs').catch(() => ({ data: [] as SavedJob[] }))
          : Promise.resolve({ data: [] as SavedJob[] }),
      ]);
      setJob(detailRes.data);
      if (Array.isArray(allRes.data)) {
        setRelatedJobs(allRes.data.filter((j) => j.id !== jobId).slice(0, 3));
      }
      if (isSeeker) {
        setHasApplied((appsRes.data || []).some((a) => a.job?.id === jobId));
        setIsSaved((savedRes.data || []).some((s) => s.job?.id === jobId));
      } else {
        setHasApplied(false);
        setIsSaved(false);
      }
      loadedOnceRef.current = true;
    } catch {
      if (!initialJob) {
        toast.error('This job posting could not be loaded.');
      }
    } finally {
      setLoading(false);
    }
  }, [jobId, initialJob, user, toast]);

  useEffect(() => {
    loadJobDetails();
    return subscribeDataSync(['jobs', 'applications', 'saved', 'all'], () => {
      loadJobDetails();
    });
  }, [loadJobDetails]);

  useFocusEffect(
    useCallback(() => {
      if (loadedOnceRef.current) {
        loadJobDetails();
      }
    }, [loadJobDetails])
  );

  const handleApply = async () => {
    if (!user) {
      toast.info('Please sign in to apply for this job');
      onOpenAuth('SEEKER');
      return;
    }
    if (!isSeekerAccessRole(user.role)) {
      toast.warning('Only Job Seekers can apply for jobs');
      return;
    }
    try {
      setApplying(true);
      await apiClient.post(`/api/applications/${jobId}`);
      setHasApplied(true);
      emitDataSync('applications', 'notifications');
      toast.success('Application submitted successfully!');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to submit application'));
    } finally {
      setApplying(false);
    }
  };

  const handleSaveToggle = async () => {
    if (!user) {
      toast.info('Please sign in to save this job');
      onOpenAuth('SEEKER');
      return;
    }
    if (!isSeekerAccessRole(user.role)) {
      toast.warning('Only Job Seekers can save jobs');
      return;
    }
    try {
      await apiClient.post(`/api/seeker/save-job/${jobId}`);
      const next = !isSaved;
      setIsSaved(next);
      emitDataSync('saved');
      toast.success(next ? 'Job saved successfully!' : 'Job removed from saved list');
    } catch {
      toast.error('Failed to update saved jobs');
    }
  };

  const handleShare = async () => {
    if (!job) {
      return;
    }
    await Share.share({
      title: `${job.title} at ${job.company}`,
      message: `Check out ${job.title} at ${job.company} on Shivani Technologies: https://shivanitech.in/jobs/${job.id}`,
    }).catch(() => {});
  };

  const logoUri = resolveAssetUrl(job?.employer?.profilePicUrl);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Job Details"
        showBack
        onBack={() => navigation.goBack()}
      />

      {loading || !job ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <View
              style={[
                styles.heroCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.topRow}>
                <View
                  style={[
                    styles.logoBox,
                    { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
                  ]}
                >
                  {logoUri ? (
                    <Image source={{ uri: logoUri }} style={styles.logoImg} />
                  ) : (
                    <Text style={[styles.logoInitials, { color: colors.primary }]}>
                      {getInitials(job.company || 'C')}
                    </Text>
                  )}
                </View>

                <View style={styles.titleCol}>
                  <Text style={[styles.jobTitle, { color: colors.text }]}>{job.title}</Text>
                  <Text style={[styles.companyName, { color: colors.textSecondary }]}>
                    {job.company}
                  </Text>
                </View>
              </View>

              <View style={styles.metaGrid}>
                <View style={[styles.metaChip, { backgroundColor: colors.cardMuted, borderColor: colors.borderSubtle }]}>
                  <MapPin size={14} color={colors.primary} />
                  <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                    {job.location || 'Chennai'}
                  </Text>
                </View>
                <View style={[styles.metaChip, { backgroundColor: colors.cardMuted, borderColor: colors.borderSubtle }]}>
                  <Briefcase size={14} color={colors.primary} />
                  <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                    {job.type || 'Full-time'}
                  </Text>
                </View>
                <View style={[styles.metaChip, { backgroundColor: colors.cardMuted, borderColor: colors.borderSubtle }]}>
                  <Clock size={14} color={colors.textMuted} />
                  <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                    {formatPostedDate(job.postedAt)}
                  </Text>
                </View>
              </View>

              <View style={[styles.salaryBanner, { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }]}>
                <Text style={[styles.salaryLabel, { color: colors.primaryText }]}>COMPENSATION</Text>
                <Text style={[styles.salaryVal, { color: colors.text }]}>
                  {formatSalaryDisplay(job.salary)}
                </Text>
              </View>
            </View>

            {/* Overview */}
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Role Overview</Text>
              <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
                {job.description?.trim()
                  ? job.description.trim()
                  : `We are looking for a skilled ${job.title} to join ${job.company}. Apply directly through Shivani Technologies for quick interview coordination.`}
              </Text>

              {Array.isArray(job.tags) && job.tags.filter(Boolean).length > 0 ? (
                <View style={styles.skillsBlock}>
                  <Text style={[styles.subTitle, { color: colors.text }]}>Required Skills</Text>
                  <View style={styles.tagsWrap}>
                    {job.tags.filter(Boolean).map((tag, i) => (
                      <View
                        key={`${tag}-${i}`}
                        style={[
                          styles.tagPill,
                          { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                        ]}
                      >
                        <Text style={[styles.tagText, { color: colors.textSecondary }]}>{tag}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}
            </View>

            {/* About Employer */}
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.orgRow}>
                <Building2 size={18} color={colors.primary} />
                <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0 }]}>
                  Hiring Organization
                </Text>
              </View>
              <Text style={[styles.orgName, { color: colors.text }]}>{job.company}</Text>
              <Text style={[styles.bodyText, { color: colors.textMuted }]}>
                {job.employer?.companyDescription ||
                  `Verified recruitment partner on Shivani Technologies hiring in ${job.location || 'India'}.`}
              </Text>
            </View>

            {/* Related Jobs */}
            {relatedJobs.length > 0 ? (
              <View style={styles.relatedWrap}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>More Open Roles</Text>
                {relatedJobs.map((rj) => (
                  <TouchableOpacity
                    key={rj.id}
                    onPress={() => navigation.push('JobDetails', { jobId: rj.id, initialJob: rj })}
                    style={[
                      styles.relatedItem,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    <View style={styles.relatedInfo}>
                      <Text style={[styles.relatedTitle, { color: colors.text }]}>{rj.title}</Text>
                      <Text style={[styles.relatedMeta, { color: colors.textMuted }]}>
                        {rj.company} • {rj.location || 'Chennai'}
                      </Text>
                    </View>
                    <Text style={[styles.relatedSalary, { color: colors.primaryText }]}>
                      {formatSalaryDisplay(rj.salary)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}
          </ScrollView>

          {/* Bottom Sticky Bar */}
          <View
            style={[
              styles.bottomBar,
              { backgroundColor: colors.surface, borderTopColor: colors.border },
            ]}
          >
            <TouchableOpacity
              onPress={handleSaveToggle}
              style={[
                styles.iconActionBtn,
                {
                  backgroundColor: isSaved ? colors.primarySoft : colors.cardMuted,
                  borderColor: isSaved ? colors.primaryBorder : colors.border,
                },
              ]}
            >
              <Bookmark
                size={20}
                color={isSaved ? colors.primary : colors.textSecondary}
                fill={isSaved ? colors.primary : 'none'}
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleShare}
              style={[
                styles.iconActionBtn,
                { backgroundColor: colors.cardMuted, borderColor: colors.border },
              ]}
            >
              <Share2 size={20} color={colors.textSecondary} />
            </TouchableOpacity>

            <View style={styles.applyWrap}>
              {hasApplied ? (
                <PrimaryButton
                  title="Applied"
                  variant="success"
                  onPress={() => {}}
                  disabled
                  leftIcon={<CheckCircle2 size={17} color="#ffffff" />}
                />
              ) : (
                <PrimaryButton
                  title={applying ? 'Submitting...' : 'Apply Now'}
                  onPress={handleApply}
                  loading={applying}
                  rightIcon={<Send size={16} color="#ffffff" />}
                />
              )}
            </View>
          </View>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { padding: 16, paddingBottom: 24 },
  heroCard: { borderRadius: 18, borderWidth: 1, padding: 16, marginBottom: 14 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 14 },
  logoBox: {
    width: 58,
    height: 58,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImg: { width: '100%', height: '100%' },
  logoInitials: { fontSize: 20, fontWeight: '800' },
  titleCol: { flex: 1 },
  jobTitle: { fontSize: 20, fontWeight: '800', lineHeight: 26 },
  companyName: { fontSize: 14.5, fontWeight: '600', marginTop: 2 },
  metaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  metaText: { fontSize: 12.5, fontWeight: '600' },
  salaryBanner: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  salaryLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  salaryVal: { fontSize: 15, fontWeight: '800' },
  sectionCard: { borderRadius: 18, borderWidth: 1, padding: 16, marginBottom: 14 },
  sectionTitle: { fontSize: 17, fontWeight: '700', marginBottom: 10 },
  bodyText: { fontSize: 14, lineHeight: 21 },
  skillsBlock: { marginTop: 16 },
  subTitle: { fontSize: 14.5, fontWeight: '700', marginBottom: 8 },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tagPill: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 5 },
  tagText: { fontSize: 12.5, fontWeight: '600' },
  orgRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  orgName: { fontSize: 15.5, fontWeight: '700', marginBottom: 4 },
  relatedWrap: { marginTop: 4 },
  relatedItem: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  relatedInfo: { flex: 1, marginRight: 10 },
  relatedTitle: { fontSize: 15, fontWeight: '700' },
  relatedMeta: { fontSize: 12.5, marginTop: 2 },
  relatedSalary: { fontSize: 13, fontWeight: '700' },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  iconActionBtn: {
    width: 46,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyWrap: { flex: 1 },
});
