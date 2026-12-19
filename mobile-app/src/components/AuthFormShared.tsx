import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Check } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { PickerOption } from './FormPrimitives';

export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{6,}$/;
export const NAME_INPUT_REGEX = /^[a-zA-Z\s.'-]*$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;
export const OTP_LENGTH = 4;

let lastGeneratedOtp: string | null = null;

export function validateIndianPhoneNumber(phone: string): string | null {
  const digits = phone.trim();
  if (digits.length !== 10) {
    return 'Please enter a 10-digit Indian mobile number.';
  }
  if (!INDIAN_PHONE_REGEX.test(digits)) {
    return 'Indian mobile number must start with 6, 7, 8, or 9.';
  }
  return null;
}

export function generateOtp(
  length: number = OTP_LENGTH,
  excludeOtp?: string
): string {
  const min = Math.pow(10, length - 1);
  const max = Math.pow(10, length) - 1;
  const blocked = excludeOtp ?? lastGeneratedOtp;
  let code = '';
  do {
    code = String(Math.floor(min + Math.random() * (max - min + 1)));
  } while (code === blocked);
  lastGeneratedOtp = code;
  return code;
}

export const COUNTRY_CODES: PickerOption[] = [
  { value: '+91', label: 'India (+91)' },
  { value: '+1', label: 'USA / Canada (+1)' },
  { value: '+44', label: 'UK (+44)' },
  { value: '+971', label: 'UAE (+971)' },
  { value: '+65', label: 'Singapore (+65)' },
  { value: '+61', label: 'Australia (+61)' },
];

export function validateRegisterFields(params: {
  name: string;
  phoneNo: string;
  email: string;
  password: string;
  confirmPassword?: string;
  location?: string;
  requireConfirmPassword?: boolean;
  requireLocation?: boolean;
}): string | null {
  const trimmedName = params.name.trim();
  if (trimmedName.length < 2 || !NAME_INPUT_REGEX.test(trimmedName)) {
    return 'Please enter a valid full name (at least 2 letters).';
  }
  if (!/^\d{10}$/.test(params.phoneNo)) {
    return 'Mobile number must be exactly 10 digits.';
  }
  const cleanEmail = params.email.trim();
  if (!EMAIL_REGEX.test(cleanEmail)) {
    return 'Please enter a valid email address.';
  }
  if (!PASSWORD_REGEX.test(params.password)) {
    return 'Password must be 6+ characters with uppercase, lowercase, a number, and a special character.';
  }
  if (params.requireConfirmPassword && params.password !== (params.confirmPassword ?? '')) {
    return 'Passwords do not match. Please enter the same password.';
  }
  if (params.requireLocation && (params.location || '').trim().length < 2) {
    return 'Please enter or detect your location.';
  }
  return null;
}

export const PasswordChecklist: React.FC<{ password: string }> = ({ password }) => {
  const { colors } = useTheme();
  if (!password) {
    return null;
  }
  const rules = [
    { ok: password.length >= 6, label: '6+ chars' },
    { ok: /[A-Z]/.test(password), label: 'A-Z' },
    { ok: /[a-z]/.test(password), label: 'a-z' },
    { ok: /\d/.test(password), label: '0-9' },
    { ok: /[^A-Za-z0-9\s]/.test(password), label: 'Symbol' },
  ];
  return (
    <View style={styles.rulesWrap}>
      {rules.map((r) => (
        <View
          key={r.label}
          style={[
            styles.rulePill,
            { backgroundColor: r.ok ? colors.successSoft : colors.surfaceAlt },
          ]}
        >
          {r.ok && <Check size={11} color={colors.success} />}
          <Text style={[styles.ruleText, { color: r.ok ? colors.success : colors.textMuted }]}>
            {r.label}
          </Text>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  rulesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: -4,
    marginBottom: 14,
  },
  rulePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  ruleText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
