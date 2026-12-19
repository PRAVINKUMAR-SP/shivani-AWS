import React, { useMemo, useState } from 'react';
import {
  Linking,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, CheckCircle2, FolderOpen, MapPin } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { PrimaryButton } from '../../components/FormPrimitives';
import { StyledAlertConfig, StyledAlertModal } from '../../components/StyledAlertModal';
import {
  PermissionKey,
  requestFileAccessPermission,
  requestLocationPermission,
  requestNotificationPermission,
} from '../../utils/permissions';
import { getDigestSchedules, updateDigestSchedules } from '../../utils/notifications';
import { RootStackParamList } from '../../navigation/types';

type RouteType = RouteProp<RootStackParamList, 'Permissions'>;
type Nav = NativeStackNavigationProp<RootStackParamList, 'Permissions'>;

interface PermissionStepConfig {
  key: PermissionKey;
  label: string;
  title: string;
  description: string;
  buttonTitle: string;
  accentBgLight: string;
  accentHaloLight: string;
  accentColor: string;
}

export const PERMISSION_STEPS: PermissionStepConfig[] = [
  {
    key: 'notifications',
    label: 'Notifications',
    title: 'Stay updated with job alerts',
    description:
      'Allow notifications so you never miss matching job openings, shortlist updates, or interview messages.',
    buttonTitle: 'Allow Notifications',
    accentBgLight: '#eff6ff',
    accentHaloLight: '#dbeafe',
    accentColor: '#2563eb',
  },
  {
    key: 'location',
    label: 'Location',
    title: 'Discover jobs near your city',
    description:
      'Allow location access to highlight verified local openings and top hiring companies around you.',
    buttonTitle: 'Allow Location',
    accentBgLight: '#ecfdf5',
    accentHaloLight: '#d1fae5',
    accentColor: '#059669',
  },
  {
    key: 'files',
    label: 'File Access',
    title: 'Access photos & resumes',
    description:
      'Allow file and media access so you can smoothly update your profile picture and resume anytime.',
    buttonTitle: 'Allow File Access',
    accentBgLight: '#f5f3ff',
    accentHaloLight: '#ede9fe',
    accentColor: '#7c3aed',
  },
];

