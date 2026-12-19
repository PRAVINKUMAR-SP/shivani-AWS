import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Image,
} from 'react-native';
import { X, ArrowLeft, Eye, EyeOff, Mail, Lock } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { InputField, PrimaryButton } from './FormPrimitives';
import { EMAIL_REGEX } from './AuthFormShared';
import { extractErrorMessage } from '../utils/helpers';

type AuthStep = 'login' | 'forgot-password';

interface AuthModalProps {
  visible: boolean;
  onClose: () => void;
  onGoRegister?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  visible,
  onClose,
  onGoRegister,
}) => {
  const { colors } = useTheme();
  const { login, forgotPassword } = useAuth();
  const toast = useToast();

  const [step, setStep] = useState<AuthStep>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setShowPassword(false);
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(false);
  };

  useEffect(() => {
    if (visible) {
      resetForm();
      setStep('login');
    }
  }, [visible]);

  const changeStep = (next: AuthStep) => {
    resetForm();
    setStep(next);
  };

  const handleLogin = async () => {
    if (submitting) {
      return;
    }
    const cleanEmail = email.trim();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const data = await login(cleanEmail, password);
      if (data.portalBlocked) {
        const msg =
          'This mobile app is for Job Seekers only. Employer and Admin portals are web-only (shivanitech.in).';
        setErrorMsg(msg);
        toast.warning(msg);
        return;
      }
      toast.success(`Welcome back${data.name ? `, ${data.name}` : ''}!`);
      onClose();
    } catch (err) {
      const msg = extractErrorMessage(
        err,
        'Invalid email or password. Please check your credentials.'
      );
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    if (submitting) {
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setErrorMsg('Please enter a valid registered email address.');
      return;
    }
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const msg = await forgotPassword(email);
      setSuccessMsg(msg);
      toast.success('Reset instructions sent if account exists.');
    } catch (err) {
      const msg = extractErrorMessage(err, 'Could not send reset email.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.overlay, { backgroundColor: colors.overlay }]}
      >
        <View
          style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <View style={[styles.sheetHeader, { borderBottomColor: colors.borderSubtle }]}>
            {step === 'forgot-password' ? (
              <TouchableOpacity onPress={() => changeStep('login')} style={styles.backBtn}>
                <ArrowLeft size={18} color={colors.textSecondary} />
                <Text style={[styles.backText, { color: colors.textSecondary }]}>Back</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.brandChip}>
                <Image source={require('../assets/logo.png')} style={styles.smallLogo} />
                <Text style={[styles.brandChipText, { color: colors.primaryText }]}>
                  SHIVANI TECH
                </Text>
              </View>
            )}

            <View style={[styles.portalBadge, { backgroundColor: colors.primarySoft }]}>
              <Text style={[styles.portalBadgeText, { color: colors.primaryText }]}>
                Job Seeker Portal
              </Text>
            </View>

            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.sheetBody} keyboardShouldPersistTaps="handled">
            {errorMsg ? (
              <View
                style={[
                  styles.alertBox,
                  { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder },
                ]}
              >
                <Text style={[styles.alertText, { color: colors.danger }]}>{errorMsg}</Text>
              </View>
            ) : null}

            {successMsg ? (
              <View
                style={[
                  styles.alertBox,
                  { backgroundColor: colors.successSoft, borderColor: colors.successBorder },
                ]}
              >
                <Text style={[styles.alertText, { color: colors.success }]}>{successMsg}</Text>
              </View>
            ) : null}

            {step === 'login' ? (
              <View>
                <Text style={[styles.heading, { color: colors.text }]}>Sign in as Job Seeker</Text>
                <Text style={[styles.subheading, { color: colors.textMuted }]}>
                  Welcome back! Enter your credentials to explore and apply for verified jobs.
                </Text>

                <InputField
                  placeholder="Email Address"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                  leftIcon={<Mail size={17} color={colors.textMuted} />}
                />
                <InputField
                  placeholder="Password"
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                  leftIcon={<Lock size={17} color={colors.textMuted} />}
                  rightAction={
                    <TouchableOpacity onPress={() => setShowPassword((p) => !p)}>
                      {showPassword ? (
                        <EyeOff size={18} color={colors.textMuted} />
                      ) : (
                        <Eye size={18} color={colors.textMuted} />
                      )}
                    </TouchableOpacity>
                  }
                />

                <TouchableOpacity
                  onPress={() => changeStep('forgot-password')}
                  style={styles.forgotLink}
                >
                  <Text style={[styles.linkText, { color: colors.primaryText }]}>
                    Forgot password?
                  </Text>
                </TouchableOpacity>

                <PrimaryButton title="Sign In" onPress={handleLogin} loading={submitting} />

                {onGoRegister ? (
                  <View style={styles.switchRow}>
                    <Text style={[styles.switchLabel, { color: colors.textMuted }]}>
                      Don't have an account?{' '}
                    </Text>
                    <TouchableOpacity onPress={onGoRegister}>
                      <Text style={[styles.linkText, { color: colors.primaryText }]}>Sign up</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            ) : (
              <View>
                <Text style={[styles.heading, { color: colors.text }]}>Reset Password</Text>
                <Text style={[styles.subheading, { color: colors.textMuted }]}>
                  Enter your registered email and we will send a password reset link.
                </Text>
                <InputField
                  placeholder="Email Address"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                  leftIcon={<Mail size={17} color={colors.textMuted} />}
                />
                <PrimaryButton
                  title="Send Reset Link"
                  onPress={handleForgotPassword}
                  loading={submitting}
                />
              </View>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    maxHeight: '90%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  backText: {
    fontSize: 14,
    fontWeight: '600',
  },
  brandChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  smallLogo: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  brandChipText: {
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  portalBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  portalBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  closeBtn: {
    padding: 6,
  },
  sheetBody: {
    padding: 20,
    paddingBottom: 32,
  },
  alertBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  alertText: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  heading: {
    fontSize: 21,
    fontWeight: '800',
    marginBottom: 4,
  },
  subheading: {
    fontSize: 13.5,
    lineHeight: 19,
    marginBottom: 18,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginBottom: 14,
    marginTop: -4,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 18,
  },
  switchLabel: {
    fontSize: 13.5,
  },
  linkText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
});
