import React, { useRef, useState } from 'react';
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Eye, EyeOff, Lock, Mail } from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { InputField, PrimaryButton } from '../../components/FormPrimitives';
import { EMAIL_REGEX } from '../../components/AuthFormShared';
import { StyledAlertConfig, StyledAlertModal } from '../../components/StyledAlertModal';
import { extractErrorMessage } from '../../utils/helpers';
import { checkHardwarePermissions, PermissionKey } from '../../utils/permissions';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Login'>;

export const LoginScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { login, forgotPassword } = useAuth();
  const toast = useToast();

  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [alertState, setAlertState] = useState<StyledAlertConfig>({
    visible: false,
    title: '',
    message: '',
  });

  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const dismissAlert = () => setAlertState((prev) => ({ ...prev, visible: false }));

  const showStyledAlert = (
    title: string,
    message: string,
    variant: StyledAlertConfig['variant'] = 'danger'
  ) => {
    setAlertState({
      visible: true,
      title,
      message,
      variant,
      actions: [{ label: 'OK', variant: 'primary' }],
    });
  };

  const handleLogin = async () => {
    if (submitting) {
      return;
    }
    Keyboard.dismiss();

    const cleanEmail = email.trim();
    let hasError = false;
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setEmailError('Please enter a valid email address.');
      hasError = true;
    }
    if (!password) {
      setPasswordError('Please enter your password.');
      hasError = true;
    }
    if (hasError) {
      return;
    }

    setEmailError('');
    setPasswordError('');
    setSubmitting(true);

    try {
      const data = await login(cleanEmail, password);
      if (data.portalBlocked) {
        showStyledAlert(
          'Job Seeker App Only',
          'Employer accounts are managed on shivanitech.in. Please sign in with a Job Seeker or Admin account.',
          'warning'
        );
        return;
      }

      toast.success(`Welcome back${data.name ? `, ${data.name}` : ''}!`);

      const perms = await checkHardwarePermissions().catch(() => ({
        notifications: false,
        location: false,
        files: false,
      }));
      const needed: PermissionKey[] = [];
      if (!perms.notifications) {
        needed.push('notifications');
      }
      if (!perms.files) {
        needed.push('files');
      }

      if (needed.length > 0) {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Permissions', params: { steps: needed } }],
        });
      } else {
        navigation.reset({
          index: 0,
          routes: [{ name: 'MainTabs' }],
        });
      }
    } catch (err) {
      const msg = extractErrorMessage(
        err,
        'Invalid email or password. Please check your credentials.'
      );
      toast.error(msg);
      showStyledAlert('Sign In Failed', msg, 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    if (submitting) {
      return;
    }
    Keyboard.dismiss();
    const cleanEmail = email.trim();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setEmailError('Please enter a valid registered email address.');
      return;
    }

    setEmailError('');
    setSubmitting(true);
    try {
      const msg = await forgotPassword(cleanEmail);
      toast.success('Reset instructions sent if account exists.');
      setAlertState({
        visible: true,
        title: 'Reset Link Sent',
        message: msg,
        variant: 'success',
        actions: [
          {
            label: 'Back to Sign In',
            variant: 'primary',
            onPress: () => setMode('login'),
          },
        ],
      });
    } catch (err) {
      const msg = extractErrorMessage(err, 'Could not send reset email.');
      toast.error(msg);
      showStyledAlert('Reset Failed', msg, 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const screenBg = isDark ? colors.background : '#ffffff';
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0
  );
  const topSpacerStyle = { height: topInset, backgroundColor: screenBg };
  const bottomPadStyle = { paddingBottom: Math.max(insets.bottom, 24) + 16 };

  return (
    <View style={[styles.screen, { backgroundColor: screenBg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <View style={topSpacerStyle} />

      {navigation.canGoBack() || mode === 'forgot' ? (
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={() => {
              if (mode === 'forgot') {
                setMode('login');
                setEmailError('');
              } else {
                navigation.goBack();
              }
            }}
            accessibilityLabel="Go back"
            style={styles.backBtn}
          >
            <ArrowLeft size={22} color={colors.text} />
          </TouchableOpacity>
        </View>
      ) : null}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flexOne}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, bottomPadStyle]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.centerBlock}>
            <View style={styles.logoWrap}>
              <Image
                source={require('../../assets/logo.png')}
                style={styles.logo}
                resizeMode="contain"
                accessibilityLabel="Shivani Technologies logo"
              />
            </View>

            <Text style={[styles.title, { color: colors.text }]}>
              {mode === 'forgot' ? 'Reset password' : 'Welcome back'}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {mode === 'forgot'
                ? 'Enter your registered email and we will send you a password reset link.'
                : 'Sign in with your Job Seeker email and password to continue.'}
            </Text>

            <View style={styles.formArea}>
              <InputField
                label="Email Address"
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType={mode === 'login' ? 'next' : 'done'}
                submitBehavior={mode === 'login' ? 'submit' : 'blurAndSubmit'}
                value={email}
                error={emailError}
                leftIcon={<Mail size={17} color={colors.textMuted} />}
                onSubmitEditing={() => {
                  if (mode === 'login') {
                    passwordRef.current?.focus();
                  } else {
                    handleForgotPassword();
                  }
                }}
                onChangeText={(val) => {
                  setEmail(val);
                  if (emailError) {
                    setEmailError('');
                  }
                }}
              />

              {mode === 'login' ? (
                <>
                  <InputField
                    ref={passwordRef}
                    label="Password"
                    placeholder="Enter your password"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    textContentType="password"
                    returnKeyType="done"
                    value={password}
                    error={passwordError}
                    leftIcon={<Lock size={17} color={colors.textMuted} />}
                    onSubmitEditing={handleLogin}
                    onChangeText={(val) => {
                      setPassword(val);
                      if (passwordError) {
                        setPasswordError('');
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

                  <TouchableOpacity
                    onPress={() => {
                      setEmailError('');
                      setPasswordError('');
                      setMode('forgot');
                    }}
                    style={styles.forgotLink}
                  >
                    <Text style={[styles.linkText, { color: colors.primaryText }]}>
                      Forgot password?
                    </Text>
                  </TouchableOpacity>

                  <PrimaryButton
                    title="Sign In"
                    size="lg"
                    onPress={handleLogin}
                    loading={submitting}
                  />
                </>
              ) : (
                <View style={styles.resetBtnWrap}>
                  <PrimaryButton
                    title="Send Reset Link"
                    size="lg"
                    onPress={handleForgotPassword}
                    loading={submitting}
                  />
                </View>
              )}
            </View>
          </View>

          <View style={styles.footerRow}>
            <Text style={[styles.footerLabel, { color: colors.textMuted }]}>
              Don't have an account?{' '}
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Register')}>
              <Text style={[styles.linkText, { color: colors.primaryText }]}>Register</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <StyledAlertModal {...alertState} onDismiss={dismissAlert} />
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 6,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  centerBlock: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  logo: {
    width: 100,
    height: 100,
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: -0.4,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 26,
    paddingHorizontal: 8,
  },
  formArea: {
    width: '100%',
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginTop: -2,
    marginBottom: 20,
    paddingVertical: 4,
  },
  resetBtnWrap: {
    marginTop: 8,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 22,
  },
  footerLabel: {
    fontSize: 14,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
