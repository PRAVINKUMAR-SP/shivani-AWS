import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  DollarSign,
  PieChart,
  CreditCard,
  TrendingUp,
  Activity,
  ShieldCheck,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton } from '../../components/FormPrimitives';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export const FinancialScreen: React.FC = () => {
  const { colors } = useTheme();
  const navigation = useNavigation<Nav>();

  const features = [
    {
      title: 'Automated Payroll',
      description: 'Run payroll with a single click. Tax calculations, deductions, and direct deposits handled smoothly.',
      Icon: DollarSign,
    },
    {
      title: 'Benefits Administration',
      description: 'Manage health insurance, retirement plans, and custom perks through one unified portal.',
      Icon: PieChart,
    },
    {
      title: 'Expense Management',
      description: 'Allow employees to submit expenses easily and reimburse them seamlessly.',
      Icon: CreditCard,
    },
  ];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader title="Financial & Payroll" showBack onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={[styles.title, { color: colors.text }]}>
          Financial & Payroll Solutions
        </Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Streamline compensation processes with integrated payroll, benefits, and financial reporting tools.
        </Text>

        {features.map(({ title, description, Icon }) => (
          <View
            key={title}
            style={[styles.featureCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
              <Icon size={22} color={colors.primary} />
            </View>
            <View style={styles.featureText}>
              <Text style={[styles.featureTitle, { color: colors.text }]}>{title}</Text>
              <Text style={[styles.featureDesc, { color: colors.textMuted }]}>{description}</Text>
            </View>
          </View>
        ))}

        <View style={styles.statsGrid}>
          <View style={[styles.statTile, { backgroundColor: colors.primary, borderColor: colors.primary }]}>
            <TrendingUp size={24} color="#bfdbfe" />
            <Text style={styles.statWhiteVal}>$2.4M</Text>
            <Text style={styles.statWhiteSub}>Payroll Processed</Text>
          </View>
          <View style={[styles.statTile, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Activity size={24} color={colors.indigo} />
            <Text style={[styles.statVal, { color: colors.text }]}>99.9%</Text>
            <Text style={[styles.statSub, { color: colors.textMuted }]}>Uptime Reliability</Text>
          </View>
          <View style={[styles.statTile, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ShieldCheck size={24} color={colors.success} />
            <Text style={[styles.statVal, { color: colors.text }]}>SOC 2</Text>
            <Text style={[styles.statSub, { color: colors.textMuted }]}>Certified Security</Text>
          </View>
          <View style={[styles.statTile, { backgroundColor: '#0f172a', borderColor: '#1e293b' }]}>
            <View style={styles.onlineDot} />
            <Text style={styles.statWhiteVal}>All Systems</Text>
            <Text style={[styles.statWhiteSub, { color: '#94a3b8' }]}>Operational</Text>
          </View>
        </View>

        <PrimaryButton
          title="Schedule a Demo"
          onPress={() => navigation.navigate('Contact', { subject: 'Payroll Demo' })}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 28 },
  title: { fontSize: 23, fontWeight: '800', marginBottom: 6 },
  subtitle: { fontSize: 13.5, lineHeight: 20, marginBottom: 16 },
  featureCard: {
    flexDirection: 'row',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: { flex: 1 },
  featureTitle: { fontSize: 16, fontWeight: '700', marginBottom: 3 },
  featureDesc: { fontSize: 13, lineHeight: 18.5 },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 8,
    marginBottom: 18,
  },
  statTile: {
    width: '48.3%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  statWhiteVal: { color: '#ffffff', fontSize: 22, fontWeight: '800', marginTop: 10 },
  statWhiteSub: { color: '#dbeafe', fontSize: 12, fontWeight: '600', marginTop: 2 },
  statVal: { fontSize: 22, fontWeight: '800', marginTop: 10 },
  statSub: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  onlineDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#4ade80' },
});
