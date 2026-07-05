import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link } from 'expo-router';
import { Image } from 'react-native';
import { Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '@/components/EmptyState';
import { FavoriteButton } from '@/components/FavoriteButton';
import { Skeleton } from '@/components/LoadingSkeleton';
import { useFavorites } from '@/hooks/useFavorites';
import { listingImageUrl } from '@/lib/api/listings';
import { resolveCategory } from '@/lib/marketplace-categories';
import type { Favorite } from '@/lib/types';
import { formatCents } from '@/lib/utils';
import { useTheme } from '@/lib/useTheme';

type IoniconName = keyof typeof Ionicons.glyphMap;

function FavoriteListingCard({ item }: { item: Favorite }) {
  const { colors, radius, shadow } = useTheme();
  const listing = item.listings;
  if (!listing) return null;

  const imageUri = listingImageUrl(listing);
  const cat = resolveCategory(listing.category);

  return (
    <Link href={`/listing/${listing.id}`} asChild>
      <Pressable
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radius.lg,
            opacity: pressed ? 0.92 : 1,
          },
          shadow.sm,
        ]}
        accessibilityRole="button"
        accessibilityLabel={listing.title}
      >
        {/* Image */}
        <View style={[styles.imageWrap, { borderRadius: radius.lg }]}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" />
          ) : (
            <View style={[styles.noImage, { backgroundColor: colors.surfaceSubtle }]}>
              <Ionicons name="image-outline" size={28} color={colors.textTertiary} />
            </View>
          )}
          <View style={styles.favBtn}>
            <FavoriteButton listingId={listing.id} size={20} withBackground />
          </View>
        </View>

        {/* Body */}
        <View style={styles.body}>
          {/* Category badge */}
          <View style={[styles.catBadge, { backgroundColor: `${cat.color}20` }]}>
            <Ionicons name={cat.icon as IoniconName} size={11} color={cat.color} />
            <Text style={[styles.catText, { color: cat.color }]}>{cat.name}</Text>
          </View>

          <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
            {listing.title}
          </Text>

          <View style={styles.footer}>
            <View>
              <Text style={[styles.price, { color: colors.primary }]}>
                {formatCents(listing.daily_price_cents)}/day
              </Text>
              {listing.profiles?.display_name && (
                <Text style={[styles.seller, { color: colors.textSecondary }]}>
                  {listing.profiles.display_name}
                </Text>
              )}
            </View>
            {listing.city ? (
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={12} color={colors.textTertiary} />
                <Text style={[styles.city, { color: colors.textTertiary }]}>{listing.city}</Text>
              </View>
            ) : null}
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

function SkeletonCard() {
  const { colors, radius } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg }]}>
      <Skeleton height={180} borderRadius={radius.lg} />
      <View style={{ padding: 12, gap: 8 }}>
        <Skeleton width="40%" height={12} borderRadius={6} />
        <Skeleton width="75%" height={20} borderRadius={6} />
        <Skeleton width="50%" height={14} borderRadius={6} />
      </View>
    </View>
  );
}

export default function FavoritesScreen() {
  const { colors } = useTheme();
  const { data: favorites = [], isLoading, refetch, isRefetching } = useFavorites();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['bottom']}>
      <FlatList
        data={isLoading ? [] : favorites}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <FavoriteListingCard item={item} />}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <Text style={[styles.countText, { color: colors.textSecondary }]}>
            {isLoading ? '' : `${favorites.length} ${favorites.length === 1 ? 'item' : 'items'}`}
          </Text>
        }
        ListEmptyComponent={
          isLoading ? (
            <View style={{ paddingHorizontal: 16, gap: 16 }}>
              <SkeletonCard />
              <SkeletonCard />
            </View>
          ) : (
            <EmptyState
              title="No favorites yet"
              message="Tap the heart icon on any listing to save it here."
              icon="heart-outline"
            />
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 32,
    paddingTop: 8,
    flexGrow: 1,
    gap: 16,
  },
  countText: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 4,
  },
  card: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  imageWrap: {
    position: 'relative',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: 180,
  },
  noImage: {
    width: '100%',
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
  },
  body: {
    padding: 12,
    gap: 6,
  },
  catBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  catText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 4,
  },
  price: {
    fontSize: 15,
    fontWeight: '700',
  },
  seller: {
    fontSize: 12,
    marginTop: 2,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  city: {
    fontSize: 11,
  },
});
