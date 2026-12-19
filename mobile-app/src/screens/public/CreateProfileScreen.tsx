import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  LayoutChangeEvent,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Mail,
  MapPin,
  Upload,
  User,
  X,
} from 'lucide-react-native';
import { apiClient } from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { InputField, PrimaryButton } from '../../components/FormPrimitives';
import { StyledAlertConfig, StyledAlertModal } from '../../components/StyledAlertModal';
import {
  EMAIL_REGEX,
  NAME_INPUT_REGEX,
  PasswordChecklist,
  validateRegisterFields,
} from '../../components/AuthFormShared';
import { extractErrorMessage } from '../../utils/helpers';
import { armPendingWelcomeNotification } from '../../utils/notifications';
import {
  PickedDocumentFile,
  PickedImageAsset,
  pickProfilePhotoAsset,
  pickResumeFile,
  uploadProfilePhotoAsset,
  uploadResumeFile,
  uploadSignupProfilePhoto,
  uploadSignupResume,
} from '../../utils/uploads';
import { RootStackParamList } from '../../navigation/types';

type RouteType = RouteProp<RootStackParamList, 'CreateProfile'>;
type Nav = NativeStackNavigationProp<RootStackParamList, 'CreateProfile'>;

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  location?: string;
  resume?: string;
}

type FieldKey = 'name' | 'email' | 'password' | 'confirmPassword' | 'location';

