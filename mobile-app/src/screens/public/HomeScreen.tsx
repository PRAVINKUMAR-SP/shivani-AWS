import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Search,
  MapPin,
  Briefcase,
  Award,
  ArrowRight,
  Sparkles,
  FileCheck2,
  ShieldCheck,
  CheckCircle2,
  UserCheck,
  Globe,
  Smartphone,
  TrendingUp,
  Code,
  Home as HomeIcon,
  Building2,
  BarChart2,
  GraduationCap,
  Monitor,
  Settings,
  ChevronRight,
  X,
} from 'lucide-react-native';
import { apiClient } from '../../config/api';
import { Job } from '../../types/models';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { AppHeader } from '../../components/AppHeader';
import { JobCard } from '../../components/JobCard';
import { PrimaryButton } from '../../components/FormPrimitives';
import { subscribeDataSync } from '../../utils/dataSync';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const TRENDING_PILLS = [
  { label: 'React Developer', slug: 'react', q: 'React', location: '' },
  { label: 'Java Developer', slug: 'java-developer', q: 'Java', location: '' },
  { label: 'Fresher Jobs', slug: 'fresher', q: 'Fresher', location: '' },
  { label: 'Chennai Openings', slug: 'chennai', q: '', location: 'Chennai' },
  { label: 'Remote Roles', slug: 'remote', q: '', location: 'Remote' },
];

const CATEGORIES = [
  { label: 'Remote', Icon: HomeIcon, q: '', location: 'Remote', slug: 'remote' },
  { label: 'MNC', Icon: Building2, q: 'MNC', location: '', slug: 'mnc' },
  { label: 'Data Science', Icon: BarChart2, q: 'Data', location: '', slug: 'data-science' },
  { label: 'Internship', Icon: Award, q: 'Intern', location: '', slug: 'internship' },
  { label: 'HR', Icon: UserCheck, q: 'HR', location: '', slug: 'hr' },
  { label: 'Engineering', Icon: Settings, q: 'Engineer', location: '', slug: 'engineering' },
  { label: 'Analytics', Icon: Search, q: 'Analytics', location: '', slug: 'analytics' },
  { label: 'Fresher', Icon: GraduationCap, q: '', location: '', slug: 'fresher' },
  { label: 'Software & IT', Icon: Monitor, q: '', location: '', slug: 'software-developer' },
  { label: 'Project Mgmt', Icon: CheckCircle2, q: 'Project', location: '', slug: 'project-mgmt' },
];

