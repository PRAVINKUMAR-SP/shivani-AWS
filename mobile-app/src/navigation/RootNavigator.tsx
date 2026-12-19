import React, { useCallback, useEffect, useRef } from 'react';
import { AppState, BackHandler, Platform, ToastAndroid } from 'react-native';
import {
  NavigationContainer,
  DefaultTheme,
  useNavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Home,
  Briefcase,
  Building2,
  Award,
  Menu,
  FileText,
  Bookmark,
  User,
} from 'lucide-react-native';

import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { isSeekerAccessRole } from '../types/models';
import {
  NotificationClickPayload,
  subscribeNotificationClicks,
  syncForegroundNotifications,
} from '../utils/notifications';
import { emitDataSync } from '../utils/dataSync';
import { RootStackParamList } from './types';

// Screens
import { SplashScreen } from '../screens/public/SplashScreen';
import { OnboardingScreen } from '../screens/public/OnboardingScreen';
import { LoginScreen } from '../screens/public/LoginScreen';
import { RegisterScreen } from '../screens/public/RegisterScreen';
import { OtpVerificationScreen } from '../screens/public/OtpVerificationScreen';
import { CreateProfileScreen } from '../screens/public/CreateProfileScreen';
import { PermissionsScreen } from '../screens/public/PermissionsScreen';
import { HomeScreen } from '../screens/public/HomeScreen';
import { JobsScreen } from '../screens/public/JobsScreen';
import { JobDetailsScreen } from '../screens/public/JobDetailsScreen';
import { CategoryJobsScreen } from '../screens/public/CategoryJobsScreen';
import { CompaniesScreen } from '../screens/public/CompaniesScreen';
import { ServicesScreen } from '../screens/public/ServicesScreen';
import { FinancialScreen } from '../screens/public/FinancialScreen';
import { ContactScreen } from '../screens/public/ContactScreen';
import { MoreHubScreen } from '../screens/public/MoreHubScreen';
import { SkillTestScreen } from '../screens/test/SkillTestScreen';

import { SeekerHomeScreen } from '../screens/seeker/SeekerHomeScreen';
import { SeekerApplicationsScreen } from '../screens/seeker/SeekerApplicationsScreen';
import { SeekerSavedScreen } from '../screens/seeker/SeekerSavedScreen';
import { SeekerProfileScreen } from '../screens/seeker/SeekerProfileScreen';
import { EditSeekerProfileScreen } from '../screens/seeker/EditSeekerProfileScreen';
import { NotificationsScreen } from '../screens/seeker/NotificationsScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
const GuestTab = createBottomTabNavigator();
const SeekerTab = createBottomTabNavigator();

function useTabBarScreenOptions() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return {
    headerShown: false,
    tabBarActiveTintColor: colors.primary,
    tabBarInactiveTintColor: colors.textMuted,
    tabBarLabelStyle: {
      fontSize: 11,
      fontWeight: '700' as const,
      marginBottom: 2,
    },
    tabBarStyle: {
      backgroundColor: colors.tabBarBg,
      borderTopColor: colors.tabBarBorder,
      borderTopWidth: 1,
      height: 58 + Math.max(insets.bottom, 4),
      paddingTop: 6,
      paddingBottom: Math.max(insets.bottom, 6),
    },
  };
}

function makeTabIcon(IconComponent: React.ComponentType<{ size?: number; color?: string }>) {
  return ({ color, size }: { color: string; size: number }) => (
    <IconComponent size={size - 2} color={color} />
  );
}

const GuestTabs: React.FC<{ onOpenAuth: () => void }> = ({ onOpenAuth }) => {
  const tabOptions = useTabBarScreenOptions();
  return (
    <GuestTab.Navigator screenOptions={tabOptions}>
      <GuestTab.Screen name="Home" options={{ tabBarIcon: makeTabIcon(Home) }}>
        {() => <HomeScreen onOpenAuth={onOpenAuth} />}
      </GuestTab.Screen>
      <GuestTab.Screen name="Jobs" options={{ tabBarIcon: makeTabIcon(Briefcase) }}>
        {() => <JobsScreen onOpenAuth={onOpenAuth} />}
      </GuestTab.Screen>
      <GuestTab.Screen name="Companies" options={{ tabBarIcon: makeTabIcon(Building2) }}>
        {() => <CompaniesScreen onOpenAuth={onOpenAuth} />}
      </GuestTab.Screen>
      <GuestTab.Screen name="Tests" options={{ tabBarIcon: makeTabIcon(Award) }}>
        {() => <SkillTestScreen onOpenAuth={onOpenAuth} />}
      </GuestTab.Screen>
      <GuestTab.Screen name="More" options={{ tabBarIcon: makeTabIcon(Menu) }}>
        {() => <MoreHubScreen onOpenAuth={onOpenAuth} />}
      </GuestTab.Screen>
    </GuestTab.Navigator>
  );
};

const SeekerTabs: React.FC<{ onOpenAuth: () => void }> = ({ onOpenAuth }) => {
  const tabOptions = useTabBarScreenOptions();
  return (
    <SeekerTab.Navigator screenOptions={tabOptions}>
      <SeekerTab.Screen
        name="Home"
        component={SeekerHomeScreen}
        options={{ tabBarIcon: makeTabIcon(Home) }}
      />
      <SeekerTab.Screen
        name="Track"
        component={SeekerApplicationsScreen}
        options={{ tabBarIcon: makeTabIcon(FileText) }}
      />
      <SeekerTab.Screen
        name="Saved"
        component={SeekerSavedScreen}
        options={{ tabBarIcon: makeTabIcon(Bookmark) }}
      />
      <SeekerTab.Screen name="Tests" options={{ tabBarIcon: makeTabIcon(Award) }}>
        {() => <SkillTestScreen onOpenAuth={onOpenAuth} />}
      </SeekerTab.Screen>
      <SeekerTab.Screen
        name="Profile"
        component={SeekerProfileScreen}
        options={{ tabBarIcon: makeTabIcon(User) }}
      />
    </SeekerTab.Navigator>
  );
};

