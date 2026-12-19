import React from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { AlertCircle, CheckCircle2, Info, ShieldAlert } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';

export type AlertVariant = 'danger' | 'warning' | 'info' | 'success';

export interface StyledAlertAction {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
}

export interface StyledAlertConfig {
  visible: boolean;
  title: string;
  message: string;
  variant?: AlertVariant;
  actions?: StyledAlertAction[];
}

interface StyledAlertModalProps extends StyledAlertConfig {
  onDismiss: () => void;
}

export const StyledAlertModal: React.FC<StyledAlertModalProps> = ({
  visible,
  title,
  message,
  variant = 'warning',
  actions,
  onDismiss,
}) => {
  const { colors } = useTheme();

  const palette =
    variant === 'danger'
      ? { bg: colors.dangerSoft, color: colors.danger, Icon: AlertCircle }
      : variant === 'success'
        ? { bg: colors.successSoft, color: colors.success, Icon: CheckCircle2 }
        : variant === 'info'
          ? { bg: colors.primarySoft, color: colors.primary, Icon: Info }
          : { bg: colors.warningSoft, color: colors.warning, Icon: ShieldAlert };

  const buttonList: StyledAlertAction[] =
    actions && actions.length > 0 ? actions : [{ label: 'OK', variant: 'primary' }];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <TouchableWithoutFeedback onPress={onDismiss}>
        <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.dialog,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={[styles.iconCircle, { backgroundColor: palette.bg }]}>
                <palette.Icon size={28} color={palette.color} />
              </View>

              <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
              <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>

              <View
                style={[
                  styles.actionsRow,
                  buttonList.length > 2 ? styles.actionsColumn : null,
                ]}
              >
                {buttonList.map((act, idx) => {
                  const isSecondary = act.variant === 'secondary';
                  const isDanger = act.variant === 'danger';
                  const btnBg = isSecondary
                    ? colors.surfaceAlt
                    : isDanger
                      ? colors.danger
                      : colors.primary;
                  const textColor = isSecondary ? colors.text : '#ffffff';

                  return (
                    <TouchableOpacity
                      key={`${act.label}-${idx}`}
                      activeOpacity={0.86}
                      onPress={() => {
                        onDismiss();
                        act.onPress?.();
                      }}
                      style={[
                        styles.btn,
                        buttonList.length <= 2 ? styles.btnFlex : styles.btnFull,
                        { backgroundColor: btnBg },
                      ]}
                    >
                      <Text style={[styles.btnText, { color: textColor }]}>{act.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  dialog: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 20,
    alignItems: 'center',
    elevation: 12,
    shadowColor: '#020617',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 22,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  actionsColumn: {
    flexDirection: 'column',
  },
  btn: {
    minHeight: 46,
    borderRadius: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnFlex: {
    flex: 1,
  },
  btnFull: {
    width: '100%',
  },
  btnText: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
});
