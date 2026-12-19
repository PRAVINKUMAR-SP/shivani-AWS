import React, { createContext, useContext, useState, useCallback, useMemo, useRef, ReactNode } from 'react';
import { Text, StyleSheet, Animated, TouchableOpacity, View } from 'react-native';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, MessageSquare, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from './ThemeContext';

type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastOptions {
  duration?: number;
  title?: string;
  otpCode?: string;
}

interface ToastState {
  id: number;
  message: string;
  title?: string;
  otpCode?: string;
  type: ToastType;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType, options?: ToastOptions) => void;
  success: (message: string, options?: ToastOptions) => void;
  error: (message: string, options?: ToastOptions) => void;
  info: (message: string, options?: ToastOptions) => void;
  warning: (message: string, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
  success: () => {},
  error: () => {},
  info: () => {},
  warning: () => {},
});

export const useToast = () => useContext(ToastContext);

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastState | null>(null);
  const translateY = useRef(new Animated.Value(-80)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hideToast = useCallback(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: -80, duration: 180, useNativeDriver: true }),
    ]).start(() => setToast(null));
  }, [opacity, translateY]);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info', options?: ToastOptions) => {
      if (!message) {
        return;
      }
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      setToast({
        id: Date.now(),
        message,
        title: options?.title,
        otpCode: options?.otpCode,
        type,
      });
      translateY.setValue(-60);
      opacity.setValue(0);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
        Animated.spring(translateY, { toValue: 0, useNativeDriver: true, speed: 18, bounciness: 6 }),
      ]).start();

      timerRef.current = setTimeout(() => {
        hideToast();
      }, options?.duration ?? 3200);
    },
    [hideToast, opacity, translateY]
  );

  const success = useCallback(
    (m: string, options?: ToastOptions) => showToast(m, 'success', options),
    [showToast]
  );
  const error = useCallback(
    (m: string, options?: ToastOptions) => showToast(m, 'error', options),
    [showToast]
  );
  const info = useCallback(
    (m: string, options?: ToastOptions) => showToast(m, 'info', options),
    [showToast]
  );
  const warning = useCallback(
    (m: string, options?: ToastOptions) => showToast(m, 'warning', options),
    [showToast]
  );

  const getPalette = (type: ToastType, hasTitle?: boolean) => {
    switch (type) {
      case 'success':
        return { accent: colors.success, Icon: CheckCircle2 };
      case 'error':
        return { accent: colors.danger, Icon: AlertCircle };
      case 'warning':
        return { accent: colors.warning, Icon: AlertTriangle };
      default:
        return { accent: colors.primary, Icon: hasTitle ? MessageSquare : Info };
    }
  };

  const palette = toast ? getPalette(toast.type, Boolean(toast.title)) : null;

  const contextValue = useMemo(
    () => ({ showToast, success, error, info, warning }),
    [showToast, success, error, info, warning]
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      {toast && palette && (
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.wrapper,
            {
              top: Math.max(insets.top + 8, 16),
              opacity,
              transform: [{ translateY }],
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.92}
            onPress={hideToast}
            style={
              toast.otpCode
                ? styles.smsCard
                : [
                    styles.card,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      borderLeftColor: palette.accent,
                    },
                  ]
            }
          >
            {toast.otpCode ? (
              <>
                <View style={styles.smsIconBox}>
                  <MessageSquare size={18} color="#ffffff" />
                </View>
                <View style={styles.textWrap}>
                  <View style={styles.smsHeaderRow}>
                    <Text style={styles.smsMeta} numberOfLines={1}>
                      {toast.title || 'Messages • Now'}
                    </Text>
                    <View style={styles.otpBadge}>
                      <Text style={styles.otpBadgeText}>{toast.otpCode}</Text>
                    </View>
                  </View>
                  <Text style={styles.smsBody} numberOfLines={2}>
                    {toast.message}
                  </Text>
                </View>
                <X size={16} color="#94a3b8" />
              </>
            ) : (
              <>
                <palette.Icon size={20} color={palette.accent} />
                <View style={styles.textWrap}>
                  {toast.title ? (
                    <Text style={[styles.title, { color: palette.accent }]} numberOfLines={1}>
                      {toast.title}
                    </Text>
                  ) : null}
                  <Text style={[styles.message, { color: colors.text }]} numberOfLines={3}>
                    {toast.message}
                  </Text>
                </View>
                <X size={16} color={colors.textMuted} />
              </>
            )}
          </TouchableOpacity>
        </Animated.View>
      )}
    </ToastContext.Provider>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 460,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderLeftWidth: 4,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 8,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  message: {
    fontSize: 13.5,
    fontWeight: '600',
    lineHeight: 18,
  },
  smsCard: {
    width: '100%',
    maxWidth: 460,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 18,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#334155',
    shadowColor: '#020617',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 16,
    elevation: 10,
  },
  smsIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  smsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  smsMeta: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#94a3b8',
    flex: 1,
  },
  otpBadge: {
    backgroundColor: '#1d4ed8',
    borderWidth: 1,
    borderColor: '#60a5fa',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 8,
  },
  otpBadgeText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 2,
  },
  smsBody: {
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },
});
