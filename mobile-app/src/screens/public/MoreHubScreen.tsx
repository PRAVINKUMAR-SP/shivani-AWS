import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Linking, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Building2,
  Wrench,
  IndianRupee,
  PhoneCall,
  Award,
  Globe,
  LogOut,
  LogIn,
  ChevronRight,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { AppHeader } from '../../components/AppHeader';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export const MoreHubScreen: React.FC<{ onOpenAuth: (role?: 'SEEKER' | 'EMPLOYER') => void }> = ({
  onOpenAuth,
}) => {
  const { colors } = useTheme();
  const { user, logout } = useAuth();
  const navigation = useNavigation<Nav>();

  const links = [
    {
      title: 'Hiring Companies',
      sub: 'Browse verified employers hiring now',
      Icon: Building2,
      onPress: () => navigation.navigate('Companies'),
    },
    {
      title: 'Career & IT Services',
      sub: 'Interview prep, certifications & GST support',
      Icon: Wrench,
      onPress: () => navigation.navigate('Services'),
    },
    {
      title: 'Skill Assessments',
      sub: 'Take 20-question technical tests',
      Icon: Award,
      onPress: () => navigation.navigate('SkillTest'),
    },
    {
      title: 'Financial & Payroll Solutions',
      sub: 'Automated payroll & expense management',
      Icon: IndianRupee,
      onPress: () => navigation.navigate('Financial'),
    },
    {
      title: 'Contact Us',
      sub: 'Chennai office, phone & direct inquiry form',
      Icon: PhoneCall,
      onPress: () => navigation.navigate('Contact'),
    },
    {
      title: 'Open Web Portal',
      sub: 'https://shivanitech.in',
      Icon: Globe,
      onPress: () => Linking.openURL('https://shivanitech.in').catch(() => {}),
    },
  ];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader title="Explore & More" onPressSignIn={!user ? () => onOpenAuth() : undefined} />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Directory Links */}
        <View
          style={[
            styles.listCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {links.map(({ title, sub, Icon, onPress }, idx) => (
            <TouchableOpacity
              key={title}
              activeOpacity={0.75}
              onPress={onPress}
              style={[
                styles.linkRow,
                idx < links.length - 1
                  ? { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle }
                  : null,
              ]}
            >
              <View style={[styles.iconCircle, { backgroundColor: colors.surfaceAlt }]}>
                <Icon size={18} color={colors.primary} />
              </View>
              <View style={styles.itemBody}>
                <Text style={[styles.itemTitle, { color: colors.text }]}>{title}</Text>
                <Text style={[styles.itemSub, { color: colors.textMuted }]}>{sub}</Text>
              </View>
              <ChevronRight size={18} color={colors.textMuted} />
            </TouchableOpacity>
          ))}
        </View>

        {/* Auth Button */}
        {user ? (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => logout('manual')}
            style={[
              styles.authBtn,
              { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder },
            ]}
          >
            <LogOut size={18} color={colors.danger} />
            <Text style={[styles.authBtnText, { color: colors.danger }]}>Sign Out</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => onOpenAuth()}
            style={[
              styles.authBtn,
              { backgroundColor: colors.primary, borderColor: colors.primary },
            ]}
          >
            <LogIn size={18} color="#ffffff" />
            <Text style={[styles.authBtnText, { color: '#ffffff' }]}>Sign In / Register</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  listCard: { borderRadius: 18, borderWidth: 1, overflow: 'hidden', marginBottom: 18 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemBody: { flex: 1 },
  itemTitle: { fontSize: 15, fontWeight: '700' },
  itemSub: { fontSize: 12, marginTop: 1 },
  authBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
  },
  authBtnText: { fontSize: 15, fontWeight: '700' },
});
