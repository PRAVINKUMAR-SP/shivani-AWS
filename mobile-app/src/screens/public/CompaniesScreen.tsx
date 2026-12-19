import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  Image,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Search, MapPin, Users, Star, Building2, X } from 'lucide-react-native';
import { apiClient } from '../../config/api';
import { CompanySummary } from '../../types/models';
import { useTheme } from '../../context/ThemeContext';
import { AppHeader } from '../../components/AppHeader';
import { EmptyState, PrimaryButton } from '../../components/FormPrimitives';
import { subscribeDataSync } from '../../utils/dataSync';
import { getInitials, resolveAssetUrl } from '../../utils/helpers';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export const CompaniesScreen: React.FC<{ onOpenAuth?: () => void; showBack?: boolean }> = ({
  onOpenAuth,
  showBack = false,
}) => {
  const { colors } = useTheme();
  const navigation = useNavigation<Nav>();
  const [companies, setCompanies] = useState<CompanySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const loadedOnceRef = useRef(false);

  const fetchCompanies = useCallback(async () => {
    try {
      const res = await apiClient.get<CompanySummary[]>('/api/public/employers');
      setCompanies(Array.isArray(res.data) ? res.data : []);
      loadedOnceRef.current = true;
    } catch {
      if (!loadedOnceRef.current) {
        setCompanies([]);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchCompanies();
    return subscribeDataSync(['jobs', 'profile', 'all'], () => {
      fetchCompanies();
    });
  }, [fetchCompanies]);

  useFocusEffect(
    useCallback(() => {
      if (loadedOnceRef.current) {
        fetchCompanies();
      }
    }, [fetchCompanies])
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return companies;
    }
    return companies.filter(
      (c) =>
        (c.companyName || '').toLowerCase().includes(q) ||
        (c.name || '').toLowerCase().includes(q) ||
        (c.location || '').toLowerCase().includes(q)
    );
  }, [companies, searchQuery]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Hiring Companies"
        showBack={showBack}
        onBack={() => navigation.goBack()}
        onPressSignIn={onOpenAuth}
      />

      <FlatList
        data={filtered}
        keyExtractor={(item, idx) => String(item.id ?? item.companyName ?? idx)}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchCompanies();
            }}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <Text style={[styles.heading, { color: colors.text }]}>
              Top Companies on <Text style={{ color: colors.primary }}>Shivani Tech</Text>
            </Text>
            <Text style={[styles.sub, { color: colors.textMuted }]}>
              Discover verified employers and open job opportunities.
            </Text>

            <View
              style={[
                styles.searchBar,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Search size={17} color={colors.textMuted} />
              <TextInput
                placeholder="Search companies or locations..."
                placeholderTextColor={colors.textMuted}
                value={searchQuery}
                onChangeText={setSearchQuery}
                returnKeyType="search"
                autoCapitalize="none"
                autoCorrect={false}
                style={[styles.searchInput, { color: colors.text }]}
              />
              {searchQuery ? (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <X size={16} color={colors.textMuted} />
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const title = item.companyName || item.name || 'Hiring Partner';
          const logoUri = resolveAssetUrl(item.profilePicUrl);
          return (
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.topRow}>
                <View
                  style={[
                    styles.avatar,
                    { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
                  ]}
                >
                  {logoUri ? (
                    <Image source={{ uri: logoUri }} style={styles.avatarImg} />
                  ) : (
                    <Text style={[styles.avatarText, { color: colors.primary }]}>
                      {getInitials(title)}
                    </Text>
                  )}
                </View>
                <View style={[styles.ratingPill, { backgroundColor: colors.warningSoft }]}>
                  <Star size={13} color={colors.warning} fill={colors.warning} />
                  <Text style={[styles.ratingText, { color: colors.warning }]}>4.5</Text>
                </View>
              </View>

              <Text style={[styles.companyTitle, { color: colors.text }]}>{title}</Text>
              <Text style={[styles.desc, { color: colors.textMuted }]} numberOfLines={3}>
                {item.companyDescription || 'A verified company hiring top talent on Shivani Technologies.'}
              </Text>

              <View style={styles.metaList}>
                <View style={styles.metaItem}>
                  <MapPin size={14} color={colors.textMuted} />
                  <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                    {item.location || 'Multiple Locations'}
                  </Text>
                </View>
                <View style={styles.metaItem}>
                  <Users size={14} color={colors.textMuted} />
                  <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                    100+ Employees
                  </Text>
                </View>
              </View>

              <PrimaryButton
                title="View Open Jobs"
                variant="secondary"
                compact
                onPress={() =>
                  navigation.navigate('CategoryJobs', {
                    slug: 'company',
                    title: `${title} Jobs`,
                    q: title,
                    location: '',
                  })
                }
              />
            </View>
          );
        }}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator size="large" color={colors.primary} style={styles.loaderPad} />
          ) : (
            <EmptyState
              icon={<Building2 size={28} color={colors.primary} />}
              title="No companies found"
              subtitle="No verified companies matched your search right now."
            />
          )
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 28 },
  headerBlock: { marginBottom: 14 },
  heading: { fontSize: 22, fontWeight: '800', marginBottom: 4 },
  sub: { fontSize: 13.5, marginBottom: 12 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    height: 42,
    paddingVertical: 0,
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarText: { fontSize: 18, fontWeight: '800' },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  ratingText: { fontSize: 12.5, fontWeight: '700' },
  companyTitle: { fontSize: 17, fontWeight: '700', marginBottom: 5, textTransform: 'capitalize' },
  desc: { fontSize: 13.5, lineHeight: 19, marginBottom: 12 },
  metaList: { gap: 6, marginBottom: 14 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 13, fontWeight: '500' },
  loaderPad: { paddingVertical: 40 },
});