export const HomeScreen: React.FC<{ onOpenAuth: (role?: 'SEEKER' | 'EMPLOYER') => void }> = ({
  onOpenAuth,
}) => {
  const { colors } = useTheme();
  const toast = useToast();
  const navigation = useNavigation<Nav>();

  const [searchQuery, setSearchQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [featuredJobs, setFeaturedJobs] = useState<Job[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const loadedOnceRef = useRef(false);

  const loadFeaturedJobs = useCallback(async () => {
    try {
      const res = await apiClient.get<Job[]>('/api/jobs');
      if (Array.isArray(res.data)) {
        setFeaturedJobs(res.data.slice(0, 3));
        loadedOnceRef.current = true;
      }
    } catch {
      // Keep UI responsive offline/cold-start
    } finally {
      setLoadingJobs(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadFeaturedJobs();
    return subscribeDataSync(['jobs', 'all'], () => {
      loadFeaturedJobs();
    });
  }, [loadFeaturedJobs]);

  useFocusEffect(
    useCallback(() => {
      if (loadedOnceRef.current) {
        loadFeaturedJobs();
      }
    }, [loadFeaturedJobs])
  );

  const handleHeroSearch = () => {
    const q = searchQuery.trim();
    const loc = locationQuery.trim();
    toast.info(q || loc ? 'Showing matching job openings' : 'Showing all verified openings');
    navigation.navigate('CategoryJobs', {
      slug: 'search',
      title: q || loc ? `Jobs${q ? ` - ${q}` : ''}${loc ? ` in ${loc}` : ''}` : 'Explore Top Roles',
      q,
      location: loc,
    });
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader onPressSignIn={() => onOpenAuth()} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadFeaturedJobs();
            }}
            tintColor={colors.primary}
          />
        }
      >
        {/* Hero Block */}
        <View style={styles.heroWrap}>
          <View
            style={[
              styles.verifiedPill,
              { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
            ]}
          >
            <Briefcase size={13} color={colors.primary} />
            <Text style={[styles.verifiedText, { color: colors.primaryText }]}>
              Verified Hiring & Career Platform
            </Text>
          </View>

          <Text style={[styles.heroTitle, { color: colors.text }]}>
            Build your{' '}
            <Text style={{ color: colors.primary }}>next career move</Text> with Shivani
            Technologies
          </Text>

          <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
            Discover verified tech and enterprise roles, showcase skills through timed
            assessments, and connect directly with hiring managers across India.
          </Text>

          {/* Hero Inline Search Card */}
          <View
            style={[
              styles.searchCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.searchInputRow, { borderBottomColor: colors.borderSubtle }]}>
              <Search size={18} color={colors.primary} />
              <TextInput
                placeholder="Role, skill or company (e.g. Java, React)"
                placeholderTextColor={colors.textMuted}
                value={searchQuery}
                onChangeText={setSearchQuery}
                returnKeyType="search"
                autoCapitalize="none"
                autoCorrect={false}
                onSubmitEditing={handleHeroSearch}
                style={[styles.searchInput, { color: colors.text }]}
              />
              {searchQuery ? (
                <TouchableOpacity
                  onPress={() => setSearchQuery('')}
                  accessibilityLabel="Clear search query"
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <X size={16} color={colors.textMuted} />
                </TouchableOpacity>
              ) : null}
            </View>
            <View style={styles.searchInputRowNoBorder}>
              <MapPin size={18} color={colors.textMuted} />
              <TextInput
                placeholder="City or Remote"
                placeholderTextColor={colors.textMuted}
                value={locationQuery}
                onChangeText={setLocationQuery}
                returnKeyType="search"
                autoCapitalize="none"
                autoCorrect={false}
                onSubmitEditing={handleHeroSearch}
                style={[styles.searchInput, { color: colors.text }]}
              />
              {locationQuery ? (
                <TouchableOpacity
                  onPress={() => setLocationQuery('')}
                  accessibilityLabel="Clear location query"
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <X size={16} color={colors.textMuted} />
                </TouchableOpacity>
              ) : null}
            </View>
            <PrimaryButton title="Search Jobs" onPress={handleHeroSearch} />
          </View>

          {/* Trending Searches */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.trendingRow}
          >
            {TRENDING_PILLS.map((item) => (
              <TouchableOpacity
                key={item.slug}
                onPress={() =>
                  navigation.navigate('CategoryJobs', {
                    slug: item.slug,
                    title: item.label,
                    q: item.q,
                    location: item.location,
                  })
                }
                style={[
                  styles.trendingChip,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.trendingText, { color: colors.textSecondary }]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Hero Action Buttons */}
          <View style={styles.heroActions}>
            <PrimaryButton
              title="Sign In / Register"
              onPress={() => onOpenAuth()}
              rightIcon={<ArrowRight size={17} color="#ffffff" />}
            />
            <PrimaryButton
              title="Take Skill Test"
              variant="secondary"
              onPress={() => navigation.navigate('SkillTest')}
              leftIcon={<Award size={17} color={colors.primary} />}
            />
          </View>
        </View>

        {/* Explore By Category */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionEyebrow, { color: colors.textMuted }]}>
              EXPLORE BY CATEGORY
            </Text>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('CategoryJobs', { slug: 'all', title: 'All Verified Jobs' })
              }
            >
              <Text style={[styles.viewAllLink, { color: colors.primaryText }]}>View all jobs</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.categoryGrid}>
            {CATEGORIES.map(({ label, Icon, q, location, slug }) => (
              <TouchableOpacity
                key={label}
                activeOpacity={0.8}
                onPress={() =>
                  navigation.navigate('CategoryJobs', {
                    slug,
                    title: `${label} Jobs`,
                    q,
                    location,
                  })
                }
                style={[
                  styles.categoryCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={[styles.categoryIconBox, { backgroundColor: colors.surfaceAlt }]}>
                  <Icon size={16} color={colors.primary} />
                </View>
                <Text style={[styles.categoryLabel, { color: colors.text }]} numberOfLines={1}>
                  {label}
                </Text>
                <ChevronRight size={14} color={colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Featured Opportunities */}
        <View
          style={[
            styles.featuredSection,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.sectionHeaderRow}>
            <View>
              <View style={styles.eyebrowWithIcon}>
                <Sparkles size={13} color={colors.primary} />
                <Text style={[styles.sectionEyebrow, { color: colors.primaryText }]}>
                  LATEST OPENINGS
                </Text>
              </View>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Featured Opportunities
              </Text>
            </View>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('CategoryJobs', { slug: 'all', title: 'All Verified Jobs' })
              }
              style={styles.inlineLink}
            >
              <Text style={[styles.viewAllLink, { color: colors.primaryText }]}>Browse all</Text>
              <ArrowRight size={14} color={colors.primaryText} />
            </TouchableOpacity>
          </View>

          {loadingJobs ? (
            <ActivityIndicator size="large" color={colors.primary} style={styles.loaderPad} />
          ) : featuredJobs.length === 0 ? (
            <Text style={[styles.emptyHint, { color: colors.textMuted }]}>
              Pull down to refresh active job openings.
            </Text>
          ) : (
            featuredJobs.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                onPress={(jobId) => navigation.navigate('JobDetails', { jobId, initialJob: job })}
                onToggleSave={() => {
                  toast.info('Please sign in to bookmark jobs');
                  onOpenAuth('SEEKER');
                }}
                onApply={() => {
                  toast.info('Please sign in to apply for jobs');
                  onOpenAuth('SEEKER');
                }}
              />
            ))
          )}
        </View>

        {/* Get Hired in 3 Clear Steps */}
        <View style={styles.sectionBlock}>
          <Text style={[styles.centerHeading, { color: colors.text }]}>
            Get Hired in 3 Clear Steps
          </Text>
          <Text style={[styles.centerSub, { color: colors.textMuted }]}>
            Built for faster applications on mobile and transparent tracking at every stage.
          </Text>

          {[
            {
              step: '01',
              title: 'Create Profile & Upload CV',
              desc: 'Set up your skills, target role, education, and resume in under two minutes.',
              Icon: FileCheck2,
            },
            {
              step: '02',
              title: 'Verify Your Technical Skills',
              desc: 'Take a 20-question domain assessment to stand out directly to verified recruiters.',
              Icon: Award,
            },
            {
              step: '03',
              title: 'Apply & Track Every Stage',
              desc: 'Apply with one tap and monitor resume views, shortlists, and interviews live.',
              Icon: ShieldCheck,
            },
          ].map(({ step, title, desc, Icon }) => (
            <View
              key={step}
              style={[
                styles.stepCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.stepTop}>
                <View style={[styles.stepIcon, { backgroundColor: colors.primarySoft }]}>
                  <Icon size={20} color={colors.primary} />
                </View>
                <Text style={[styles.stepNum, { color: colors.border }]}>{step}</Text>
              </View>
              <Text style={[styles.stepTitle, { color: colors.text }]}>{title}</Text>
              <Text style={[styles.stepDesc, { color: colors.textMuted }]}>{desc}</Text>
            </View>
          ))}
        </View>

        {/* IT Services Snapshot */}
        <View style={styles.sectionBlock}>
          <Text style={[styles.centerHeading, { color: colors.text }]}>
            Career & IT Services
          </Text>
          <View style={styles.servicesGrid}>
            {[
              { title: 'Website Dev', Icon: Globe, color: colors.primary },
              { title: 'Mobile Apps', Icon: Smartphone, color: colors.purple },
              { title: 'SEO Growth', Icon: TrendingUp, color: colors.success },
              { title: 'Full Stack', Icon: Code, color: colors.warning },
            ].map(({ title, Icon, color }) => (
              <TouchableOpacity
                key={title}
                onPress={() => navigation.navigate('Services')}
                style={[
                  styles.miniServiceCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Icon size={22} color={color} />
                <Text style={[styles.miniServiceTitle, { color: colors.text }]}>{title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Employer CTA Banner */}
        <View
          style={[
            styles.ctaBanner,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Empowering careers through <Text style={{ color: colors.primary }}>innovation</Text>
          </Text>
          <Text style={[styles.stepDesc, { color: colors.textSecondary, marginTop: 6 }]}>
            10K+ Career Opportunities • 95% Employer Satisfaction • 6 Verified Skill Tracks
          </Text>
          <View style={styles.ctaBtns}>
            <PrimaryButton
              title="Hiring? Post Jobs Free"
              onPress={() => onOpenAuth('EMPLOYER')}
            />
            <PrimaryButton
              title="Contact Our Team"
              variant="secondary"
              onPress={() => navigation.navigate('Contact')}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { paddingBottom: 28 },
  heroWrap: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 14,
  },
  verifiedPill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 14,
  },
  verifiedText: { fontSize: 12, fontWeight: '700' },
  heroTitle: {
    fontSize: 27,
    fontWeight: '800',
    lineHeight: 34,
    textAlign: 'center',
    marginBottom: 10,
  },
  heroSubtitle: {
    fontSize: 14,
    lineHeight: 20.5,
    textAlign: 'center',
    marginBottom: 18,
  },
  searchCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
    gap: 8,
    marginBottom: 12,
  },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderBottomWidth: 1,
  },
  searchInputRowNoBorder: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 6,
    paddingVertical: 4,
    marginBottom: 4,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    height: 40,
    paddingVertical: 0,
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  trendingRow: {
    paddingVertical: 4,
    gap: 8,
    marginBottom: 14,
  },
  trendingChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    marginRight: 8,
  },
  trendingText: { fontSize: 12, fontWeight: '600' },
  heroActions: {
    gap: 10,
  },
  sectionBlock: {
    paddingHorizontal: 16,
    paddingTop: 18,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  eyebrowWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 3,
  },
  sectionEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  viewAllLink: { fontSize: 13, fontWeight: '700' },
  inlineLink: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  categoryCard: {
    width: '48.3%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: 14,
    borderWidth: 1,
  },
  categoryIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  featuredSection: {
    marginTop: 18,
    paddingHorizontal: 16,
    paddingVertical: 18,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  loaderPad: { paddingVertical: 28 },
  emptyHint: { textAlign: 'center', paddingVertical: 20, fontSize: 13.5 },
  centerHeading: {
    fontSize: 21,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  centerSub: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 14,
  },
  stepCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 10,
  },
  stepTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  stepIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNum: { fontSize: 18, fontWeight: '900' },
  stepTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  stepDesc: { fontSize: 13, lineHeight: 19 },
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 8,
  },
  miniServiceCard: {
    width: '48.3%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
    gap: 8,
  },
  miniServiceTitle: { fontSize: 14, fontWeight: '700' },
  ctaBanner: {
    marginHorizontal: 16,
    marginTop: 20,
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  ctaBtns: {
    marginTop: 14,
    gap: 10,
  },
});
