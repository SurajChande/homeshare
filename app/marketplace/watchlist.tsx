import { Alert, FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { EmptyState } from '@/components/EmptyState';
import { Skeleton } from '@/components/LoadingSkeleton';
import { useToggleWatchlist, useWatchlist } from '@/hooks/useWatchlist';
import { listingImageUrl } from '@/lib/api/listings';
import { resolveCategory } from '@/lib/marketplace-categories';
import type { WatchlistItem } from '@/lib/types';
import { formatCents } from '@/lib/utils';
import { useTheme } from '@/lib/useTheme';

type IoniconName = keyof typeof Ionicons.glyphMap;

function WatchlistCard({ item }: { item: WatchlistItem }) {
  const { colors, radius, shadow } = useTheme();
  const { mutate: toggle } = useToggleWatchlist();
  const listing = item.listings;
  if (!listing) return null;

  const imageUri = listingImageUrl(listing);
  const cat = resolveCategory(listing.category);
  const addedDate = format(new Date(item.created_at), 'MMM d, yyyy');

  const handleRemove = () => {
    Alert.alert(
      'Remove from Watchlist',
      `Remove "${listing.title}" from your watchlist?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => toggle({ listingId: listing.id, isWatching: true }),
        },
      ]
    );
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radius.lg,
        },
        shadow.sm,
      ]}
    >
      <Link href={`/listing/${listing.id}`} asChild>
        <Pressable style={styles.cardInner} accessibilityRole="button" accessibilityLabel={listing.title}>
          {/* Image */}
          <View style={[styles.imageWrap, { borderRadius: radius.sm }]}>
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" />
            ) : (
              <View style={[styles.noImage, { backgroundColor: colors.surfaceSubtle, borderRadius: radius.sm }]}>
                <Ionicons name="image-outline" size={24} color={colors.textTertiary} />
              </View>
            )}
          </View>

          {/* Info */}
          <View style={styles.info}>
            {/* Category */}
            <View style={[styles.catBadge, { backgroundColor: `${cat.color}20` }]}>
              <Ionicons name={cat.icon as IoniconName} size={10} color={cat.color} />
              <Text style={[styles.catText, { color: cat.color }]}>{cat.name}</Text>
            </View>

            <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
              {listing.title}
            </Text>

            <Text style={[styles.price, { color: colors.primary }]}>
              {formatCents(listing.daily_price_cents)}/day
            </Text>

            {listing.profiles?.display_name && (
              <Text style={[styles.seller, { color: colors.textSecondary }]}>
                {listing.profiles.display_name}
              </Text>
            )}

            <View style={styles.metaRow}>
              <Ionicons name="time-outline" size={12} color={colors.textTertiary} />
              <Text style={[styles.metaText, { color: colors.textTertiary }]}>Added {addedDate}</Text>
            </View>
          </View>
        </Pressable>
      </Link>

      {/* Remove button */}
      <Pressable
        onPress={handleRemove}
        style={[styles.removeBtn, { borderTopColor: colors.border }]}
        accessibilityRole="button"
        accessibilityLabel="Remove from watchlist"
      >
        <Ionicons name="eye-off-outline" size={15} color={colors.danger} />
        <Text style={[styles.removeText, { color: colors.danger }]}>Remove from Watchlist</Text>
      </Pressable>
    </View>
  );
}

function SkeletonCard() {
  const { colors, radius } = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg, padding: 12 },
      ]}
    >
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Skeleton width={80} height={80} borderRadius={radius.sm} />
        <View style={{ flex: 1, gap: 8 }}>
          <Skeleton width="40%" height={12} borderRadius={6} />
          <Skeleton width="80%" height={18} borderRadius={6} />
          <Skeleton width="50%" height={14} borderRadius={6} />
        </View>
      </View>
    </View>
  );
}

export default function WatchlistScreen() {
  const { colors } = useTheme();
  const { data: watchlist = [], isLoading, refetch, isRefetching } = useWatchlist();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['bottom']}>
      <FlatList
        data={isLoading ? [] : watchlist}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <WatchlistCard item={item} />}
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
            {isLoading ? '' : `${watchlist.length} ${watchlist.length === 1 ? 'item' : 'items'} on watchlist`}
          </Text>
        }
        ListEmptyComponent={
          isLoading ? (
            <View style={{ gap: 12 }}>
              <SkeletonCard />
              <SkeletonCard />
            </View>
          ) : (
            <EmptyState
              title="Your watchlist is empty"
              message="You aren't watching any listings. Add listings you want to track."
              icon="eye-outline"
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
    paddingTop: 8,
    paddingBottom: 32,
    flexGrow: 1,
    gap: 12,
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
  cardInner: {
    flexDirection: 'row',
    padding: 12,
    gap: 12,
  },
  imageWrap: {
    overflow: 'hidden',
    width: 88,
    height: 88,
    flexShrink: 0,
  },
  image: {
    width: 88,
    height: 88,
  },
  noImage: {
    width: 88,
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: 4,
  },
  catBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  catText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  price: {
    fontSize: 14,
    fontWeight: '700',
  },
  seller: {
    fontSize: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  metaText: {
    fontSize: 11,
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  removeText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
