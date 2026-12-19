import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Users, Award, BookOpen, FileText, ArrowRight } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton } from '../../components/FormPrimitives';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export const ServicesScreen: React.FC = () => {
  const { colors } = useTheme();
  const navigation = useNavigation<Nav>();

  const services = [
    {
      title: 'Interview Preparation',
      description: 'Practice with AI and expert coaches to nail your next technical or HR interview.',
      Icon: Users,
      accent: colors.success,
      bg: colors.successSoft,
      price: 'Free',
      actionText: 'Book a Coach',
      onPress: () => navigation.navigate('Contact', { subject: 'Interview Preparation' }),
    },
    {
      title: 'Skill Certifications',
      description: 'Earn verified assessment credentials to prove your skills and stand out to top employers.',
      Icon: Award,
      accent: colors.purple,
      bg: colors.purpleSoft,
      price: 'Free',
      actionText: 'Explore Courses',
      onPress: () => navigation.navigate('Contact', { subject: 'Skill Certifications' }),
    },
    {
      title: 'Career Counseling',
      description: 'Get personalized 1-on-1 career advice from industry veterans and hiring specialists.',
      Icon: BookOpen,
      accent: colors.warning,
      bg: colors.warningSoft,
      price: 'Free',
      actionText: 'Find a Mentor',
      onPress: () => navigation.navigate('Contact', { subject: 'Career Counseling' }),
    },
    {
      title: 'Skill Assessments',
      description: 'Take 20-question domain assessments in Frontend, Backend, Java, Python, React & MERN.',
      Icon: FileText,
      accent: colors.indigo,
      bg: colors.primarySoft,
      price: 'Free',
      actionText: 'Take a Test',
      onPress: () => navigation.navigate('SkillTest'),
    },
    {
      title: 'GST REGISTRATION',
      description: 'Professional assistance for your business GST registration quickly and effortlessly.',
      Icon: FileText,
      accent: colors.primary,
      bg: colors.primarySoft,
      price: 'Free',
      actionText: 'Register Now',
      onPress: () => navigation.navigate('Contact', { subject: 'GST REGISTRATION' }),
    },
  ];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader title="Career & IT Services" showBack onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={[styles.title, { color: colors.text }]}>
          Career & IT Services by <Text style={{ color: colors.primary }}>Shivani Technologies</Text>
        </Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Empowering professionals and enterprises with interview coaching, skill assessments, and business solutions.
        </Text>

        {services.map(({ title, description, Icon, accent, bg, price, actionText, onPress }) => (
          <View
            key={title}
            style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={[styles.iconBox, { backgroundColor: bg }]}>
              <Icon size={24} color={accent} />
            </View>
            <Text style={[styles.cardTitle, { color: colors.text }]}>{title}</Text>
            <Text style={[styles.cardDesc, { color: colors.textMuted }]}>{description}</Text>

            <View style={[styles.footerRow, { borderTopColor: colors.borderSubtle }]}>
              <Text style={[styles.price, { color: colors.text }]}>{price}</Text>
              <PrimaryButton
                title={actionText}
                compact
                onPress={onPress}
                rightIcon={<ArrowRight size={15} color="#ffffff" />}
              />
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 28 },
  title: { fontSize: 23, fontWeight: '800', marginBottom: 6 },
  subtitle: { fontSize: 13.5, lineHeight: 20, marginBottom: 16 },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, marginBottom: 12 },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  cardTitle: { fontSize: 17, fontWeight: '700', marginBottom: 5 },
  cardDesc: { fontSize: 13.5, lineHeight: 20, marginBottom: 14 },
  footerRow: {
    borderTopWidth: 1,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  price: { fontSize: 15, fontWeight: '800' },
});
