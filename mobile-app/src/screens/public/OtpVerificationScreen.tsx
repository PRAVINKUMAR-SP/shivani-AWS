import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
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
import { ArrowRight, RotateCcw } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { PrimaryButton } from '../../components/FormPrimitives';
import { generateOtp, OTP_LENGTH } from '../../components/AuthFormShared';
import { RootStackParamList } from '../../navigation/types';

type RouteType = RouteProp<RootStackParamList, 'OtpVerification'>;
type Nav = NativeStackNavigationProp<RootStackParamList, 'OtpVerification'>;

const RESEND_COOLDOWN_SECONDS = 20;

export const OtpVerificationScreen: React.FC = () => {
  const route = useRoute<RouteType>();
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const toast = useToast();

  const { phoneNo, initialOtp } = route.params;
  const [expectedOtp, setExpectedOtp] = useState(initialOtp);
  const [otpInput, setOtpInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    setExpectedOtp(initialOtp);
    setOtpInput('');
    setErrorMsg('');
    setCooldown(RESEND_COOLDOWN_SECONDS);
  }, [initialOtp]);

  useEffect(() => {
    if (cooldown <= 0) {
      return;
    }
    const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleOtpChange = (val: string) => {
    const digitsOnly = val.replace(/\D/g, '').slice(0, OTP_LENGTH);
    setOtpInput(digitsOnly);
    if (errorMsg) {
      setErrorMsg('');
    }
    if (digitsOnly.length === OTP_LENGTH) {
      Keyboard.dismiss();
    }
  };

  const handleResendOtp = () => {
    if (cooldown > 0) {
      return;
    }
    const nextOtp = generateOtp(OTP_LENGTH, expectedOtp);
    setExpectedOtp(nextOtp);
    setOtpInput('');
    setErrorMsg('');
    setCooldown(RESEND_COOLDOWN_SECONDS);

    toast.info(`Use OTP ${nextOtp} to verify +91 ${phoneNo} on Shivani Technologies.`, {
      title: 'Messages • Shivani Technologies',
      otpCode: nextOtp,
      duration: 20000,
    });
    inputRef.current?.focus();
  };

  const handleVerifyOtp = () => {
    Keyboard.dismiss();
    if (otpInput.length !== OTP_LENGTH) {
      setErrorMsg(`Please enter the ${OTP_LENGTH}-digit OTP code.`);
      return;
    }
    if (otpInput !== expectedOtp) {
      const msg = 'Invalid OTP code. Please check the verification message at the top.';
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    setErrorMsg('');
    toast.success('Mobile number verified!');
    navigation.replace('CreateProfile', { phoneNo });
  };

  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0
  );
  const screenBg = isDark ? colors.background : '#ffffff';
  const topSpacerStyle = { height: topInset, backgroundColor: screenBg };
  const padStyle = {
    paddingTop: 16,
    paddingBottom: Math.max(insets.bottom, 24) + 16,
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
          contentContainerStyle={[styles.scrollContent, padStyle]}
          keyboardShouldPersistTaps="handled"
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

            <Text style={[styles.title, { color: colors.text }]}>Verify your number</Text>
            <View style={styles.subtitleRow}>
              <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                Enter the {OTP_LENGTH}-digit code sent to{' '}
                <Text style={[styles.phoneHighlight, { color: colors.text }]}>+91 {phoneNo}</Text>
              </Text>
              <TouchableOpacity onPress={() => navigation.goBack()}>
                <Text style={[styles.changeLink, { color: colors.primaryText }]}>Edit</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.formArea}>
              <Pressable
                onPress={() => inputRef.current?.focus()}
                style={styles.otpContainer}
                accessibilityLabel="OTP digit boxes"
              >
                {Array.from({ length: OTP_LENGTH }).map((_, index) => {
                  const digit = otpInput[index] || '';
                  const isActive =
                    otpInput.length === index ||
                    (otpInput.length === OTP_LENGTH && index === OTP_LENGTH - 1);
                  const boxBg = errorMsg
                    ? colors.dangerSoft
                    : isActive
                      ? colors.primarySoft
                      : isDark
                        ? colors.surface
                        : '#f1f5f9';
                  return (
                    <View key={index} style={[styles.otpBox, { backgroundColor: boxBg }]}>
                      <Text style={[styles.otpDigit, { color: colors.text }]}>{digit}</Text>
                    </View>
                  );
                })}

                <TextInput
                  ref={inputRef}
                  value={otpInput}
                  onChangeText={handleOtpChange}
                  onSubmitEditing={handleVerifyOtp}
                  keyboardType="number-pad"
                  maxLength={OTP_LENGTH}
                  autoFocus
                  caretHidden
                  style={styles.hiddenInput}
                  accessibilityLabel="OTP code input"
                />
              </Pressable>

              {errorMsg ? (
                <Text style={[styles.errorText, { color: colors.danger }]}>{errorMsg}</Text>
              ) : (
                <Text style={[styles.helperText, { color: colors.textMuted }]}>
                  Check the verification message at the top of the screen.
                </Text>
              )}

              <PrimaryButton
                title="Verify & Continue"
                size="lg"
                onPress={handleVerifyOtp}
                rightIcon={<ArrowRight size={18} color="#ffffff" />}
              />

              <View style={styles.resendRow}>
                <Text style={[styles.resendPrompt, { color: colors.textMuted }]}>
                  Didn't receive the code?{' '}
                </Text>
                <TouchableOpacity
                  onPress={handleResendOtp}
                  disabled={cooldown > 0}
                  style={styles.resendBtn}
                >
                  <RotateCcw
                    size={14}
                    color={cooldown > 0 ? colors.textMuted : colors.primaryText}
                  />
                  <Text
                    style={[
                      styles.resendText,
                      { color: cooldown > 0 ? colors.textMuted : colors.primaryText },
                    ]}
                  >
                    {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  centerBlock: {
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
  },
  logoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  logo: {
    width: 108,
    height: 108,
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: -0.4,
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 30,
  },
  subtitle: {
    fontSize: 14.5,
    lineHeight: 22,
    textAlign: 'center',
  },
  phoneHighlight: {
    fontWeight: '700',
  },
  changeLink: {
    fontSize: 14,
    fontWeight: '700',
  },
  formArea: {
    width: '100%',
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 14,
    position: 'relative',
    alignSelf: 'center',
  },
  otpBox: {
    width: 62,
    height: 62,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpDigit: {
    fontSize: 23,
    fontWeight: '800',
  },
  hiddenInput: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.01,
  },
  helperText: {
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 26,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 26,
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
    flexWrap: 'wrap',
  },
  resendPrompt: {
    fontSize: 13.5,
  },
  resendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
  },
  resendText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
});
