import React, { useState } from 'react';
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
import { ArrowRight, CheckCircle2, X } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { PrimaryButton } from '../../components/FormPrimitives';
import {
  generateOtp,
  OTP_LENGTH,
  validateIndianPhoneNumber,
} from '../../components/AuthFormShared';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Register'>;

export const RegisterScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const toast = useToast();

  const [phoneNo, setPhoneNo] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const goToSignIn = () => {
    navigation.navigate('Login');
  };

  const handlePhoneChange = (val: string) => {
    const digitsOnly = val.replace(/\D/g, '').slice(0, 10);
    setPhoneNo(digitsOnly);
    if (errorMsg) {
      setErrorMsg('');
    }
    if (digitsOnly.length === 10) {
      Keyboard.dismiss();
    }
  };

  const handleSendOtp = () => {
    Keyboard.dismiss();
    const validationError = validateIndianPhoneNumber(phoneNo);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setErrorMsg('');
    const otpCode = generateOtp(OTP_LENGTH);
    toast.info(`Use OTP ${otpCode} to verify +91 ${phoneNo} on Shivani Technologies.`, {
      title: 'Messages • Shivani Technologies',
      otpCode,
      duration: 20000,
    });

    navigation.navigate('OtpVerification', {
      phoneNo,
      initialOtp: otpCode,
    });
  };

  const isPhoneComplete = phoneNo.length === 10 && !validateIndianPhoneNumber(phoneNo);
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0
  );
  const topSpacerStyle = { height: topInset, backgroundColor: isDark ? colors.background : '#ffffff' };
  const scrollPaddingStyle = {
    paddingTop: 16,
    paddingBottom: Math.max(insets.bottom, 24) + 16,
  };
  const screenBg = isDark ? colors.background : '#ffffff';
  const inputBg = errorMsg
    ? colors.dangerSoft
    : isDark
      ? colors.surface
      : '#f1f5f9';

  return (
    <View style={[styles.screen, { backgroundColor: screenBg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <View style={topSpacerStyle} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flexOne}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, scrollPaddingStyle]}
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

            <Text style={[styles.title, { color: colors.text }]}>Enter your mobile number</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              We'll send a {OTP_LENGTH}-digit verification code to confirm your Indian phone number
              and set up your profile.
            </Text>

            <View style={styles.formArea}>
              <View style={[styles.phoneRow, { backgroundColor: inputBg }]}>
                <View style={styles.countryBox}>
                  <Text style={styles.flagText}>🇮🇳</Text>
                  <Text style={[styles.codeText, { color: colors.text }]}>+91</Text>
                </View>

                <View style={[styles.divider, { backgroundColor: colors.border }]} />

                <TextInput
                  placeholder="98765 43210"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="number-pad"
                  maxLength={10}
                  value={phoneNo}
                  onChangeText={handlePhoneChange}
                  onSubmitEditing={handleSendOtp}
                  style={[styles.phoneInput, { color: colors.text }]}
                  accessibilityLabel="Indian mobile number"
                />

                {phoneNo.length > 0 ? (
                  <TouchableOpacity
                    onPress={() => {
                      setPhoneNo('');
                      setErrorMsg('');
                    }}
                    accessibilityLabel="Clear phone number"
                    style={styles.clearBtn}
                  >
                    {isPhoneComplete ? (
                      <CheckCircle2 size={19} color={colors.success} />
                    ) : (
                      <X size={18} color={colors.textMuted} />
                    )}
                  </TouchableOpacity>
                ) : null}
              </View>

              {errorMsg ? (
                <Text style={[styles.errorText, { color: colors.danger }]}>{errorMsg}</Text>
              ) : (
                <View style={styles.helperRow}>
                  <Text style={[styles.helperText, { color: colors.textMuted }]}>
                    Enter a valid 10-digit Indian mobile number
                  </Text>
                  <Text
                    style={[
                      styles.counterText,
                      { color: isPhoneComplete ? colors.success : colors.textMuted },
                    ]}
                  >
                    {phoneNo.length}/10
                  </Text>
                </View>
              )}

              <PrimaryButton
                title="Send OTP"
                size="lg"
                onPress={handleSendOtp}
                rightIcon={<ArrowRight size={18} color="#ffffff" />}
              />
            </View>
          </View>

          <View style={styles.footerRow}>
            <Text style={[styles.footerLabel, { color: colors.textMuted }]}>
              Already have an account?{' '}
            </Text>
            <TouchableOpacity onPress={goToSignIn}>
              <Text style={[styles.footerLink, { color: colors.primaryText }]}>Sign in</Text>
            </TouchableOpacity>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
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
    marginBottom: 24,
  },
  logo: {
    width: 112,
    height: 112,
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: -0.4,
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14.5,
    lineHeight: 22,
    textAlign: 'center',
    paddingHorizontal: 8,
    marginBottom: 30,
  },
  formArea: {
    width: '100%',
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    minHeight: 58,
    paddingHorizontal: 14,
  },
  countryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: 12,
  },
  flagText: {
    fontSize: 18,
  },
  codeText: {
    fontSize: 16,
    fontWeight: '700',
  },
  divider: {
    width: 1,
    height: 24,
  },
  phoneInput: {
    flex: 1,
    fontSize: 17.5,
    fontWeight: '700',
    letterSpacing: 1.2,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  clearBtn: {
    padding: 6,
  },
  helperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 26,
    gap: 8,
    paddingHorizontal: 2,
  },
  helperText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 17,
  },
  counterText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 26,
    lineHeight: 18,
    paddingHorizontal: 2,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 20,
  },
  footerLabel: {
    fontSize: 14,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '700',
  },
});
