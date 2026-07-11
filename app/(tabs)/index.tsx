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
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '@/components/EmptyState';
import { ListingCard } from '@/components/ListingCard';
import { ListingCardSkeleton } from '@/components/LoadingSkeleton';
import { SearchFilters } from '@/components/SearchFilters';
import { FLOATING_TAB_BAR_HEIGHT } from '@/components/FloatingTabBar';
import { useAuth } from '@/context/AuthContext';
import { fetchListings } from '@/lib/api/listings';
import { MARKETPLACE_CATEGORIES } from '@/lib/marketplace-categories';
import type { Listing, ListingFilters as Filters, MarketplaceCategory } from '@/lib/types';
import { useTheme } from '@/lib/useTheme';

type IoniconName = keyof typeof Ionicons.glyphMap;

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

// Horizontal scrollable mini category chips for the browse screen
function CategoryQuickScroll({
  onSelectCategory,
  onViewAll,
}: {
  onSelectCategory: (cat: MarketplaceCategory) => void;
  onViewAll: () => void;
}) {
  const { colors, radius } = useTheme();
  return (
    <View style={styles.categorySection}>
      <View style={styles.sectionRow}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Browse by Category</Text>
        <Pressable onPress={onViewAll} hitSlop={8}>
          <Text style={[styles.seeAll, { color: colors.primary }]}>See all</Text>
        </Pressable>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryScrollContent}
      >
        {MARKETPLACE_CATEGORIES.map((cat) => (
          <Pressable
            key={cat.id}
            onPress={() => onSelectCategory(cat)}
            style={({ pressed }) => [
              styles.catChip,
              {
                backgroundColor: pressed ? `${cat.color}30` : `${cat.color}18`,
                borderColor: `${cat.color}50`,
                borderRadius: radius.full,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel={cat.name}
          >
            <Ionicons name={cat.icon as IoniconName} size={15} color={cat.color} />
            <Text style={[styles.catChipText, { color: cat.color }]}>{cat.name}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

export default function BrowseScreen() {
  const { profile } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();
  const [filters, setFilters] = useState<Filters>({});
  const debouncedFilters = useDebounce(filters, 400);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await fetchListings(debouncedFilters);
      setListings(data);
    } catch {
      setListings([]);
    }
  }, [debouncedFilters]);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleCategorySelect = useCallback((cat: MarketplaceCategory) => {
    router.push(`/marketplace/category/${cat.id}`);
  }, [router]);

  const handleViewAllCategories = useCallback(() => {
    router.push('/marketplace/categories');
  }, [router]);

  const greeting = getGreeting();
  const name = profile?.display_name?.split(' ')[0];

  const showCategorySection = !filters.category && !filters.search;

  const ListHeader = useMemo(
    () => (
      <View style={styles.header}>
        <View style={styles.greeting}>
          <Text style={[styles.greetingText, { color: colors.textSecondary }]}>{greeting}</Text>
          <Text style={[styles.greetingName, { color: colors.text }]}>
            {name ? `${name} 👋` : 'Welcome'}
          </Text>
        </View>

        {/* Quick links row */}
        <View style={styles.quickLinks}>
          <Pressable
            onPress={() => router.push('/marketplace/favorites')}
            style={[styles.quickLink, { backgroundColor: colors.dangerMuted, borderColor: colors.danger + '30', borderRadius: 12 }]}
          >
            <Ionicons name="heart" size={16} color={colors.danger} />
            <Text style={[styles.quickLinkText, { color: colors.danger }]}>Favorites</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/marketplace/watchlist')}
            style={[styles.quickLink, { backgroundColor: colors.accentMuted, borderColor: colors.accent + '30', borderRadius: 12 }]}
          >
            <Ionicons name="eye" size={16} color={colors.accentDark} />
            <Text style={[styles.quickLinkText, { color: colors.accentDark }]}>Watchlist</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/marketplace/categories')}
            style={[styles.quickLink, { backgroundColor: colors.primaryMuted, borderColor: colors.primary + '30', borderRadius: 12 }]}
          >
            <Ionicons name="grid" size={16} color={colors.primary} />
            <Text style={[styles.quickLinkText, { color: colors.primary }]}>Categories</Text>
          </Pressable>
        </View>

        {showCategorySection && (
          <CategoryQuickScroll
            onSelectCategory={handleCategorySelect}
            onViewAll={handleViewAllCategories}
          />
        )}

        <SearchFilters filters={filters} onChange={setFilters} />

        <Text style={[styles.listingsLabel, { color: colors.textSecondary }]}>
          {filters.category ? `${filters.category} listings` : 'Recent listings'}
        </Text>
      </View>
    ),
    [greeting, name, colors, filters, showCategorySection, handleCategorySelect, handleViewAllCategories, router]
  );

  const listEmpty = useMemo(
    () =>
      loading ? (
        <View style={styles.skeletons}>
          {[0, 1, 2].map((i) => <ListingCardSkeleton key={i} />)}
        </View>
      ) : (
        <EmptyState
          title="No listings found"
          message="Try adjusting your filters, or be the first to share something!"
          icon="search"
        />
      ),
    [loading]
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <FlatList
        data={listings}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ListingCard listing={item} />}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: FLOATING_TAB_BAR_HEIGHT + 32 },
        ]}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={listEmpty}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    marginBottom: 8,
  },
  greeting: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    gap: 2,
  },
  greetingText: {
    fontSize: 15,
    fontWeight: '500',
  },
  greetingName: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  quickLinks: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 4,
  },
  quickLink: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderWidth: 1,
  },
  quickLinkText: {
    fontSize: 12,
    fontWeight: '700',
  },
  categorySection: {
    marginTop: 16,
    marginBottom: 4,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  seeAll: {
    fontSize: 14,
    fontWeight: '600',
  },
  categoryScrollContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
  },
  catChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  listingsLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: 20,
    marginTop: 16,
    marginBottom: 4,
  },
  list: {
    paddingHorizontal: 16,
    flexGrow: 1,
  },
  skeletons: {
    gap: 0,
  },
});
