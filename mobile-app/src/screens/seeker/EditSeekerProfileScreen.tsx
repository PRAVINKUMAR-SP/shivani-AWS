import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  Linking,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Camera, Upload, FileText } from 'lucide-react-native';
import { apiClient } from '../../config/api';
import { UserProfile } from '../../types/models';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AppHeader } from '../../components/AppHeader';
import { InputField, PrimaryButton } from '../../components/FormPrimitives';
import { emitDataSync } from '../../utils/dataSync';
import { extractErrorMessage, getInitials, resolveAssetUrl } from '../../utils/helpers';
import { pickAndUploadProfilePhoto, pickAndUploadResume } from '../../utils/uploads';

export const EditSeekerProfileScreen: React.FC = () => {
  const { colors } = useTheme();
  const { updateLocalUser } = useAuth();
  const toast = useToast();
  const navigation = useNavigation();

  const [profile, setProfile] = useState<UserProfile>({
    name: '',
    phoneNo: '',
    resumeUrl: '',
    profilePicUrl: '',
    jobRole: '',
    location: '',
    skills: '',
    collegeName: '',
    course: '',
    department: '',
    cgpa: '',
    aboutMe: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);

  useEffect(() => {
    apiClient
      .get<UserProfile>('/api/users/profile')
      .then((res) => {
        if (res.data) {
          setProfile({
            name: res.data.name || '',
            phoneNo: res.data.phoneNo || '',
            resumeUrl: res.data.resumeUrl || '',
            profilePicUrl: res.data.profilePicUrl || '',
            jobRole: res.data.jobRole || '',
            location: res.data.location || '',
            skills: res.data.skills || '',
            collegeName: res.data.collegeName || '',
            course: res.data.course || '',
            department: res.data.department || '',
            cgpa: res.data.cgpa || '',
            aboutMe: res.data.aboutMe || '',
          });
        }
      })
      .catch(() => toast.error('Failed to load profile'))
      .finally(() => setLoading(false));
  }, [toast]);

  const handleUploadPhoto = async () => {
    try {
      setUploadingPhoto(true);
      const res = await pickAndUploadProfilePhoto();
      if (!res.cancelled && res.url) {
        const nextUrl = res.url;
        setProfile((p) => ({ ...p, profilePicUrl: nextUrl }));
        await apiClient.put('/api/users/profile', { profilePicUrl: nextUrl }).catch(() => {});
        emitDataSync('profile');
        toast.success('Profile picture uploaded and saved!');
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to upload profile photo'));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleUploadResume = async () => {
    try {
      setUploadingResume(true);
      const res = await pickAndUploadResume();
      if (!res.cancelled && res.url) {
        const nextUrl = res.url;
        setProfile((p) => ({ ...p, resumeUrl: nextUrl }));
        await apiClient.put('/api/users/profile', { resumeUrl: nextUrl }).catch(() => {});
        emitDataSync('profile');
        toast.success('Resume uploaded and saved!');
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to upload resume'));
    } finally {
      setUploadingResume(false);
    }
  };

  const handleSave = async () => {
    if (!profile.name.trim()) {
      toast.error('Full Name is required.');
      return;
    }
    setSaving(true);
    try {
      await apiClient.put('/api/users/profile', profile);
      updateLocalUser({ name: profile.name.trim() });
      emitDataSync('profile');
      toast.success('Profile updated successfully!');
      navigation.goBack();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  const avatarUri = resolveAssetUrl(profile.profilePicUrl);
  const resumeHref = resolveAssetUrl(profile.resumeUrl);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader title="Edit Profile" showBack onBack={() => navigation.goBack()} />

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {/* Avatar Card */}
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <TouchableOpacity onPress={handleUploadPhoto} style={styles.avatarWrap} disabled={uploadingPhoto}>
              <View style={[styles.avatar, { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }]}>
                {avatarUri ? (
                  <Image source={{ uri: avatarUri }} style={styles.avatarImg} />
                ) : (
                  <Text style={[styles.avatarText, { color: colors.primary }]}>
                    {getInitials(profile.name || 'User')}
                  </Text>
                )}
              </View>
              <View style={[styles.cameraPill, { backgroundColor: colors.primary }]}>
                <Camera size={14} color="#ffffff" />
                <Text style={styles.cameraText}>
                  {uploadingPhoto ? 'Uploading...' : 'Change Photo'}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Basic & Career Info */}
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.secTitle, { color: colors.text }]}>Basic Details</Text>
            <InputField
              label="Full Name *"
              value={profile.name}
              onChangeText={(val) => setProfile((p) => ({ ...p, name: val }))}
              placeholder="e.g. Pravin Kumar"
            />
            <InputField
              label="Phone Number *"
              value={profile.phoneNo}
              onChangeText={(val) => setProfile((p) => ({ ...p, phoneNo: val }))}
              placeholder="+91 9876543210"
              keyboardType="phone-pad"
            />
            <InputField
              label="Desired Job Role"
              value={profile.jobRole}
              onChangeText={(val) => setProfile((p) => ({ ...p, jobRole: val }))}
              placeholder="e.g. Java Developer"
            />
            <InputField
              label="Preferred Location"
              value={profile.location}
              onChangeText={(val) => setProfile((p) => ({ ...p, location: val }))}
              placeholder="e.g. Chennai"
            />
            <InputField
              label="Skills (Comma separated)"
              value={profile.skills}
              onChangeText={(val) => setProfile((p) => ({ ...p, skills: val }))}
              placeholder="e.g. React, Java, MongoDB"
            />
          </View>

          {/* Resume Upload */}
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.secTitle, { color: colors.text }]}>Resume / CV *</Text>
            <View style={styles.resumeRow}>
              <PrimaryButton
                title={uploadingResume ? 'Uploading...' : 'Upload PDF / DOC'}
                variant="secondary"
                compact
                loading={uploadingResume}
                onPress={handleUploadResume}
                leftIcon={<Upload size={15} color={colors.primary} />}
              />
              {resumeHref ? (
                <TouchableOpacity
                  onPress={() =>
                    Linking.openURL(resumeHref).catch(() =>
                      toast.error('Could not open resume file link.')
                    )
                  }
                  style={styles.viewResumeLink}
                >
                  <FileText size={15} color={colors.primary} />
                  <Text style={[styles.viewResumeText, { color: colors.primaryText }]}>View File</Text>
                </TouchableOpacity>
              ) : null}
            </View>
            <InputField
              label="Or Resume Link"
              value={profile.resumeUrl}
              onChangeText={(val) => setProfile((p) => ({ ...p, resumeUrl: val }))}
              placeholder="https://... or uploaded file path"
              autoCapitalize="none"
            />
          </View>

          {/* Education & Summary */}
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.secTitle, { color: colors.text }]}>Education & Summary</Text>
            <InputField
              label="College / University Name"
              value={profile.collegeName}
              onChangeText={(val) => setProfile((p) => ({ ...p, collegeName: val }))}
              placeholder="e.g. Anna University"
            />
            <InputField
              label="Course / Degree"
              value={profile.course}
              onChangeText={(val) => setProfile((p) => ({ ...p, course: val }))}
              placeholder="e.g. B.E. / B.Tech"
            />
            <InputField
              label="Department / Specialization"
              value={profile.department}
              onChangeText={(val) => setProfile((p) => ({ ...p, department: val }))}
              placeholder="e.g. Computer Science"
            />
            <InputField
              label="CGPA / Percentage"
              value={profile.cgpa}
              onChangeText={(val) => setProfile((p) => ({ ...p, cgpa: val }))}
              placeholder="e.g. 8.5"
            />
            <InputField
              label="About Me"
              value={profile.aboutMe}
              onChangeText={(val) => setProfile((p) => ({ ...p, aboutMe: val }))}
              placeholder="Write a brief summary about your goals and experience..."
              multiline
            />
          </View>

          <PrimaryButton
            title={saving ? 'Saving...' : 'Save Changes'}
            onPress={handleSave}
            loading={saving}
          />
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { padding: 16, paddingBottom: 32 },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, marginBottom: 14 },
  avatarWrap: { alignItems: 'center', gap: 10 },
  avatar: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarText: { fontSize: 30, fontWeight: '800' },
  cameraPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  cameraText: { color: '#ffffff', fontSize: 12.5, fontWeight: '700' },
  secTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  resumeRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  viewResumeLink: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  viewResumeText: { fontSize: 13.5, fontWeight: '700' },
});
