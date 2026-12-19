import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Linking,
  StyleSheet,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { MapPin, Mail, Phone, Send } from 'lucide-react-native';
import { apiClient } from '../../config/api';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AppHeader } from '../../components/AppHeader';
import { InputField, PrimaryButton } from '../../components/FormPrimitives';
import { extractErrorMessage } from '../../utils/helpers';
import { RootStackParamList } from '../../navigation/types';

type RouteType = RouteProp<RootStackParamList, 'Contact'>;

export const ContactScreen: React.FC = () => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const toast = useToast();
  const navigation = useNavigation();
  const route = useRoute<RouteType>();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState(route.params?.subject || '');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (route.params?.subject) {
      setSubject(route.params.subject);
    }
  }, [route.params?.subject]);

  const handleSubmit = async () => {
    if (!name.trim() || !email.trim() || !phone.trim() || !message.trim()) {
      toast.error('Please fill in your name, email, phone number, and message.');
      return;
    }
    setSubmitting(true);
    try {
      await apiClient.post('/api/contact', {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      toast.success('Inquiry sent! We will contact you shortly.');
      setSubject('');
      setMessage('');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to send inquiry.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader title="Contact Us" showBack onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <Text style={[styles.heading, { color: colors.text }]}>
          Get in <Text style={{ color: colors.indigo }}>Touch</Text>
        </Text>
        <Text style={[styles.sub, { color: colors.textMuted }]}>
          Have a question about our platform, hiring partnerships, or services? Our support team is ready to assist.
        </Text>

        {/* Contact Info Cards */}
        <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.infoRow}>
            <View style={[styles.infoIcon, { backgroundColor: colors.primarySoft }]}>
              <MapPin size={18} color={colors.primary} />
            </View>
            <View style={styles.infoBody}>
              <Text style={[styles.infoTitle, { color: colors.text }]}>Our Location</Text>
              <Text style={[styles.infoText, { color: colors.textMuted }]}>
                Shivani Technologies, old No.36, New No.109, Third Floor, No.3C MTH Road, DL Complex, Villivakkam, Chennai-600 049
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={() => Linking.openURL('mailto:Hr@shivanitech.in').catch(() => {})}
            style={styles.infoRow}
          >
            <View style={[styles.infoIcon, { backgroundColor: colors.primarySoft }]}>
              <Mail size={18} color={colors.primary} />
            </View>
            <View style={styles.infoBody}>
              <Text style={[styles.infoTitle, { color: colors.text }]}>Email Us</Text>
              <Text style={[styles.infoLink, { color: colors.primaryText }]}>Hr@shivanitech.in</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => Linking.openURL('tel:+919790704999').catch(() => {})}
            style={styles.infoRowNoMargin}
          >
            <View style={[styles.infoIcon, { backgroundColor: colors.primarySoft }]}>
              <Phone size={18} color={colors.primary} />
            </View>
            <View style={styles.infoBody}>
              <Text style={[styles.infoTitle, { color: colors.text }]}>Call Support</Text>
              <Text style={[styles.infoLink, { color: colors.primaryText }]}>+91 97907 04999</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Contact Form */}
        <View style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <InputField label="Your Name *" placeholder="Your Full Name" value={name} onChangeText={setName} />
          <InputField
            label="Email Address *"
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
          <InputField
            label="Phone Number *"
            placeholder="9876543210"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />
          <InputField
            label="Subject"
            placeholder="Business / Career Inquiry"
            value={subject}
            onChangeText={setSubject}
          />
          <InputField
            label="Message *"
            placeholder="Tell us about your requirements..."
            multiline
            value={message}
            onChangeText={setMessage}
          />
          <PrimaryButton
            title={submitting ? 'Sending...' : 'Send Message'}
            onPress={handleSubmit}
            loading={submitting}
            rightIcon={<Send size={16} color="#ffffff" />}
          />
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  heading: { fontSize: 25, fontWeight: '800', marginBottom: 6 },
  sub: { fontSize: 13.5, lineHeight: 20, marginBottom: 16 },
  infoCard: { borderRadius: 18, borderWidth: 1, padding: 16, marginBottom: 14 },
  infoRow: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  infoRowNoMargin: { flexDirection: 'row', gap: 12 },
  infoIcon: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  infoBody: { flex: 1 },
  infoTitle: { fontSize: 14, fontWeight: '700', marginBottom: 2 },
  infoText: { fontSize: 13, lineHeight: 18.5 },
  infoLink: { fontSize: 13.5, fontWeight: '700' },
  formCard: { borderRadius: 18, borderWidth: 1, padding: 16 },
});
