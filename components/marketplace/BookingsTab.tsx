import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '@/components/EmptyState';
import { Badge } from '@/components/Badge';
import { PillButton } from '@/components/PillButton';
import { FLOATING_TAB_BAR_HEIGHT } from '@/components/FloatingTabBar';
import { useAuth } from '@/context/AuthContext';
import { fetchMyBookings, updateBookingStatus } from '@/lib/api/bookings';
import { BOOKING_STATUS_LABEL } from '@/lib/constants';
import type { Booking } from '@/lib/types';
import { formatCents } from '@/lib/utils';
import { useTheme } from '@/lib/useTheme';

type BadgeVariant = 'primary' | 'accent' | 'danger' | 'warning' | 'success' | 'neutral';
type Filter = 'all' | 'renting' | 'hosting';

function statusBadgeVariant(status: Booking['status']): BadgeVariant {
  switch (status) {
    case 'pending':
      return 'warning';
    case 'approved':
      return 'primary';
    case 'paid':
    case 'active':
      return 'success';
    case 'completed':
      return 'neutral';
    case 'declined':
    case 'cancelled':
      return 'danger';
    default:
      return 'neutral';
  }
}

function BookingCard({
  booking,
  userId,
  onChanged,
}: {
  booking: Booking;
  userId: string;
  onChanged: () => void;
}) {
  const router = useRouter();
  const { colors, radius, shadow } = useTheme();
  const isHosting = booking.owner_id === userId;
  const title = booking.listings?.title ?? 'Booking';

  const setStatus = async (status: 'approved' | 'declined') => {
    try {
      await updateBookingStatus(booking.id, status);
      onChanged();
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed');
    }
  };

  return (
    <Pressable
      onPress={() => router.push(`/booking/${booking.id}`)}
      style={({ pressed }) =>
        StyleSheet.flatten([
          styles.card,
          {
            backgroundColor: colors.surface,
            borderRadius: radius.lg,
            borderColor: colors.border,
            opacity: pressed ? 0.78 : 1,
          },
          shadow.sm,
        ])
      }
      accessibilityRole="button"
      accessibilityLabel={`Booking for ${title}`}
    >
      <View style={styles.cardTop}>
        <Badge
          label={isHosting ? 'Hosting' : 'Renting'}
          variant={isHosting ? 'accent' : 'primary'}
          size="sm"
        />
        <Badge
          label={BOOKING_STATUS_LABEL[booking.status]}
          variant={statusBadgeVariant(booking.status)}
          size="sm"
          dot
        />
      </View>
      <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={2}>
        {title}
      </Text>
      <View style={styles.cardMeta}>
        <View style={styles.metaItem}>
          <Ionicons name="calendar-outline" size={13} color={colors.textSecondary} />
          <Text style={[styles.metaText, { color: colors.textSecondary }]}>
            {booking.start_date} → {booking.end_date}
          </Text>
        </View>
        <Text style={[styles.total, { color: colors.text }]}>{formatCents(booking.total_cents)}</Text>
      </View>
      {isHosting && booking.status === 'pending' ? (
        <View style={styles.hostActions}>
          <Pressable
            onPress={(event) => {
              event.stopPropagation?.();
              setStatus('declined');
            }}
            style={[styles.hostBtn, { backgroundColor: colors.dangerMuted, borderRadius: radius.xs }]}
          >
            <Text style={[styles.hostBtnText, { color: colors.danger }]}>Reject</Text>
          </Pressable>
          <Pressable
            onPress={(event) => {
              event.stopPropagation?.();
              setStatus('approved');
            }}
            style={[styles.hostBtn, { backgroundColor: colors.primaryMuted, borderRadius: radius.xs }]}
          >
            <Text style={[styles.hostBtnText, { color: colors.primary }]}>Approve</Text>
          </Pressable>
        </View>
      ) : null}
      <View style={styles.chevronRow}>
        <Ionicons name="chevron-forward" size={14} color={colors.borderStrong} />
      </View>
    </Pressable>
  );
}

export function BookingsTab({ active }: { active: boolean }) {
  const { user } = useAuth();
  const { colors } = useTheme();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');

  const load = useCallback(async () => {
    if (!user) return;
    setBookings(await fetchMyBookings(user.id));
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      if (active) load();
    }, [active, load])
  );

  useEffect(() => {
    if (active) load();
  }, [active, load]);

  const filtered = bookings.filter((booking) => {
    if (filter === 'all') return true;
    if (filter === 'renting') return booking.renter_id === user?.id;
    return booking.owner_id === user?.id;
  });

  return (
    <FlatList
      data={filtered}
      keyExtractor={(item) => item.id}
      contentContainerStyle={[styles.list, { paddingBottom: FLOATING_TAB_BAR_HEIGHT + 32 }]}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {(['all', 'renting', 'hosting'] as Filter[]).map((value) => (
            <PillButton
              key={value}
              label={value.charAt(0).toUpperCase() + value.slice(1)}
              active={filter === value}
              onPress={() => setFilter(value)}
            />
          ))}
        </ScrollView>
      }
      ListEmptyComponent={
        <EmptyState
          title={filter === 'all' ? 'No bookings yet' : `No ${filter} bookings`}
          message="Request a rental from any listing to get started."
          icon="calendar-outline"
        />
      }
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
      renderItem={({ item }) => (
        <BookingCard booking={item} userId={user?.id ?? ''} onChanged={load} />
      )}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 16, flexGrow: 1 },
  filters: { gap: 8, paddingBottom: 12 },
  card: { padding: 16, borderWidth: 1, gap: 10, width: '100%' },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 17, fontWeight: '700', letterSpacing: -0.2, lineHeight: 23 },
  cardMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 },
  metaText: { fontSize: 13, fontWeight: '500' },
  total: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
  hostActions: { flexDirection: 'row', gap: 8 },
  hostBtn: { paddingHorizontal: 12, paddingVertical: 8 },
  hostBtnText: { fontSize: 13, fontWeight: '700' },
  chevronRow: { alignItems: 'flex-end', marginTop: -4 },
  separator: { height: 12 },
});