const MainTabsScreen: React.FC<{ onOpenAuth: () => void }> = ({ onOpenAuth }) => {
  const { user } = useAuth();

  return isSeekerAccessRole(user?.role) ? (
    <SeekerTabs onOpenAuth={onOpenAuth} />
  ) : (
    <GuestTabs onOpenAuth={onOpenAuth} />
  );
};

export const RootNavigator: React.FC = () => {
  const { colors } = useTheme();
  const { user, loading: authLoading } = useAuth();
  const navigationRef = useNavigationContainerRef<RootStackParamList>();
  const lastBackPressRef = useRef(0);
  const pendingClickRef = useRef<NotificationClickPayload | null>(null);

  const openAuth = useCallback(() => {
    if (navigationRef.isReady()) {
      navigationRef.navigate('Login');
    }
  }, [navigationRef]);

  const flushPendingNotificationClick = useCallback(() => {
    const payload = pendingClickRef.current;
    if (!payload || !navigationRef.isReady() || authLoading) {
      return;
    }
    const currentRoute = navigationRef.getCurrentRoute()?.name;
    if (!currentRoute || currentRoute === 'Splash') {
      return;
    }

    pendingClickRef.current = null;
    const navAny = navigationRef as unknown as { navigate: (screen: string, params?: unknown) => void };
    const jobId = Math.floor(payload.jobId || 0);
    const target = payload.targetScreen || '';
    const isSignedInSeeker = Boolean(user && isSeekerAccessRole(user.role));

    if (jobId > 0 && (target === 'JobDetails' || payload.type === 'NEW_JOB' || payload.type === 'ADMIN_NEW_JOB')) {
      navigationRef.navigate('JobDetails', { jobId });
      return;
    }
    if (target === 'Track' && isSignedInSeeker) {
      navAny.navigate('MainTabs', { screen: 'Track' });
      return;
    }
    if (target === 'Notifications' && isSignedInSeeker) {
      navigationRef.navigate('Notifications');
      return;
    }
    if (target === 'EditSeekerProfile' && isSignedInSeeker) {
      navigationRef.navigate('EditSeekerProfile');
      return;
    }
    navAny.navigate('MainTabs', { screen: 'Home' });
  }, [authLoading, navigationRef, user]);

  useEffect(() => {
    const unsubscribe = subscribeNotificationClicks((payload) => {
      pendingClickRef.current = payload;
      flushPendingNotificationClick();
    });
    return unsubscribe;
  }, [flushPendingNotificationClick]);

  useEffect(() => {
    flushPendingNotificationClick();
  }, [flushPendingNotificationClick]);

  // Foreground notification sync on mount, focus resume, and periodic 25s interval
  useEffect(() => {
    if (authLoading) {
      return;
    }
    syncForegroundNotifications(user).catch(() => {});

    const interval = setInterval(() => {
      if (AppState.currentState === 'active') {
        syncForegroundNotifications(user).catch(() => {});
      }
    }, 25000);

    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        emitDataSync('all');
        syncForegroundNotifications(user).catch(() => {});
      }
    });

    return () => {
      clearInterval(interval);
      appStateSub.remove();
    };
  }, [authLoading, user]);

  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }

    const onBackPress = () => {
      if (navigationRef.isReady() && navigationRef.canGoBack()) {
        return false;
      }

      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        BackHandler.exitApp();
        return true;
      }

      lastBackPressRef.current = now;
      ToastAndroid.show(
        'Press back again to exit Shivani Technologies',
        ToastAndroid.SHORT
      );
      return true;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [navigationRef]);

  const navTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      primary: colors.primary,
    },
  };

  return (
    <NavigationContainer
      ref={navigationRef}
      theme={navTheme}
      onReady={flushPendingNotificationClick}
      onStateChange={flushPendingNotificationClick}
    >
      <Stack.Navigator initialRouteName="Splash" screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen
          name="Onboarding"
          component={OnboardingScreen}
          options={{ animation: 'fade' }}
        />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="OtpVerification" component={OtpVerificationScreen} />
        <Stack.Screen name="CreateProfile" component={CreateProfileScreen} />
        <Stack.Screen name="Permissions" component={PermissionsScreen} />
        <Stack.Screen name="MainTabs" options={{ animation: 'fade' }}>
          {() => <MainTabsScreen onOpenAuth={openAuth} />}
        </Stack.Screen>

        <Stack.Screen name="JobDetails">
          {() => <JobDetailsScreen onOpenAuth={openAuth} />}
        </Stack.Screen>
        <Stack.Screen name="CategoryJobs">
          {() => <CategoryJobsScreen onOpenAuth={openAuth} />}
        </Stack.Screen>
        <Stack.Screen name="Companies">
          {() => <CompaniesScreen showBack onOpenAuth={openAuth} />}
        </Stack.Screen>
        <Stack.Screen name="Services" component={ServicesScreen} />
        <Stack.Screen name="Financial" component={FinancialScreen} />
        <Stack.Screen name="Contact" component={ContactScreen} />
        <Stack.Screen name="EditSeekerProfile" component={EditSeekerProfileScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="SkillTest">
          {() => <SkillTestScreen showBack onOpenAuth={openAuth} />}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
};
