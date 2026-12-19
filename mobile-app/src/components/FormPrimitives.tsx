import React, { forwardRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  FlatList,
  ActivityIndicator,
  TextInputProps,
  NativeSyntheticEvent,
  TargetedEvent,
} from 'react-native';
import { ChevronDown, Check, X } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';

export const PrimaryButton: React.FC<{
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'success';
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  compact?: boolean;
  size?: 'md' | 'lg';
}> = ({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
  leftIcon,
  rightIcon,
  compact = false,
  size = 'md',
}) => {
  const { colors } = useTheme();
  const bg =
    variant === 'secondary'
      ? colors.surface
      : variant === 'danger'
        ? colors.danger
        : variant === 'success'
          ? colors.success
          : colors.primary;
  const fg = variant === 'secondary' ? colors.text : '#ffffff';

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.button,
        size === 'lg' ? styles.buttonLarge : null,
        compact ? styles.buttonCompact : null,
        {
          backgroundColor: bg,
          borderColor: variant === 'secondary' ? colors.border : bg,
          borderWidth: variant === 'secondary' ? 1 : 0,
          opacity: disabled || loading ? 0.6 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : (
        <View style={styles.btnContent}>
          {leftIcon}
          <Text
            style={[
              styles.buttonText,
              size === 'lg' ? styles.buttonTextLarge : null,
              { color: fg },
            ]}
          >
            {title}
          </Text>
          {rightIcon}
        </View>
      )}
    </TouchableOpacity>
  );
};

interface InputFieldProps extends TextInputProps {
  label?: string;
  leftIcon?: React.ReactNode;
  rightAction?: React.ReactNode;
  error?: string;
}

export const InputField = forwardRef<React.ComponentRef<typeof TextInput>, InputFieldProps>(
  (
    {
      label,
      leftIcon,
      rightAction,
      error,
      style,
      multiline,
      editable = true,
      onFocus,
      onBlur,
      ...rest
    },
    ref
  ) => {
    const { colors } = useTheme();
    const [focused, setFocused] = useState(false);

    const handleFocus = (e: NativeSyntheticEvent<TargetedEvent>) => {
      setFocused(true);
      onFocus?.(e);
    };

    const handleBlur = (e: NativeSyntheticEvent<TargetedEvent>) => {
      setFocused(false);
      onBlur?.(e);
    };

    return (
      <View style={styles.inputGroup}>
        {label ? <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text> : null}
        <View
          style={[
            styles.inputWrapper,
            {
              backgroundColor: error
                ? colors.dangerSoft
                : focused
                  ? colors.surface
                  : colors.cardMuted,
              borderColor: error
                ? colors.danger
                : focused
                  ? colors.primary
                  : colors.border,
              borderWidth: error || focused ? 1.5 : 1,
              opacity: editable ? 1 : 0.7,
              alignItems: multiline ? 'flex-start' : 'center',
            },
          ]}
        >
          {leftIcon ? <View style={styles.inputLeftIcon}>{leftIcon}</View> : null}
          <TextInput
            ref={ref}
            placeholderTextColor={colors.textMuted}
            editable={editable}
            multiline={multiline}
            onFocus={handleFocus}
            onBlur={handleBlur}
            style={[
              styles.input,
              { color: colors.text },
              multiline ? styles.multilineInput : null,
              style,
            ]}
            {...rest}
          />
          {rightAction ? <View style={styles.inputRightAction}>{rightAction}</View> : null}
        </View>
        {error ? <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text> : null}
      </View>
    );
  }
);

export interface PickerOption {
  value: string;
  label: string;
}

export const SelectPicker: React.FC<{
  label?: string;
  value: string;
  options: PickerOption[];
  onChange: (val: string) => void;
  placeholder?: string;
}> = ({ label, value, options, onChange, placeholder = 'Select option' }) => {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <View style={styles.inputGroup}>
      {label ? <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text> : null}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => setOpen(true)}
        style={[
          styles.pickerBtn,
          { backgroundColor: colors.cardMuted, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.pickerText, { color: selected ? colors.text : colors.textMuted }]} numberOfLines={1}>
          {selected ? selected.label : placeholder}
        </Text>
        <ChevronDown size={18} color={colors.textMuted} />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setOpen(false)}
          style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}
        >
          <View
            style={[styles.pickerSheet, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={[styles.pickerHeader, { borderBottomColor: colors.borderSubtle }]}>
              <Text style={[styles.pickerTitle, { color: colors.text }]}>{label || 'Choose Option'}</Text>
              <TouchableOpacity onPress={() => setOpen(false)} style={styles.closeBtn}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={options}
              keyExtractor={(item) => item.value || item.label}
              renderItem={({ item }) => {
                const isSelected = item.value === value;
                return (
                  <TouchableOpacity
                    onPress={() => {
                      onChange(item.value);
                      setOpen(false);
                    }}
                    style={[
                      styles.pickerOption,
                      {
                        backgroundColor: isSelected ? colors.primarySoft : 'transparent',
                        borderBottomColor: colors.borderSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.pickerOptionText,
                        {
                          color: isSelected ? colors.primaryText : colors.text,
                          fontWeight: isSelected ? '700' : '500',
                        },
                      ]}
                    >
                      {item.label}
                    </Text>
                    {isSelected && <Check size={18} color={colors.primary} />}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export const FilterChip: React.FC<{
  label: string;
  active: boolean;
  onPress: () => void;
}> = ({ label, active, onPress }) => {
  const { colors } = useTheme();
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: active ? colors.primary : colors.surface,
          borderColor: active ? colors.primary : colors.border,
        },
      ]}
    >
      <Text style={[styles.chipText, { color: active ? '#ffffff' : colors.textSecondary }]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  actionTitle?: string;
  onAction?: () => void;
}> = ({ icon, title, subtitle, actionTitle, onAction }) => {
  const { colors } = useTheme();
  return (
    <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.emptyIconBox, { backgroundColor: colors.primarySoft }]}>{icon}</View>
      <Text style={[styles.emptyTitle, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>{subtitle}</Text>
      {actionTitle && onAction ? (
        <View style={styles.emptyBtnWrap}>
          <PrimaryButton title={actionTitle} onPress={onAction} compact />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  button: {
    minHeight: 46,
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLarge: {
    minHeight: 54,
    borderRadius: 14,
    paddingHorizontal: 22,
    paddingVertical: 14,
  },
  buttonCompact: {
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  btnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  buttonTextLarge: {
    fontSize: 15.5,
  },
  inputGroup: {
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  inputLeftIcon: {
    marginRight: 8,
    paddingTop: 2,
  },
  inputRightAction: {
    marginLeft: 8,
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    paddingVertical: 10,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 5,
    paddingHorizontal: 2,
  },
  multilineInput: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  pickerText: {
    fontSize: 14.5,
    fontWeight: '500',
    flex: 1,
    marginRight: 8,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  pickerSheet: {
    borderRadius: 20,
    borderWidth: 1,
    maxHeight: '70%',
    overflow: 'hidden',
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 4,
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pickerOptionText: {
    fontSize: 14.5,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    marginRight: 8,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    marginVertical: 8,
  },
  emptyIconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 290,
  },
  emptyBtnWrap: {
    marginTop: 16,
  },
});