export const PermissionsScreen: React.FC = () => {
  const route = useRoute<RouteType>();
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const toast = useToast();

  const steps = useMemo(() => {
    const requested = route.params?.steps;
    if (requested && requested.length > 0) {
      const filtered = PERMISSION_STEPS.filter((s) => requested.includes(s.key));
      if (filtered.length > 0) {
        return filtered;
      }
    }
    return PERMISSION_STEPS;
  }, [route.params?.steps]);

  const [stepIndex, setStepIndex] = useState(0);
  const [requesting, setRequesting] = useState(false);
  const [grantedMap, setGrantedMap] = useState<Record<PermissionKey, boolean>>({
    notifications: false,
    location: false,
    files: false,
  });
  const [alertState, setAlertState] = useState<StyledAlertConfig>({
    visible: false,
    title: '',
    message: '',
  });

  const currentStep = steps[stepIndex] || steps[0];

  const finishOrAdvance = () => {
    if (stepIndex < steps.length - 1) {
      setStepIndex((prev) => prev + 1);
      return;
    }
    navigation.reset({
      index: 0,
      routes: [{ name: 'MainTabs' }],
    });
  };

  const handleAllow = async () => {
    if (requesting) {
      return;
    }
    setRequesting(true);
    try {
      const result =
        currentStep.key === 'notifications'
          ? await requestNotificationPermission()
          : currentStep.key === 'location'
            ? await requestLocationPermission()
            : await requestFileAccessPermission();

      if (result.granted) {
        setGrantedMap((prev) => ({ ...prev, [currentStep.key]: true }));
        if (currentStep.key === 'notifications') {
          getDigestSchedules()
            .then((cur) => updateDigestSchedules(cur))
            .catch(() => {});
        }
        toast.success(`${currentStep.label} permission enabled.`);
        finishOrAdvance();
        return;
      }

      if (result.neverAskAgain) {
        setAlertState({
          visible: true,
          title: `${currentStep.label} Permission`,
          message: `${currentStep.label} permission was disabled earlier. You can enable it in Settings or continue.`,
          variant: 'info',
          actions: [
            { label: 'Continue', variant: 'secondary', onPress: finishOrAdvance },
            {
              label: 'Open Settings',
              variant: 'primary',
              onPress: () => {
                Linking.openSettings().catch(() => {});
                finishOrAdvance();
              },
            },
          ],
        });
        return;
      }

      toast.info(`You can enable ${currentStep.label} later in Settings.`);
      finishOrAdvance();
    } finally {
      setRequesting(false);
    }
  };

  const renderStepIcon = (key: PermissionKey, color: string) => {
    if (key === 'notifications') {
      return <Bell size={44} color={color} />;
    }
    if (key === 'location') {
      return <MapPin size={44} color={color} />;
    }
    return <FolderOpen size={44} color={color} />;
  };

  const screenBg = isDark ? colors.background : '#ffffff';
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0
  );
  const containerPadStyle = {
    paddingTop: topInset + 20,
    paddingBottom: Math.max(insets.bottom, 24) + 16,
  };
  const haloStyle = {
    backgroundColor: isDark ? colors.surface : currentStep.accentHaloLight,
  };
  const circleStyle = {
    backgroundColor: isDark ? colors.surfaceAlt : currentStep.accentBgLight,
  };
  const activeBarStyle = { backgroundColor: currentStep.accentColor };
  const inactiveBarStyle = { backgroundColor: colors.border };

  return (
    <View style={[styles.screen, { backgroundColor: screenBg }, containerPadStyle]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <View style={styles.progressRow}>
        {steps.map((step, idx) => (
          <View
            key={step.key}
            style={[
              styles.progressBar,
              idx <= stepIndex ? activeBarStyle : inactiveBarStyle,
            ]}
          />
        ))}
      </View>

      <View style={styles.centerContent}>
        <View style={[styles.iconHalo, haloStyle]}>
          <View style={[styles.iconCircle, circleStyle]}>
            {renderStepIcon(currentStep.key, currentStep.accentColor)}
          </View>
        </View>

        <Text style={[styles.title, { color: colors.text }]}>{currentStep.title}</Text>
        <Text style={[styles.description, { color: colors.textMuted }]}>
          {currentStep.description}
        </Text>

        <View style={styles.checklistRow}>
          {steps.map((step, idx) => {
            const isDone = grantedMap[step.key];
            const isCurrent = idx === stepIndex;
            const pillBg = isDone
              ? colors.successSoft
              : isCurrent
                ? colors.primarySoft
                : isDark
                  ? colors.surface
                  : '#f1f5f9';
            const pillColor = isDone
              ? colors.success
              : isCurrent
                ? colors.primaryText
                : colors.textMuted;

            return (
              <View key={step.key} style={[styles.statusPill, { backgroundColor: pillBg }]}>
                {isDone ? <CheckCircle2 size={13} color={colors.success} /> : null}
                <Text style={[styles.statusPillText, { color: pillColor }]}>
                  {step.label}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.bottomActions}>
        <PrimaryButton
          title={currentStep.buttonTitle}
          size="lg"
          onPress={handleAllow}
          loading={requesting}
        />

        <TouchableOpacity
          onPress={finishOrAdvance}
          disabled={requesting}
          accessibilityLabel="Skip permission"
          style={styles.skipBtn}
        >
          <Text style={[styles.skipText, { color: colors.textMuted }]}>Not now</Text>
        </TouchableOpacity>
      </View>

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
    paddingHorizontal: 26,
    justifyContent: 'space-between',
  },
  progressRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
    maxWidth: 200,
    alignSelf: 'center',
  },
  progressBar: {
    flex: 1,
    height: 5,
    borderRadius: 3,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  iconHalo: {
    width: 138,
    height: 138,
    borderRadius: 69,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  iconCircle: {
    width: 102,
    height: 102,
    borderRadius: 51,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: -0.4,
    textAlign: 'center',
    marginBottom: 12,
  },
  description: {
    fontSize: 14.5,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 320,
    marginBottom: 26,
  },
  checklistRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  bottomActions: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
  },
  skipBtn: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  skipText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
});
