import React, { useContext, useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  Modal,
  Pressable,
  ScrollView,
  Linking,
  StyleSheet,
} from 'react-native';
import { NavigationContext } from '@react-navigation/native';
import {
  Bell,
  ArrowLeft,
  Menu,
  X,
  Home,
  Briefcase,
  Building2,
  Award,
  Wrench,
  IndianRupee,
  PhoneCall,
  FileText,
  Bookmark,
  User,
  Globe,
  LogOut,
  LogIn,
  ChevronRight,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { isSeekerAccessRole } from '../types/models';
import { getInitials } from '../utils/helpers';

interface AppHeaderProps {
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  unreadCount?: number;
  onPressNotifications?: () => void;
  onPressSignIn?: () => void;
  onPressMenu?: () => void;
}

interface DrawerLinkItem {
  label: string;
  Icon: React.ComponentType<{ size?: number; color?: string }>;
  onPress: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  title,
  showBack = false,
  onBack,
  unreadCount = 0,
  onPressNotifications,
  onPressSignIn,
  onPressMenu,
}) => {
  const { colors } = useTheme();
  const { user, logout } = useAuth();
  const insets = useSafeAreaInsets();
  const navigation = useContext(NavigationContext);
  const [menuOpen, setMenuOpen] = useState(false);

  const navigateSafe = (routeName: string, params?: Record<string, unknown>) => {
    setMenuOpen(false);
    if (!navigation) {
      return;
    }
    (navigation as unknown as { navigate: (name: string, p?: unknown) => void }).navigate(
      routeName,
      params
    );
  };

  const isSeeker = isSeekerAccessRole(user?.role);

  const primaryMenuLinks: DrawerLinkItem[] = isSeeker
    ? [
        { label: 'Home', Icon: Home, onPress: () => navigateSafe('MainTabs', { screen: 'Home' }) },
        {
          label: 'Explore Jobs',
          Icon: Briefcase,
          onPress: () =>
            navigateSafe('CategoryJobs', { slug: 'all', title: 'All Verified Jobs' }),
        },
        {
          label: 'Track Applications',
          Icon: FileText,
          onPress: () => navigateSafe('MainTabs', { screen: 'Track' }),
        },
        {
          label: 'Saved Jobs',
          Icon: Bookmark,
          onPress: () => navigateSafe('MainTabs', { screen: 'Saved' }),
        },
        {
          label: 'Skill Assessments',
          Icon: Award,
          onPress: () => navigateSafe('SkillTest'),
        },
        {
          label: 'My Profile',
          Icon: User,
          onPress: () => navigateSafe('MainTabs', { screen: 'Profile' }),
        },
        {
          label: 'Notifications',
          Icon: Bell,
          onPress: () => navigateSafe('Notifications'),
        },
      ]
    : [
        { label: 'Home', Icon: Home, onPress: () => navigateSafe('MainTabs', { screen: 'Home' }) },
        {
          label: 'Explore Jobs',
          Icon: Briefcase,
          onPress: () => navigateSafe('MainTabs', { screen: 'Jobs' }),
        },
        {
          label: 'Skill Assessments',
          Icon: Award,
          onPress: () => navigateSafe('MainTabs', { screen: 'Tests' }),
        },
      ];

  const portalMenuLinks: DrawerLinkItem[] = [
    {
      label: 'Hiring Companies',
      Icon: Building2,
      onPress: () => navigateSafe('Companies'),
    },
    {
      label: 'Career & IT Services',
      Icon: Wrench,
      onPress: () => navigateSafe('Services'),
    },
    {
      label: 'Financial & Payroll',
      Icon: IndianRupee,
      onPress: () => navigateSafe('Financial'),
    },
    {
      label: 'Contact Support',
      Icon: PhoneCall,
      onPress: () => navigateSafe('Contact'),
    },
    {
      label: 'Open Web Portal',
      Icon: Globe,
      onPress: () => {
        setMenuOpen(false);
        Linking.openURL('https://shivanitech.in').catch(() => {});
      },
    },
  ];

  const isBackMode = Boolean(showBack && onBack);
  const sideSlotWidth = !user && onPressSignIn ? 78 : 44;

  const handleLeftMenuPress = () => {
    if (onPressMenu) {
      onPressMenu();
      return;
    }
    setMenuOpen(true);
  };

  return (
    <>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + 8,
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        {isBackMode ? (
          <>
            <View style={styles.backLeftRow}>
              <TouchableOpacity
                onPress={onBack}
                accessibilityLabel="Go back"
                style={[styles.iconBtn, { backgroundColor: colors.surfaceAlt }]}
              >
                <ArrowLeft size={20} color={colors.text} />
              </TouchableOpacity>
              {title ? (
                <Text style={[styles.pageTitle, { color: colors.text }]} numberOfLines={1}>
                  {title}
                </Text>
              ) : null}
            </View>

            <View style={styles.rightRow}>
              {isSeeker && onPressNotifications ? (
                <TouchableOpacity
                  onPress={onPressNotifications}
                  accessibilityLabel="Notifications"
                  style={[styles.iconBtn, { backgroundColor: colors.surfaceAlt }]}
                >
                  <Bell size={19} color={colors.textSecondary} />
                  {unreadCount > 0 ? (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
              ) : null}

              {!user && onPressSignIn ? (
                <TouchableOpacity
                  onPress={onPressSignIn}
                  style={[styles.signInPill, { backgroundColor: colors.primary }]}
                >
                  <Text style={styles.signInText}>Sign in</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </>
        ) : (
          <>
            <View style={[styles.sideSlotLeft, { width: sideSlotWidth }]}>
              <TouchableOpacity
                onPress={handleLeftMenuPress}
                accessibilityLabel="Open menu"
                accessibilityRole="button"
                style={[styles.iconBtn, { backgroundColor: colors.surfaceAlt }]}
              >
                <Menu size={20} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.centerBrandWrap}>
              <Image source={require('../assets/logo.png')} style={styles.logo} />
              <Text style={styles.brandText} numberOfLines={1}>
                {title || 'SHIVANI TECH'}
              </Text>
            </View>

            <View style={[styles.sideSlotRight, { width: sideSlotWidth }]}>
              {isSeeker && onPressNotifications ? (
                <TouchableOpacity
                  onPress={onPressNotifications}
                  accessibilityLabel="Notifications"
                  style={[styles.iconBtn, { backgroundColor: colors.surfaceAlt }]}
                >
                  <Bell size={19} color={colors.textSecondary} />
                  {unreadCount > 0 ? (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
              ) : null}

              {!user && onPressSignIn ? (
                <TouchableOpacity
                  onPress={onPressSignIn}
                  style={[styles.signInPill, { backgroundColor: colors.primary }]}
                >
                  <Text style={styles.signInText}>Sign in</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </>
        )}
      </View>

      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.drawerPanel,
              {
                backgroundColor: colors.surface,
                borderRightColor: colors.border,
                paddingTop: insets.top + 12,
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}
          >
            {/* Drawer Header */}
            <View style={[styles.drawerHeader, { borderBottomColor: colors.borderSubtle }]}>
              <View style={styles.drawerBrandRow}>
                <Image source={require('../assets/logo.png')} style={styles.drawerLogo} />
                <Text style={styles.drawerBrandText}>SHIVANI TECH</Text>
              </View>
              <TouchableOpacity
                onPress={() => setMenuOpen(false)}
                accessibilityLabel="Close menu"
                style={[styles.closeBtn, { backgroundColor: colors.surfaceAlt }]}
              >
                <X size={18} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.drawerScroll}
            >
              {user ? (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => navigateSafe('MainTabs', { screen: 'Profile' })}
                  style={[
                    styles.userCard,
                    { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                  ]}
                >
                  <View style={[styles.userAvatar, { backgroundColor: colors.primary }]}>
                    <Text style={styles.userAvatarText}>
                      {getInitials(user.name || user.email)}
                    </Text>
                  </View>
                  <View style={styles.userCardInfo}>
                    <Text style={[styles.userCardName, { color: colors.text }]} numberOfLines={1}>
                      {user.name || user.email}
                    </Text>
                    <Text style={[styles.userCardRole, { color: colors.primaryText }]}>
                      {user.role === 'ADMIN' ? 'Admin (Seeker Portal)' : 'Job Seeker'}
                    </Text>
                  </View>
                </TouchableOpacity>
              ) : null}

              <View style={styles.drawerSection}>
                {primaryMenuLinks.map(({ label, Icon, onPress }) => (
                  <TouchableOpacity
                    key={label}
                    activeOpacity={0.75}
                    onPress={onPress}
                    style={styles.drawerItem}
                  >
                    <View style={[styles.drawerItemIcon, { backgroundColor: colors.surfaceAlt }]}>
                      <Icon size={17} color={colors.primary} />
                    </View>
                    <Text style={[styles.drawerItemText, { color: colors.text }]}>{label}</Text>
                    <ChevronRight size={15} color={colors.textMuted} />
                  </TouchableOpacity>
                ))}
              </View>

              <View style={[styles.drawerDivider, { borderTopColor: colors.borderSubtle }]}>
                <Text style={[styles.drawerEyebrow, { color: colors.textMuted }]}>
                  EXPLORE PORTAL
                </Text>
                {portalMenuLinks.map(({ label, Icon, onPress }) => (
                  <TouchableOpacity
                    key={label}
                    activeOpacity={0.75}
                    onPress={onPress}
                    style={styles.drawerItem}
                  >
                    <View style={[styles.drawerItemIcon, { backgroundColor: colors.surfaceAlt }]}>
                      <Icon size={17} color={colors.primary} />
                    </View>
                    <Text style={[styles.drawerItemText, { color: colors.text }]}>{label}</Text>
                    <ChevronRight size={15} color={colors.textMuted} />
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            {/* Drawer Footer */}
            <View style={[styles.drawerFooter, { borderTopColor: colors.borderSubtle }]}>
              {user ? (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                    setMenuOpen(false);
                    logout('manual');
                  }}
                  style={[
                    styles.drawerAuthBtn,
                    { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder },
                  ]}
                >
                  <LogOut size={17} color={colors.danger} />
                  <Text style={[styles.drawerAuthText, { color: colors.danger }]}>Sign Out</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                    setMenuOpen(false);
                    if (onPressSignIn) {
                      onPressSignIn();
                    } else {
                      navigateSafe('Login');
                    }
                  }}
                  style={[
                    styles.drawerAuthBtn,
                    { backgroundColor: colors.primary, borderColor: colors.primary },
                  ]}
                >
                  <LogIn size={17} color="#ffffff" />
                  <Text style={styles.drawerSignInText}>Sign In / Register</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
          <Pressable
            accessibilityLabel="Dismiss menu"
            style={styles.backdropDismiss}
            onPress={() => setMenuOpen(false)}
          />
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    elevation: 2,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  backLeftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  sideSlotLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  centerBrandWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 4,
  },
  sideSlotRight: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  logo: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  brandText: {
    fontSize: 15.5,
    fontWeight: '800',
    letterSpacing: -0.3,
    color: '#1e3a8a',
    flexShrink: 1,
  },
  pageTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    flex: 1,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 8,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 9.5,
    fontWeight: '800',
  },
  signInPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  signInText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
  },
  backdropDismiss: {
    flex: 1,
  },
  drawerPanel: {
    width: '78%',
    maxWidth: 300,
    height: '100%',
    borderRightWidth: 1,
    paddingHorizontal: 14,
    elevation: 10,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    marginBottom: 10,
  },
  drawerBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  drawerLogo: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  drawerBrandText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1e3a8a',
    letterSpacing: -0.2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerScroll: {
    paddingBottom: 12,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  userAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  userCardInfo: {
    flex: 1,
  },
  userCardName: {
    fontSize: 14,
    fontWeight: '700',
  },
  userCardRole: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 1,
  },
  drawerSection: {
    gap: 2,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 10,
  },
  drawerItemIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerItemText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  drawerDivider: {
    borderTopWidth: 1,
    marginTop: 10,
    paddingTop: 10,
    gap: 2,
  },
  drawerEyebrow: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    paddingHorizontal: 6,
    marginBottom: 4,
  },
  drawerFooter: {
    borderTopWidth: 1,
    paddingTop: 12,
  },
  drawerAuthBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
  },
  drawerAuthText: {
    fontSize: 14,
    fontWeight: '700',
  },
  drawerSignInText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
