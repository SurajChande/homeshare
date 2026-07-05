import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '@/components/EmptyState';
import { ListingCard } from '@/components/ListingCard';
import { ListingCardSkeleton } from '@/components/LoadingSkeleton';
import { SearchBar } from '@/components/SearchBar';
import { FLOATING_TAB_BAR_HEIGHT } from '@/components/FloatingTabBar';
import { fetchListings } from '@/lib/api/listings';
import { getCategoryById } from '@/lib/marketplace-categories';
import type { Listing } from '@/lib/types';
import { useTheme } from '@/lib/useTheme';

type IoniconName = keyof typeof Ionicons.glyphMap;

function useDebounce<T>(value: T, delay: number): T {
  const [d, setD] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setD(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return d;
}

export default function CategoryListingsScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const navigation = useNavigation();
  const { colors } = useTheme();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 400);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const category = useMemo(() => getCategoryById(slug ?? ''), [slug]);

  useEffect(() => {
    if (category) {
      navigation.setOptions({ title: category.name });
    }
  }, [category, navigation]);

  const load = useCallback(async () => {
    if (!category) return;
    try {
      const data = await fetchListings({
        category: category.name,
        search: debouncedSearch || undefined,
      });
      setListings(data);
    } catch {
      setListings([]);
    }
  }, [category, debouncedSearch]);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const ListHeader = useMemo(
    () => (
      <View style={styles.header}>
        {category && (
          <View style={styles.categoryBadge}>
            <View style={[styles.iconCircle, { backgroundColor: `${category.color}22` }]}>
              <Ionicons name={category.icon as IoniconName} size={20} color={category.color} />
            </View>
            <Text style={[styles.categoryName, { color: colors.text }]}>{category.name}</Text>
          </View>
        )}
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder={`Search in ${category?.name ?? 'category'}…`}
          style={styles.searchBar}
        />
      </View>
    ),
    [category, search, colors]
  );

  const listEmpty = useMemo(
    () =>
      loading ? (
        <View style={styles.skeletons}>
          {[0, 1, 2].map((i) => <ListingCardSkeleton key={i} />)}
        </View>
      ) : (
        <EmptyState
          title={`No listings in ${category?.name ?? 'this category'}`}
          message="Be the first to share something here!"
          icon="storefront-outline"
        />
      ),
    [loading, category]
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['bottom']}>
      <FlatList
        data={listings}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ListingCard listing={item} />}
        contentContainerStyle={[styles.list, { paddingBottom: FLOATING_TAB_BAR_HEIGHT + 32 }]}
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
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 12,
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryName: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  searchBar: {
    marginHorizontal: 0,
  },
  list: {
    paddingHorizontal: 16,
    flexGrow: 1,
  },
  skeletons: { gap: 0 },
});
