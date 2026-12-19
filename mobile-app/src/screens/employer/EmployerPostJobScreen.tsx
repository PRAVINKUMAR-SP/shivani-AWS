import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { apiClient } from '../../config/api';
import { Job } from '../../types/models';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AppHeader } from '../../components/AppHeader';
import { InputField, PrimaryButton, SelectPicker } from '../../components/FormPrimitives';
import { extractErrorMessage } from '../../utils/helpers';

const LOCATION_OPTIONS = [
  { value: 'Chennai', label: 'Chennai (Tamil Nadu)' },
  { value: 'Coimbatore', label: 'Coimbatore (Tamil Nadu)' },
  { value: 'Madurai', label: 'Madurai (Tamil Nadu)' },
  { value: 'Trichy', label: 'Trichy (Tamil Nadu)' },
  { value: 'Bangalore', label: 'Bangalore (IT Hub)' },
  { value: 'Hyderabad', label: 'Hyderabad (IT Hub)' },
  { value: 'Pune', label: 'Pune (IT Hub)' },
  { value: 'Mumbai', label: 'Mumbai (IT Hub)' },
  { value: 'Noida', label: 'Noida (IT Hub)' },
  { value: 'Gurgaon', label: 'Gurgaon (IT Hub)' },
  { value: 'Remote', label: 'Remote' },
];

export const EmployerPostJobScreen: React.FC<{
  editingJob: Job | null;
  onSaved: () => void;
  onCancelEdit: () => void;
}> = ({ editingJob, onSaved, onCancelEdit }) => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const toast = useToast();

  const [title, setTitle] = useState('');
  const [company, setCompany] = useState(user?.companyName || '');
  const [location, setLocation] = useState('Chennai');
  const [salaryAmount, setSalaryAmount] = useState('');
  const [salaryType, setSalaryType] = useState('LPA');
  const [type, setType] = useState('Full-time');
  const [tags, setTags] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingJob) {
      const parts = editingJob.salary ? editingJob.salary.split(' ') : [];
      setTitle(editingJob.title || '');
      setCompany(editingJob.company || user?.companyName || '');
      setLocation(editingJob.location || 'Chennai');
      setSalaryAmount(parts[0] || '');
      setSalaryType(parts[1] || 'LPA');
      setType(editingJob.type || 'Full-time');
      setTags(Array.isArray(editingJob.tags) ? editingJob.tags.join(', ') : '');
      setDescription(editingJob.description || '');
    } else {
      setTitle('');
      setCompany(user?.companyName || '');
      setLocation('Chennai');
      setSalaryAmount('');
      setSalaryType('LPA');
      setType('Full-time');
      setTags('');
      setDescription('');
    }
  }, [editingJob, user?.companyName]);

  const handleSubmit = async () => {
    if (!title.trim() || !company.trim() || !salaryAmount.trim()) {
      toast.error('Job title, company name, and salary amount are required.');
      return;
    }

    const payload = {
      title: title.trim(),
      company: company.trim(),
      location,
      salary: `${salaryAmount.trim()} ${salaryType}`,
      type,
      tags: tags
        ? tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : [],
      description: description.trim(),
    };

    setSubmitting(true);
    try {
      if (editingJob?.id) {
        await apiClient.put(`/api/jobs/${editingJob.id}`, payload);
        toast.success('Job updated successfully!');
      } else {
        await apiClient.post('/api/jobs', payload);
        toast.success('Job published successfully!');
      }
      onSaved();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to publish job.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader title={editingJob ? 'Edit Job' : 'Post a Job'} />
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.heading, { color: colors.text }]}>
            {editingJob ? 'Edit Job Listing' : 'Create a New Job Listing'}
          </Text>

          <InputField
            label="Job Title *"
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. React Developer"
          />
          <InputField
            label="Company Name *"
            value={company}
            onChangeText={setCompany}
            placeholder="Your Company Name"
          />
          <SelectPicker
            label="Location"
            value={location}
            onChange={setLocation}
            options={LOCATION_OPTIONS}
          />

          <View style={styles.salaryRow}>
            <View style={styles.salaryAmtWrap}>
              <InputField
                label="Salary Amount *"
                value={salaryAmount}
                onChangeText={setSalaryAmount}
                placeholder="e.g. 5"
                keyboardType="numeric"
              />
            </View>
            <View style={styles.salaryTypeWrap}>
              <SelectPicker
                label="Unit"
                value={salaryType}
                onChange={setSalaryType}
                options={[
                  { value: 'LPA', label: 'LPA' },
                  { value: 'Monthly', label: 'Monthly' },
                ]}
              />
            </View>
          </View>

          <SelectPicker
            label="Job Type"
            value={type}
            onChange={setType}
            options={[
              { value: 'Full-time', label: 'Full-time' },
              { value: 'Part-time', label: 'Part-time' },
              { value: 'Contract', label: 'Contract' },
              { value: 'Internship', label: 'Internship' },
            ]}
          />

          <InputField
            label="Tags (comma separated)"
            value={tags}
            onChangeText={setTags}
            placeholder="React, Java, Full Stack"
          />

          <InputField
            label="Job Description"
            value={description}
            onChangeText={setDescription}
            placeholder="Key responsibilities, experience, and qualifications..."
            multiline
          />

          <View style={styles.btnStack}>
            <PrimaryButton
              title={editingJob ? 'Update Job' : 'Publish Job'}
              onPress={handleSubmit}
              loading={submitting}
            />
            {editingJob ? (
              <PrimaryButton title="Cancel Editing" variant="secondary" onPress={onCancelEdit} />
            ) : null}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  card: { borderRadius: 18, borderWidth: 1, padding: 16 },
  heading: { fontSize: 19, fontWeight: '800', marginBottom: 14 },
  salaryRow: { flexDirection: 'row', gap: 10 },
  salaryAmtWrap: { flex: 1.4 },
  salaryTypeWrap: { flex: 1 },
  btnStack: { gap: 10, marginTop: 6 },
});
