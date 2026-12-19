import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { Camera, Moon, Sun, LogOut } from 'lucide-react-native';
import { apiClient } from '../../config/api';
import { UserProfile } from '../../types/models';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AppHeader } from '../../components/AppHeader';
import { InputField, PrimaryButton } from '../../components/FormPrimitives';
import { extractErrorMessage, getInitials, resolveAssetUrl } from '../../utils/helpers';
import { pickAndUploadProfilePhoto } from '../../utils/uploads';

export const EmployerProfileScreen: React.FC = () => {
  const { isDark, colors, toggleTheme } = useTheme();
  const { user, updateLocalUser, logout } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState<UserProfile>({
    name: user?.name || '',
    companyName: user?.companyName || '',
    email: user?.email || '',
    phoneNo: '',
    location: '',
    companyDescription: '',
    profilePicUrl: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  useEffect(() => {
    apiClient
      .get<UserProfile>('/api/users/profile')
      .then((res) => {
        if (res.data) {
          setProfile({
            name: res.data.name || '',
            companyName: res.data.companyName || '',
            email: res.data.email || user?.email || '',
            phoneNo: res.data.phoneNo || '',
            location: res.data.location || '',
            companyDescription: res.data.companyDescription || '',
            profilePicUrl: res.data.profilePicUrl || '',
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.email]);

  const handleUploadLogo = async () => {
    try {
      setUploadingLogo(true);
      const res = await pickAndUploadProfilePhoto();
      if (!res.cancelled && res.url) {
        setProfile((p) => ({ ...p, profilePicUrl: res.url }));
        toast.success('Company logo uploaded!');
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to upload company logo'));
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSave = async () => {
    if (!profile.companyName?.trim() || !profile.name.trim()) {
      toast.error('Company name and employer name are required.');
      return;
    }
    setSaving(true);
    try {
      await apiClient.put('/api/users/profile', profile);
      updateLocalUser({ name: profile.name.trim(), companyName: profile.companyName?.trim() });
      toast.success('Company profile updated successfully!');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update profile'));
    } finally {
      setSaving(false);
    }
  };

  const logoUri = resolveAssetUrl(profile.profilePicUrl);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader title="Company Profile" />

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <TouchableOpacity onPress={handleUploadLogo} style={styles.logoWrap} disabled={uploadingLogo}>
              <View style={[styles.logoCircle, { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }]}>
                {logoUri ? (
                  <Image source={{ uri: logoUri }} style={styles.logoImg} />
                ) : (
                  <Text style={[styles.logoText, { color: colors.primary }]}>
                    {getInitials(profile.companyName || profile.name || 'Employer')}
                  </Text>
                )}
              </View>
              <View style={[styles.cameraPill, { backgroundColor: colors.primary }]}>
                <Camera size={14} color="#ffffff" />
                <Text style={styles.cameraText}>
                  {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <InputField
              label="Company Name *"
              value={profile.companyName}
              onChangeText={(val) => setProfile((p) => ({ ...p, companyName: val }))}
            />
            <InputField
              label="Employer Name *"
              value={profile.name}
              onChangeText={(val) => setProfile((p) => ({ ...p, name: val }))}
            />
            <InputField label="Email" value={profile.email} editable={false} />
            <InputField
              label="Phone Number"
              value={profile.phoneNo}
              onChangeText={(val) => setProfile((p) => ({ ...p, phoneNo: val }))}
              keyboardType="phone-pad"
            />
            <InputField
              label="Location"
              value={profile.location}
              onChangeText={(val) => setProfile((p) => ({ ...p, location: val }))}
              placeholder="e.g. Chennai, India"
            />
            <InputField
              label="Company Description"
              value={profile.companyDescription}
              onChangeText={(val) => setProfile((p) => ({ ...p, companyDescription: val }))}
              multiline
              placeholder="Tell job seekers about your company..."
            />
            <PrimaryButton
              title={saving ? 'Saving...' : 'Save Changes'}
              onPress={handleSave}
              loading={saving}
            />
          </View>

          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.themeRow}>
              <View style={[styles.themeIcon, { backgroundColor: colors.primarySoft }]}>
                {isDark ? <Moon size={18} color="#fbbf24" /> : <Sun size={18} color={colors.primary} />}
              </View>
              <Text style={[styles.themeLabel, { color: colors.text }]}>Dark Mode</Text>
              <Switch
                value={isDark}
                onValueChange={toggleTheme}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#ffffff"
              />
            </View>
          </View>

          <TouchableOpacity
            onPress={() => logout('manual')}
            style={[styles.logoutBtn, { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder }]}
          >
            <LogOut size={18} color={colors.danger} />
            <Text style={[styles.logoutText, { color: colors.danger }]}>Sign Out</Text>
          </TouchableOpacity>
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
  logoWrap: { alignItems: 'center', gap: 10 },
  logoCircle: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImg: { width: '100%', height: '100%' },
  logoText: { fontSize: 30, fontWeight: '800' },
  cameraPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  cameraText: { color: '#ffffff', fontSize: 12.5, fontWeight: '700' },
  themeRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  themeIcon: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  themeLabel: { flex: 1, fontSize: 14.5, fontWeight: '700' },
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
