import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { Button } from '@/components/Button';
import { Badge } from '@/components/Badge';
import { Avatar } from '@/components/Avatar';
import { DateRangePicker } from '@/components/DateRangePicker';
import { FavoriteButton } from '@/components/FavoriteButton';
import { WatchlistButton } from '@/components/WatchlistButton';
import { Skeleton } from '@/components/LoadingSkeleton';
import { useAuth } from '@/context/AuthContext';
import { createBooking } from '@/lib/api/bookings';
import { fetchListingById, listingImageUrl } from '@/lib/api/listings';
import { resolveCategory } from '@/lib/marketplace-categories';
import type { Listing } from '@/lib/types';
import { computeTotalCents, formatCents, toDateString } from '@/lib/utils';
import { useTheme } from '@/lib/useTheme';

type IoniconName = keyof typeof Ionicons.glyphMap;

export default function ListingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const navigation = useNavigation();
  const { colors, radius, shadow, spacing } = useTheme();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(false);
  const today = toDateString(new Date());
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);

  useEffect(() => {
    if (id) fetchListingById(id).then(setListing);
  }, [id]);

  // Set header buttons once listing is loaded
  useEffect(() => {
    if (!listing) return;
    navigation.setOptions({
      headerRight: () => (
        <View style={styles.headerActions}>
          {user?.id !== listing.owner_id && (
            <FavoriteButton listingId={listing.id} size={22} />
          )}
          <Pressable
            onPress={handleShare}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Share listing"
          >
            <Ionicons name="share-outline" size={22} color={colors.primary} />
          </Pressable>
        </View>
      ),
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listing, colors, user]);

  if (!listing) {
    return (
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
        <Skeleton height={260} borderRadius={0} />
        <View style={[styles.body, { paddingHorizontal: spacing.md }]}>
          <Skeleton width="40%" height={12} borderRadius={6} style={{ marginTop: 16 }} />
          <Skeleton width="80%" height={28} borderRadius={8} style={{ marginTop: 12 }} />
          <Skeleton width="50%" height={40} borderRadius={20} style={{ marginTop: 16 }} />
          <Skeleton width="90%" height={16} borderRadius={6} style={{ marginTop: 20 }} />
          <Skeleton width="75%" height={16} borderRadius={6} style={{ marginTop: 8 }} />
        </View>
      </ScrollView>
    );
  }

  const imageUri = listingImageUrl(listing);
  const total = computeTotalCents(
    listing.daily_price_cents,
    listing.deposit_cents,
    startDate,
    endDate
  );
  const isOwner = user?.id === listing.owner_id;
  const category = resolveCategory(listing.category);
  const postedDate = format(new Date(listing.created_at), 'MMM d, yyyy');

  const handleShare = async () => {
    try {
      await Share.share({
        title: listing.title,
        message: `Check out "${listing.title}" on HomeShare — ${formatCents(listing.daily_price_cents)}/day`,
      });
    } catch {
      // user cancelled or error — no-op
    }
  };

  const requestBooking = async () => {
    if (!user || isOwner) {
      Alert.alert('Cannot book', isOwner ? 'You own this listing.' : 'Please log in.');
      return;
    }
    setLoading(true);
    try {
      const booking = await createBooking({
        listing_id: listing.id,
        renter_id: user.id,
        owner_id: listing.owner_id,
        start_date: startDate,
        end_date: endDate,
        total_cents: total,
      });
      Alert.alert('Request sent', 'The owner will review your booking.');
      router.push(`/booking/${booking.id}`);
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not create booking');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero image */}
      {imageUri ? (
        <Image source={{ uri: imageUri }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.placeholder, { backgroundColor: colors.surfaceSubtle }]}>
          <Ionicons name="image-outline" size={40} color={colors.textTertiary} />
        </View>
      )}

      <View style={[styles.body, { paddingHorizontal: spacing.md }]}>
        {/* Top row: category badge + inactive */}
        <View style={styles.topRow}>
          <Pressable
            onPress={() => router.push(`/marketplace/category/${category.id}`)}
            style={[styles.catBadge, { backgroundColor: `${category.color}20` }]}
          >
            <Ionicons name={category.icon as IoniconName} size={13} color={category.color} />
            <Text style={[styles.catBadgeText, { color: category.color }]}>{category.name}</Text>
          </Pressable>
          {!listing.is_active && <Badge label="Inactive" variant="neutral" size="sm" />}
        </View>

        {/* Title */}
        <Text style={[styles.title, { color: colors.text }]}>{listing.title}</Text>

        {/* Price */}
        <View style={styles.priceRow}>
          <View style={[styles.pricePill, { backgroundColor: colors.primaryMuted }]}>
            <Text style={[styles.priceValue, { color: colors.primary }]}>
              {formatCents(listing.daily_price_cents)}
            </Text>
            <Text style={[styles.priceUnit, { color: colors.primary }]}>/day</Text>
          </View>
          {listing.deposit_cents > 0 && (
            <Text style={[styles.deposit, { color: colors.textSecondary }]}>
              + {formatCents(listing.deposit_cents)} deposit
            </Text>
          )}
        </View>

        {/* Meta row: location + date */}
        <View style={styles.metaRow}>
          {listing.city ? (
            <View style={styles.metaItem}>
              <Ionicons name="location-outline" size={14} color={colors.textSecondary} />
              <Text style={[styles.metaText, { color: colors.textSecondary }]}>{listing.city}</Text>
            </View>
          ) : null}
          <View style={styles.metaItem}>
            <Ionicons name="calendar-outline" size={14} color={colors.textSecondary} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>Posted {postedDate}</Text>
          </View>
        </View>

        {/* Description */}
        {listing.description ? (
          <Text style={[styles.desc, { color: colors.text }]}>{listing.description}</Text>
        ) : null}

        {/* Owner */}
        {listing.profiles?.display_name && (
          <View
            style={[
              styles.ownerCard,
              {
                backgroundColor: colors.surface,
                borderRadius: radius.md,
                borderColor: colors.border,
              },
            ]}
          >
            <Avatar name={listing.profiles.display_name} size={40} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.ownerLabel, { color: colors.textSecondary }]}>Listed by</Text>
              <Text style={[styles.ownerName, { color: colors.text }]}>
                {listing.profiles.display_name}
              </Text>
            </View>
          </View>
        )}

        {/* Favorite + Watchlist actions for renters */}
        {!isOwner && (
          <View style={[styles.actionRow, { borderTopColor: colors.border, borderBottomColor: colors.border }]}>
            <View style={[styles.favActionWrap, { backgroundColor: colors.surfaceSubtle, borderRadius: radius.sm }]}>
              <FavoriteButton listingId={listing.id} size={20} />
              <Text style={[styles.favActionLabel, { color: colors.textSecondary }]}>Favorite</Text>
            </View>
            <View style={styles.watchlistWrap}>
              <WatchlistButton listingId={listing.id} />
            </View>
          </View>
        )}

        {/* Booking panel */}
        {!isOwner && (
          <View
            style={[
              styles.bookingBox,
              {
                backgroundColor: colors.surface,
                borderRadius: radius.lg,
                borderColor: colors.border,
              },
              shadow.md,
            ]}
          >
            <Text style={[styles.bookingTitle, { color: colors.text }]}>Request rental dates</Text>
            <DateRangePicker
              startDate={startDate}
              endDate={endDate}
              onChange={(s, e) => {
                setStartDate(s);
                setEndDate(e);
              }}
            />
            <View style={[styles.totalRow, { borderTopColor: colors.border }]}>
              <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>Total estimate</Text>
              <Text style={[styles.totalValue, { color: colors.text }]}>{formatCents(total)}</Text>
            </View>
            <Button title="Request to rent" onPress={requestBooking} loading={loading} />
          </View>
        )}

        {/* Owner actions */}
        {isOwner && (
          <Button
            title="Edit listing"
            variant="secondary"
            onPress={() => router.push(`/listing/new?id=${listing.id}`)}
          />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 48 },
  image: {
    width: '100%',
    height: 280,
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingTop: 20,
    gap: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  catBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  catBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    lineHeight: 33,
    letterSpacing: -0.4,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pricePill: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    gap: 2,
  },
  priceValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  priceUnit: {
    fontSize: 14,
    fontWeight: '600',
  },
  deposit: {
    fontSize: 14,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 13,
    fontWeight: '500',
  },
  desc: {
    fontSize: 16,
    lineHeight: 26,
  },
  ownerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderWidth: 1,
  },
  ownerLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  ownerName: {
    fontSize: 15,
    fontWeight: '700',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  favActionWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  favActionLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  watchlistWrap: {
    flex: 1,
  },
  bookingBox: {
    marginTop: 8,
    padding: 20,
    borderWidth: 1,
    gap: 16,
  },
  bookingTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
  },
  totalLabel: {
    fontSize: 15,
  },
  totalValue: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginRight: 4,
  },
});