export const CreateProfileScreen: React.FC = () => {
  const route = useRoute<RouteType>();
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { register, login, updateLocalUser } = useAuth();
  const toast = useToast();

  const { phoneNo } = route.params;
  const fullPhone = `+91 ${phoneNo}`;

  const [photoAsset, setPhotoAsset] = useState<PickedImageAsset | null>(null);
  const [resumeFile, setResumeFile] = useState<PickedDocumentFile | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [location, setLocation] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [emailTaken, setEmailTaken] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [alertState, setAlertState] = useState<StyledAlertConfig>({
    visible: false,
    title: '',
    message: '',
  });

  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const fieldYRef = useRef<Partial<Record<FieldKey, number>>>({});
  const emailRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const confirmPasswordRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const locationRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates?.height || 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const recordFieldPosition = (key: FieldKey) => (e: LayoutChangeEvent) => {
    fieldYRef.current[key] = e.nativeEvent.layout.y;
  };

  const scrollToField = (key: FieldKey) => {
    const y = fieldYRef.current[key];
    if (y === undefined) {
      return;
    }
    setTimeout(() => {
      scrollViewRef.current?.scrollTo({
        y: Math.max(0, y - 90),
        animated: true,
      });
    }, 120);
  };

  const handlePickPhoto = async () => {
    try {
      const res = await pickProfilePhotoAsset();
      if (!res.cancelled && res.asset) {
        setPhotoAsset(res.asset);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not pick profile photo.'));
    }
  };

  const handlePickResume = async () => {
    Keyboard.dismiss();
    try {
      const res = await pickResumeFile();
      if (!res.cancelled && res.file) {
        setResumeFile(res.file);
        setFieldErrors((prev) => ({ ...prev, resume: undefined }));
        toast.success(`Selected: ${res.file.name}`);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not select resume file.'));
    }
  };

  const goToSignIn = () => {
    navigation.navigate('Login');
  };

  const alertDuplicateUser = (message: string) => {
    setEmailTaken(true);
    setFieldErrors((prev) => ({ ...prev, email: message }));
    toast.error(message);
    setAlertState({
      visible: true,
      title: 'Account Already Exists',
      message,
      variant: 'warning',
      actions: [
        { label: 'Change Email', variant: 'secondary' },
        { label: 'Sign In', variant: 'primary', onPress: goToSignIn },
      ],
    });
  };

  const verifyEmailUnique = async (rawEmail: string): Promise<boolean> => {
    const clean = rawEmail.trim().toLowerCase();
    if (!EMAIL_REGEX.test(clean)) {
      return true;
    }
    setCheckingEmail(true);
    try {
      const res = await apiClient.get<{ available?: boolean; exists?: boolean; message?: string }>(
        '/api/auth/check-email',
        { params: { email: clean } }
      );
      if (res.data?.exists || res.data?.available === false) {
        const msg =
          res.data.message ||
          'This email is already registered! Please sign in or use a different email.';
        setEmailTaken(true);
        setFieldErrors((prev) => ({ ...prev, email: msg }));
        return false;
      }
      setEmailTaken(false);
      return true;
    } catch {
      return true;
    } finally {
      setCheckingEmail(false);
    }
  };

  const validateAllFields = (): string | null => {
    const nextErrors: FieldErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedLocation = location.trim();

    if (trimmedName.length < 2 || !NAME_INPUT_REGEX.test(trimmedName)) {
      nextErrors.name = 'Please enter your full name (at least 2 letters).';
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address (e.g. name@example.com).';
    } else if (emailTaken) {
      nextErrors.email =
        'This email is already registered! Please sign in or use a different email.';
    }

    const baseErr = validateRegisterFields({
      name: trimmedName,
      phoneNo,
      email: trimmedEmail,
      password,
      confirmPassword,
      location: trimmedLocation,
      requireConfirmPassword: true,
      requireLocation: true,
    });

    if (
      !nextErrors.name &&
      !nextErrors.email &&
      baseErr &&
      baseErr.toLowerCase().includes('6+ characters')
    ) {
      nextErrors.password = baseErr;
    }
    if (confirmPassword !== password || !confirmPassword) {
      nextErrors.confirmPassword = 'Confirm password must match your password.';
    }
    if (trimmedLocation.length < 2) {
      nextErrors.location = 'Please enter your city or location.';
    }
    if (!resumeFile) {
      nextErrors.resume = 'Please upload your resume (PDF, DOC, or DOCX).';
    }

    setFieldErrors(nextErrors);
    const firstError =
      nextErrors.name ||
      nextErrors.email ||
      nextErrors.password ||
      nextErrors.confirmPassword ||
      nextErrors.location ||
      nextErrors.resume ||
      baseErr;
    return firstError || null;
  };

  const handleCreateProfile = async () => {
    if (submitting) {
      return;
    }
    Keyboard.dismiss();

    const validationError = validateAllFields();
    if (validationError) {
      setAlertState({
        visible: true,
        title: 'Check Your Details',
        message: validationError,
        variant: 'warning',
        actions: [{ label: 'Got It', variant: 'primary' }],
      });
      return;
    }

    const isUnique = await verifyEmailUnique(email);
    if (!isUnique) {
      alertDuplicateUser(
        'This email is already registered! Please sign in or use a different email.'
      );
      return;
    }

    setSubmitting(true);
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedLocation = location.trim();

    try {
      let uploadedPhotoUrl: string | undefined;
      let uploadedResumeUrl: string | undefined;

      if (photoAsset) {
        try {
          uploadedPhotoUrl = (await uploadSignupProfilePhoto(photoAsset)) ?? undefined;
        } catch (uploadErr) {
          toast.warning(extractErrorMessage(uploadErr, 'Profile photo could not be uploaded yet.'));
        }
      }

      if (resumeFile) {
        try {
          uploadedResumeUrl = (await uploadSignupResume(resumeFile)) ?? undefined;
        } catch (uploadErr) {
          toast.warning(extractErrorMessage(uploadErr, 'Resume could not be uploaded yet.'));
        }
      }

      await register({
        name: trimmedName,
        email: trimmedEmail,
        password,
        phoneNo: fullPhone,
        location: trimmedLocation,
        profilePicUrl: uploadedPhotoUrl,
        resumeUrl: uploadedResumeUrl,
      });

      try {
        const loginRes = await login(trimmedEmail, password);
        const sessionToken = loginRes?.token;

        let needsProfileSync = false;
        if (photoAsset && !uploadedPhotoUrl) {
          try {
            uploadedPhotoUrl = await uploadProfilePhotoAsset(photoAsset, sessionToken);
            needsProfileSync = true;
          } catch (uploadErr) {
            toast.warning(
              extractErrorMessage(
                uploadErr,
                'Profile saved, but photo upload failed. You can retry in Profile.'
              )
            );
          }
        }

        if (resumeFile && !uploadedResumeUrl) {
          try {
            uploadedResumeUrl = await uploadResumeFile(resumeFile, sessionToken);
            needsProfileSync = true;
          } catch (uploadErr) {
            toast.warning(
              extractErrorMessage(
                uploadErr,
                'Profile saved, but resume upload failed. You can retry in Profile.'
              )
            );
          }
        }

        if (needsProfileSync || uploadedPhotoUrl || uploadedResumeUrl) {
          await apiClient
            .put('/api/users/profile', {
              name: trimmedName,
              phoneNo: fullPhone,
              location: trimmedLocation,
              ...(uploadedPhotoUrl ? { profilePicUrl: uploadedPhotoUrl } : {}),
              ...(uploadedResumeUrl ? { resumeUrl: uploadedResumeUrl } : {}),
            })
            .catch(() => {});
        }

        updateLocalUser({ name: trimmedName });
        armPendingWelcomeNotification(trimmedName, trimmedLocation);
        toast.success('Profile created successfully!');
        navigation.replace('Permissions');
      } catch {
        toast.success('Account created! Please sign in with your email and password.');
        goToSignIn();
      }
    } catch (err) {
      const msg = extractErrorMessage(err, 'Could not create profile. Please try again.');
      const normalized = msg.toLowerCase();
      if (normalized.includes('already') || normalized.includes('in use')) {
        alertDuplicateUser(
          'This email is already registered! Please sign in or use a different email.'
        );
      } else {
        toast.error(msg);
        setAlertState({
          visible: true,
          title: 'Registration Error',
          message: msg,
          variant: 'danger',
          actions: [{ label: 'Try Again', variant: 'primary' }],
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const screenBg = isDark ? colors.background : '#ffffff';
  const avatarBg = isDark ? colors.surface : '#f1f5f9';
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0
  );
  const topSpacerStyle = { height: topInset, backgroundColor: screenBg };
  const bodyPadStyle = {
    paddingTop: 14,
    paddingBottom: Math.max(insets.bottom, 24) + 24 + (Platform.OS === 'android' ? keyboardHeight : 0),
  };

  return (
    <View style={[styles.screen, { backgroundColor: screenBg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <View style={topSpacerStyle} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flexOne}
      >
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={[styles.scrollContent, bodyPadStyle]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          scrollEnabled
          overScrollMode="never"
        >
          {/* Top Heading & Paragraph */}
          <View style={styles.headerBlock}>
            <Text style={[styles.title, { color: colors.text }]}>Create your profile</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              Complete your Job Seeker details for verified number{' '}
              <Text style={[styles.phoneInline, { color: colors.text }]}>{fullPhone}</Text>
            </Text>
          </View>

          {/* Rounded Profile Photo Upload Below Title & Paragraph */}
          <View style={styles.avatarSection}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handlePickPhoto}
              accessibilityLabel="Upload profile photo"
              style={[
                styles.avatarCircle,
                {
                  backgroundColor: avatarBg,
                  borderColor: photoAsset ? colors.primary : colors.border,
                },
              ]}
            >
              {photoAsset ? (
                <Image source={{ uri: photoAsset.uri }} style={styles.avatarImg} />
              ) : (
                <User size={38} color={colors.textMuted} />
              )}
              <View style={[styles.cameraBadge, { backgroundColor: colors.primary }]}>
                <Camera size={14} color="#ffffff" />
              </View>
            </TouchableOpacity>
            <Text style={[styles.avatarHint, { color: colors.textMuted }]}>
              {photoAsset ? 'Tap to change photo' : 'Upload profile photo'}
            </Text>
          </View>

          {/* Form Inputs */}
          <View style={styles.formArea}>
            <View onLayout={recordFieldPosition('name')}>
              <InputField
                label="Full Name *"
                placeholder="Enter your full name"
                value={name}
                error={fieldErrors.name}
                leftIcon={<User size={17} color={colors.textMuted} />}
                autoCapitalize="words"
                autoComplete="name"
                textContentType="name"
                returnKeyType="next"
                submitBehavior="submit"
                onFocus={() => scrollToField('name')}
                onSubmitEditing={() => emailRef.current?.focus()}
                onChangeText={(val) => {
                  setName(val);
                  if (fieldErrors.name) {
                    setFieldErrors((p) => ({ ...p, name: undefined }));
                  }
                }}
                onBlur={() => {
                  const trimmed = name.trim();
                  if (trimmed && (trimmed.length < 2 || !NAME_INPUT_REGEX.test(trimmed))) {
                    setFieldErrors((p) => ({
                      ...p,
                      name: 'Please enter a valid full name (letters only).',
                    }));
                  }
                }}
              />
            </View>

            <View onLayout={recordFieldPosition('email')}>
              <InputField
                ref={emailRef}
                label="Email Address *"
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="next"
                submitBehavior="submit"
                value={email}
                error={fieldErrors.email}
                leftIcon={<Mail size={17} color={colors.textMuted} />}
                rightAction={
                  checkingEmail ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : EMAIL_REGEX.test(email.trim()) && !emailTaken ? (
                    <CheckCircle2 size={17} color={colors.success} />
                  ) : null
                }
                onFocus={() => scrollToField('email')}
                onSubmitEditing={() => passwordRef.current?.focus()}
                onChangeText={(val) => {
                  setEmail(val);
                  setEmailTaken(false);
                  if (fieldErrors.email) {
                    setFieldErrors((p) => ({ ...p, email: undefined }));
                  }
                }}
                onBlur={() => {
                  if (EMAIL_REGEX.test(email.trim())) {
                    verifyEmailUnique(email);
                  }
                }}
              />
            </View>

            <View onLayout={recordFieldPosition('password')}>
              <InputField
                ref={passwordRef}
                label="Password *"
                placeholder="Create a strong password"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="password-new"
                textContentType="newPassword"
                returnKeyType="next"
                submitBehavior="submit"
                value={password}
                error={fieldErrors.password}
                leftIcon={<Lock size={17} color={colors.textMuted} />}
                onFocus={() => scrollToField('password')}
                onSubmitEditing={() => confirmPasswordRef.current?.focus()}
                onChangeText={(val) => {
                  setPassword(val);
                  if (fieldErrors.password) {
                    setFieldErrors((p) => ({ ...p, password: undefined }));
                  }
                }}
                rightAction={
                  <TouchableOpacity
                    onPress={() => setShowPassword((prev) => !prev)}
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff size={18} color={colors.textMuted} />
                    ) : (
                      <Eye size={18} color={colors.textMuted} />
                    )}
                  </TouchableOpacity>
                }
              />
              <PasswordChecklist password={password} />
            </View>

            <View onLayout={recordFieldPosition('confirmPassword')}>
              <InputField
                ref={confirmPasswordRef}
                label="Confirm Password *"
                placeholder="Re-enter your password"
                secureTextEntry={!showConfirmPassword}
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="newPassword"
                returnKeyType="next"
                submitBehavior="submit"
                value={confirmPassword}
                error={fieldErrors.confirmPassword}
                leftIcon={<Lock size={17} color={colors.textMuted} />}
                onFocus={() => scrollToField('confirmPassword')}
                onSubmitEditing={() => locationRef.current?.focus()}
                onChangeText={(val) => {
                  setConfirmPassword(val);
                  if (fieldErrors.confirmPassword) {
                    setFieldErrors((p) => ({ ...p, confirmPassword: undefined }));
                  }
                }}
                rightAction={
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword((prev) => !prev)}
                    accessibilityLabel={
                      showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={18} color={colors.textMuted} />
                    ) : (
                      <Eye size={18} color={colors.textMuted} />
                    )}
                  </TouchableOpacity>
                }
              />
            </View>

            <View onLayout={recordFieldPosition('location')}>
              <InputField
                ref={locationRef}
                label="Location *"
                placeholder="Enter city or state (e.g. Chennai)"
                value={location}
                error={fieldErrors.location}
                leftIcon={<MapPin size={17} color={colors.textMuted} />}
                autoCapitalize="words"
                returnKeyType="done"
                onFocus={() => scrollToField('location')}
                onSubmitEditing={() => Keyboard.dismiss()}
                onChangeText={(val) => {
                  setLocation(val);
                  if (fieldErrors.location) {
                    setFieldErrors((p) => ({ ...p, location: undefined }));
                  }
                }}
              />
            </View>

            {/* Upload Resume */}
            <Text style={[styles.resumeLabel, { color: colors.textSecondary }]}>
              Upload Resume *
            </Text>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handlePickResume}
              accessibilityLabel="Upload resume file"
              style={[
                styles.resumeBox,
                {
                  backgroundColor: resumeFile
                    ? colors.primarySoft
                    : fieldErrors.resume
                      ? colors.dangerSoft
                      : isDark
                        ? colors.surface
                        : '#f1f5f9',
                  borderColor: resumeFile
                    ? colors.primaryBorder
                    : fieldErrors.resume
                      ? colors.danger
                      : colors.border,
                },
              ]}
            >
              <View style={[styles.resumeIconBox, { backgroundColor: colors.surface }]}>
                {resumeFile ? (
                  <FileText size={20} color={colors.primary} />
                ) : (
                  <Upload size={20} color={colors.primary} />
                )}
              </View>
              <View style={styles.resumeTextWrap}>
                <Text style={[styles.resumeTitle, { color: colors.text }]} numberOfLines={1}>
                  {resumeFile ? resumeFile.name : 'Upload a resume'}
                </Text>
                <Text style={[styles.resumeSub, { color: colors.textMuted }]}>
                  {resumeFile ? 'Tap to replace file' : 'PDF, DOC, or DOCX supported'}
                </Text>
              </View>
              {resumeFile ? (
                <TouchableOpacity
                  onPress={() => setResumeFile(null)}
                  accessibilityLabel="Remove resume"
                  style={styles.removeResumeBtn}
                >
                  <X size={17} color={colors.textMuted} />
                </TouchableOpacity>
              ) : null}
            </TouchableOpacity>
            {fieldErrors.resume ? (
              <Text style={[styles.resumeError, { color: colors.danger }]}>
                {fieldErrors.resume}
              </Text>
            ) : null}

            <View style={styles.submitWrap}>
              <PrimaryButton
                title="Create Profile"
                size="lg"
                onPress={handleCreateProfile}
                loading={submitting}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <StyledAlertModal
        {...alertState}
        onDismiss={() => setAlertState((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  flexOne: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  headerBlock: {
    alignItems: 'center',
    marginBottom: 18,
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: -0.4,
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  phoneInline: {
    fontWeight: '700',
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 22,
  },
  avatarCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarImg: {
    width: 92,
    height: 92,
    borderRadius: 46,
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarHint: {
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 8,
  },
  formArea: {
    width: '100%',
  },
  resumeLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  resumeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  resumeIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumeTextWrap: {
    flex: 1,
  },
  resumeTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  resumeSub: {
    fontSize: 12,
    marginTop: 2,
  },
  removeResumeBtn: {
    padding: 6,
  },
  resumeError: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: -6,
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  submitWrap: {
    marginTop: 8,
  },
});
