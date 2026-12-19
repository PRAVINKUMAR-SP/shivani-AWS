import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { MapPin, Briefcase, Clock, Bookmark, Check } from 'lucide-react-native';
import { Job } from '../types/models';
import { useTheme } from '../context/ThemeContext';
import { getStatusStyle } from '../theme/colors';
import { formatPostedDate, formatSalaryDisplay, getInitials, resolveAssetUrl } from '../utils/helpers';

interface JobCardProps {
  job: Job;
  onPress: (jobId: number) => void;
  isSaved?: boolean;
  onToggleSave?: (jobId: number) => void;
  applied?: boolean;
  appStatus?: string;
  onApply?: (jobId: number) => void;
}

export const JobCard: React.FC<JobCardProps> = ({
  job,
  onPress,
  isSaved = false,
  onToggleSave,
  applied = false,
  appStatus,
  onApply,
}) => {
  const { colors } = useTheme();
  const logoUri = resolveAssetUrl(job.employer?.profilePicUrl);
  const cleanTags = Array.isArray(job.tags) ? job.tags.filter(Boolean) : [];
  const visibleTags = cleanTags.slice(0, 3);
  const extraCount = Math.max(0, cleanTags.length - 3);
  const statusPalette = getStatusStyle(appStatus, colors);

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {/* Header: Logo, Title, Company, Bookmark */}
      <View style={styles.headerRow}>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => onPress(job.id)}
          style={styles.titleBlock}
        >
          <View
            style={[
              styles.logoBox,
              { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
            ]}
          >
            {logoUri ? (
              <Image source={{ uri: logoUri }} style={styles.logoImg} />
            ) : (
              <Text style={[styles.logoText, { color: colors.textSecondary }]}>
                {getInitials(job.company || 'C')}
              </Text>
            )}
          </View>
          <View style={styles.titleCol}>
            <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
              {job.title}
            </Text>
            <Text style={[styles.company, { color: colors.textMuted }]} numberOfLines={1}>
              {job.company || 'Hiring Partner'}
            </Text>
          </View>
        </TouchableOpacity>

        {onToggleSave ? (
          <TouchableOpacity
            onPress={() => onToggleSave(job.id)}
            accessibilityLabel={isSaved ? 'Remove bookmark' : 'Save job'}
            style={[
              styles.bookmarkBtn,
              {
                backgroundColor: isSaved ? colors.primarySoft : colors.surface,
                borderColor: isSaved ? colors.primaryBorder : colors.border,
              },
            ]}
          >
            <Bookmark
              size={18}
              color={isSaved ? colors.primary : colors.textMuted}
              fill={isSaved ? colors.primary : 'none'}
            />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Classic Key Facts Panel (matching shivanitech.in JobCard) */}
      <View
        style={[
          styles.factsBox,
          { backgroundColor: colors.cardMuted, borderColor: colors.borderSubtle },
        ]}
      >
        <View style={styles.factsGrid}>
          <View style={styles.factCol}>
            <Text style={[styles.factLabel, { color: colors.textMuted }]}>LOCATION</Text>
            <View style={styles.factValueRow}>
              <MapPin size={13} color={colors.textMuted} />
              <Text style={[styles.factValue, { color: colors.textSecondary }]} numberOfLines={1}>
                {job.location || 'Flexible'}
              </Text>
            </View>
          </View>

          <View style={styles.factCol}>
            <Text style={[styles.factLabel, { color: colors.textMuted }]}>COMPENSATION</Text>
            <Text style={[styles.salaryValue, { color: colors.text }]} numberOfLines={1}>
              {formatSalaryDisplay(job.salary)}
            </Text>
          </View>
        </View>

        <View style={[styles.factsFooter, { borderTopColor: colors.borderSubtle }]}>
          <View style={styles.factValueRow}>
            <Briefcase size={13} color={colors.textMuted} />
            <Text style={[styles.typeText, { color: colors.textSecondary }]}>
              {job.type || 'Full-time'}
            </Text>
          </View>
          <View style={styles.factValueRow}>
            <Clock size={12} color={colors.textMuted} />
            <Text style={[styles.timeText, { color: colors.textMuted }]}>
              {formatPostedDate(job.postedAt)}
            </Text>
          </View>
        </View>
      </View>

      {/* Optional Summary Excerpt */}
      {job.description && job.description.trim().length > 0 ? (
        <Text style={[styles.description, { color: colors.textMuted }]} numberOfLines={2}>
          {job.description.trim()}
        </Text>
      ) : null}

      {/* Compact Skills Strip */}
      {visibleTags.length > 0 ? (
        <View style={styles.tagsRow}>
          {visibleTags.map((tag, idx) => (
            <View
              key={`${tag}-${idx}`}
              style={[styles.tagChip, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <Text style={[styles.tagText, { color: colors.textSecondary }]} numberOfLines={1}>
                {tag}
              </Text>
            </View>
          ))}
          {extraCount > 0 ? (
            <View style={[styles.tagChip, { backgroundColor: colors.surfaceAlt, borderColor: colors.borderSubtle }]}>
              <Text style={[styles.extraTagText, { color: colors.textMuted }]}>
                +{extraCount} more
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Single Website-Blue Apply Button */}
      <View style={[styles.footerBorder, { borderTopColor: colors.borderSubtle }]}>
        {applied ? (
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: statusPalette.bg, borderColor: statusPalette.border },
            ]}
          >
            {appStatus && appStatus !== 'PENDING' && appStatus !== 'REJECTED' ? (
              <Check size={15} color={statusPalette.text} />
            ) : null}
            <Text style={[styles.statusBadgeText, { color: statusPalette.text }]}>
              {appStatus || 'Applied'}
            </Text>
          </View>
        ) : (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => (onApply ? onApply(job.id) : onPress(job.id))}
            style={[styles.applyBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.applyBtnText}>Apply Now</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  titleBlock: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
    gap: 12,
  },
  logoBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  logoText: {
    fontSize: 15,
    fontWeight: '800',
  },
  titleCol: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 21,
  },
  company: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 2,
    textTransform: 'capitalize',
  },
  bookmarkBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  factsBox: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  factsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  factCol: {
    flex: 1,
  },
  factLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 3,
  },
  factValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  factValue: {
    fontSize: 12.5,
    fontWeight: '500',
    textTransform: 'capitalize',
    flexShrink: 1,
  },
  salaryValue: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  factsFooter: {
    borderTopWidth: 1,
    paddingTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  typeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  timeText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  description: {
    fontSize: 13,
    lineHeight: 18.5,
    marginBottom: 10,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  tagChip: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
    maxWidth: 145,
  },
  tagText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  extraTagText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  footerBorder: {
    borderTopWidth: 1,
    paddingTop: 12,
  },
  applyBtn: {
    minHeight: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  statusBadge: {
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  statusBadgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
