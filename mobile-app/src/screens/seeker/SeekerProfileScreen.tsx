import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  Linking,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  MapPin,
  Phone,
  Mail,
  FileText,
  Edit3,
  Award,
  Building2,
  Wrench,
  PhoneCall,
  LogOut,
  ChevronRight,
  Bell,
} from 'lucide-react-native';
import { apiClient } from '../../config/api';
import { UserProfile } from '../../types/models';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton } from '../../components/FormPrimitives';
import { subscribeDataSync } from '../../utils/dataSync';
import { calculateProfileCompletion, getInitials, resolveAssetUrl } from '../../utils/helpers';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export const SeekerProfileScreen: React.FC = () => {
  const { colors } = useTheme();
  const { user, logout } = useAuth();
  const navigation = useNavigation<Nav>();

  const [profile, setProfile] = useState<UserProfile>({ name: user?.name || '' });
  const [refreshing, setRefreshing] = useState(false);
  const loadedOnceRef = useRef(false);

  const loadProfile = useCallback(async () => {
    try {
      const res = await apiClient.get<UserProfile>('/api/users/profile');
      if (res.data) {
        setProfile(res.data);
        loadedOnceRef.current = true;
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
    return subscribeDataSync(['profile', 'all'], () => {
      loadProfile();
    });
  }, [loadProfile]);

  useFocusEffect(
    useCallback(() => {
      if (loadedOnceRef.current) {
        loadProfile();
      }
    }, [loadProfile])
  );

  const completionPct = useMemo(
    () => calculateProfileCompletion(profile, user?.email).percentage,
    [profile, user?.email]
  );

  const avatarUri = resolveAssetUrl(profile.profilePicUrl);
  const resumeHref = resolveAssetUrl(profile.resumeUrl);
  const skills = profile.skills
    ? profile.skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader
        title="My Profile"
        onPressNotifications={() => navigation.navigate('Notifications')}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadProfile();
            }}
            tintColor={colors.primary}
          />
        }
      >
        {/* Completeness Bar */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.compHeader}>
            <Text style={[styles.compLabel, { color: colors.textMuted }]}>
              PROFILE COMPLETENESS
            </Text>
            <Text style={[styles.compVal, { color: colors.primaryText }]}>{completionPct}%</Text>
          </View>
          <View style={[styles.track, { backgroundColor: colors.surfaceAlt }]}>
            <View
              style={[
                styles.fill,
                {
                  backgroundColor: completionPct === 100 ? colors.success : colors.primary,
                  width: `${completionPct}%`,
                },
              ]}
            />
          </View>
        </View>

        {/* Main Profile View */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.profileTop}>
            <View style={[styles.avatar, { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }]}>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatarImg} />
              ) : (
                <Text style={[styles.avatarText, { color: colors.primary }]}>
                  {getInitials(profile.name || user?.email || 'U')}
                </Text>
              )}
            </View>
            <Text style={[styles.name, { color: colors.text }]}>
              {profile.name || user?.name || 'Your Name'}
            </Text>
            <Text style={[styles.role, { color: colors.textSecondary }]}>
              {profile.jobRole || 'Set your target job role'}
            </Text>

            <View style={styles.metaPills}>
              {profile.location ? (
                <View style={styles.metaRow}>
                  <MapPin size={14} color={colors.textMuted} />
                  <Text style={[styles.metaText, { color: colors.textMuted }]}>{profile.location}</Text>
                </View>
              ) : null}
              {profile.phoneNo ? (
                <View style={styles.metaRow}>
                  <Phone size={14} color={colors.textMuted} />
                  <Text style={[styles.metaText, { color: colors.textMuted }]}>{profile.phoneNo}</Text>
                </View>
              ) : null}
              <View style={styles.metaRow}>
                <Mail size={14} color={colors.textMuted} />
                <Text style={[styles.metaText, { color: colors.textMuted }]}>{user?.email}</Text>
              </View>
            </View>

            <View style={styles.editBtnWrap}>
              <PrimaryButton
                title="Edit Profile & Resume"
                onPress={() => navigation.navigate('EditSeekerProfile')}
                leftIcon={<Edit3 size={16} color="#ffffff" />}
                compact
              />
            </View>
          </View>

          <View style={[styles.sectionDivider, { borderTopColor: colors.borderSubtle }]}>
            <Text style={[styles.secHeading, { color: colors.text }]}>Top Skills</Text>
            {skills.length > 0 ? (
              <View style={styles.skillsWrap}>
                {skills.map((sk, idx) => (
                  <View key={`${sk}-${idx}`} style={[styles.skillPill, { backgroundColor: colors.surfaceAlt }]}>
                    <Text style={[styles.skillText, { color: colors.textSecondary }]}>{sk}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={[styles.emptyHint, { color: colors.textMuted }]}>No skills added yet.</Text>
            )}
          </View>

          <View style={[styles.sectionDivider, { borderTopColor: colors.borderSubtle }]}>
            <Text style={[styles.secHeading, { color: colors.text }]}>Education</Text>
            {profile.collegeName || profile.course ? (
              <View style={styles.eduList}>
                {profile.collegeName ? (
                  <Text style={[styles.eduLine, { color: colors.textSecondary }]}>
                    College: <Text style={{ fontWeight: '700', color: colors.text }}>{profile.collegeName}</Text>
                  </Text>
                ) : null}
                {profile.course ? (
                  <Text style={[styles.eduLine, { color: colors.textSecondary }]}>
                    Course: {profile.course} {profile.department ? `(${profile.department})` : ''}
                  </Text>
                ) : null}
                {profile.cgpa ? (
                  <Text style={[styles.eduLine, { color: colors.textSecondary }]}>CGPA: {profile.cgpa}</Text>
                ) : null}
              </View>
            ) : (
              <Text style={[styles.emptyHint, { color: colors.textMuted }]}>
                No education details added yet.
              </Text>
            )}
          </View>

          <View style={[styles.sectionDivider, { borderTopColor: colors.borderSubtle }]}>
            <Text style={[styles.secHeading, { color: colors.text }]}>About & Resume</Text>
            <Text style={[styles.aboutText, { color: colors.textSecondary }]}>
              {profile.aboutMe || 'Add a short summary in Edit Profile to introduce yourself to recruiters.'}
            </Text>
            {resumeHref ? (
              <TouchableOpacity
                onPress={() => Linking.openURL(resumeHref).catch(() => {})}
                style={[styles.resumeBtn, { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }]}
              >
                <FileText size={16} color={colors.primary} />
                <Text style={[styles.resumeBtnText, { color: colors.primaryText }]}>View my resume</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* Quick Preferences & Portal Shortcuts */}
        <View style={[styles.menuCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {[
            { label: 'Skill Assessments', Icon: Award, onPress: () => navigation.navigate('SkillTest') },
            { label: 'Notifications', Icon: Bell, onPress: () => navigation.navigate('Notifications') },
            { label: 'Hiring Companies', Icon: Building2, onPress: () => navigation.navigate('Companies') },
            { label: 'Career & IT Services', Icon: Wrench, onPress: () => navigation.navigate('Services') },
            { label: 'Contact Support', Icon: PhoneCall, onPress: () => navigation.navigate('Contact') },
          ].map(({ label, Icon, onPress }, idx, arr) => (
            <TouchableOpacity
              key={label}
              onPress={onPress}
              style={[
                styles.menuRow,
                idx < arr.length - 1 ? { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle } : null,
              ]}
            >
              <View style={[styles.menuIcon, { backgroundColor: colors.surfaceAlt }]}>
                <Icon size={18} color={colors.primary} />
              </View>
              <Text style={[styles.menuTitle, { color: colors.text }]}>{label}</Text>
              <ChevronRight size={17} color={colors.textMuted} />
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          onPress={() => logout('manual')}
          style={[styles.logoutBtn, { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder }]}
        >
          <LogOut size={18} color={colors.danger} />
          <Text style={[styles.logoutText, { color: colors.danger }]}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, marginBottom: 14 },
  compHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  compLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  compVal: { fontSize: 12.5, fontWeight: '800' },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  profileTop: { alignItems: 'center', marginBottom: 16 },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 12,
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarText: { fontSize: 28, fontWeight: '800' },
  name: { fontSize: 21, fontWeight: '800', textTransform: 'capitalize' },
  role: { fontSize: 14.5, fontWeight: '500', marginTop: 2 },
  metaPills: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 10 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontSize: 12.5 },
  editBtnWrap: { marginTop: 14, width: '100%' },
  sectionDivider: { borderTopWidth: 1, paddingTop: 14, marginTop: 14 },
  secHeading: { fontSize: 15, fontWeight: '700', marginBottom: 8 },
  skillsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  skillPill: { borderRadius: 9, paddingHorizontal: 11, paddingVertical: 5 },
  skillText: { fontSize: 12.5, fontWeight: '600' },
  emptyHint: { fontSize: 13, fontStyle: 'italic' },
  eduList: { gap: 4 },
  eduLine: { fontSize: 13.5 },
  aboutText: { fontSize: 13.5, lineHeight: 20 },
  resumeBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 7,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  resumeBtnText: { fontSize: 13, fontWeight: '700' },
  menuCard: { borderRadius: 18, borderWidth: 1, overflow: 'hidden', marginBottom: 16 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  menuIcon: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  menuTitle: { flex: 1, fontSize: 14.5, fontWeight: '600' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
  },
  logoutText: { fontSize: 15, fontWeight: '700' },
});
