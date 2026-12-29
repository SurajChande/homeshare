import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '@/components/EmptyState';
import { ListingCard } from '@/components/ListingCard';
import { ListingCardSkeleton } from '@/components/LoadingSkeleton';
import { SearchBar } from '@/components/SearchBar';
import { PillButton } from '@/components/PillButton';
import { FLOATING_TAB_BAR_HEIGHT } from '@/components/FloatingTabBar';
import { fetchListings } from '@/lib/api/listings';
import { MARKETPLACE_CATEGORIES } from '@/lib/marketplace-categories';
import type { Listing, ListingFilters } from '@/lib/types';
import { useTheme } from '@/lib/useTheme';

const PAGE_SIZE = 6;

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function BrowseTab() {
  const { colors } = useTheme();
  const router = useRouter();
  const [filters, setFilters] = useState<ListingFilters>({});
  const debouncedFilters = useDebounce(filters, 400);
  const [listings, setListings] = useState<Listing[]>([]);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await fetchListings(debouncedFilters);
      setListings(data);
      setVisibleCount(PAGE_SIZE);
    } catch {
      setListings([]);
    }
  }, [debouncedFilters]);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  const visibleListings = useMemo(
    () => listings.slice(0, visibleCount),
    [listings, visibleCount]
  );

  const header = (
    <View style={styles.header}>
      <View style={styles.quickLinks}>
        <Pressable
          onPress={() => router.push('/marketplace/favorites')}
          style={[styles.quickLink, { backgroundColor: colors.dangerMuted, borderColor: colors.danger + '30' }]}
        >
          <Ionicons name="heart" size={16} color={colors.danger} />
          <Text style={[styles.quickLinkText, { color: colors.danger }]}>Favorites</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push('/marketplace/watchlist')}
          style={[styles.quickLink, { backgroundColor: colors.accentMuted, borderColor: colors.accent + '30' }]}
        >
          <Ionicons name="eye" size={16} color={colors.accentDark} />
          <Text style={[styles.quickLinkText, { color: colors.accentDark }]}>Watchlist</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push('/marketplace/categories')}
          style={[styles.quickLink, { backgroundColor: colors.primaryMuted, borderColor: colors.primary + '30' }]}
        >
          <Ionicons name="grid" size={16} color={colors.primary} />
          <Text style={[styles.quickLinkText, { color: colors.primary }]}>Categories</Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {[{ id: 'all', name: 'All' }, ...MARKETPLACE_CATEGORIES].map((item) => (
          <PillButton
            key={item.id}
            label={item.name}
            active={item.id === 'all' ? !filters.category : filters.category === item.name}
            onPress={() =>
              setFilters((current) => ({
                ...current,
                category: item.id === 'all' ? null : item.name,
              }))
            }
          />
        ))}
      </ScrollView>

      <SearchBar
        value={filters.search ?? ''}
        onChangeText={(search) => setFilters((current) => ({ ...current, search }))}
        placeholder="Search listings..."
        style={styles.search}
      />
    </View>
  );

  return (
    <FlatList
      data={visibleListings}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <ListingCard listing={item} />}
      ListHeaderComponent={header}
      ListEmptyComponent={
        loading ? (
          <View>
            {[0, 1, 2].map((i) => (
              <ListingCardSkeleton key={i} />
            ))}
          </View>
        ) : (
          <EmptyState
            title="No listings found"
            message="Try adjusting your filters, or be the first to share something!"
            icon="search"
          />
        )
      }
      contentContainerStyle={[styles.list, { paddingBottom: FLOATING_TAB_BAR_HEIGHT + 32 }]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={colors.primary}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
        />
      }
      onEndReached={() => {
        if (visibleCount < listings.length) {
          setVisibleCount((count) => count + PAGE_SIZE);
        }
      }}
      onEndReachedThreshold={0.4}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 16, flexGrow: 1 },
  header: { gap: 12, paddingBottom: 8 },
  quickLinks: { flexDirection: 'row', gap: 8 },
  quickLink: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 12,
  },
  quickLinkText: { fontSize: 12, fontWeight: '700' },
  chips: { gap: 8, paddingRight: 8 },
  search: { marginTop: 4 },
});
