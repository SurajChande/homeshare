import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Link, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '@/components/EmptyState';
import { ListingCard } from '@/components/ListingCard';
import { FLOATING_TAB_BAR_HEIGHT } from '@/components/FloatingTabBar';
import { useAuth } from '@/context/AuthContext';
import { fetchMyListings, updateListing } from '@/lib/api/listings';
import type { Listing } from '@/lib/types';
import { useTheme } from '@/lib/useTheme';

export function MyListingsTab({ active }: { active: boolean }) {
  const { user } = useAuth();
  const { colors, radius, shadow } = useTheme();
  const [listings, setListings] = useState<Listing[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setListings(await fetchMyListings(user.id));
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      if (active) load();
    }, [active, load])
  );

  useEffect(() => {
    if (active) load();
  }, [active, load]);

  const deactivate = (listing: Listing) => {
    Alert.alert('Deactivate listing?', listing.title, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Deactivate',
        style: 'destructive',
        onPress: async () => {
          await updateListing(listing.id, { is_active: false });
          load();
        },
      },
    ]);
  };

  return (
    <FlatList
      data={listings}
      keyExtractor={(item) => item.id}
      contentContainerStyle={[styles.list, { paddingBottom: FLOATING_TAB_BAR_HEIGHT + 32 }]}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        <Link href="/listing/new" asChild>
          <Pressable
            style={({ pressed }) => [
              styles.addBtn,
              {
                backgroundColor: colors.primary,
                borderRadius: radius.button,
                opacity: pressed ? 0.82 : 1,
              },
              shadow.md,
            ]}
          >
            <Text style={styles.addBtnText}>+ New listing</Text>
          </Pressable>
        </Link>
      }
      ListEmptyComponent={
        <EmptyState
          title="No listings yet"
          message="Share items or spaces with your neighborhood."
          icon="storefront-outline"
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
        <View>
          <ListingCard listing={item} />
          <View style={styles.actions}>
            <Link href={`/listing/new?id=${item.id}`} asChild>
              <Pressable
                style={({ pressed }) => [
                  styles.actionChip,
                  {
                    backgroundColor: colors.primaryMuted,
                    borderRadius: radius.xs,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}
              >
                <Ionicons name="pencil-outline" size={14} color={colors.primary} />
                <Text style={[styles.actionChipText, { color: colors.primary }]}>Edit</Text>
              </Pressable>
            </Link>
            {item.is_active ? (
              <Pressable
                style={({ pressed }) => [
                  styles.actionChip,
                  {
                    backgroundColor: colors.dangerMuted,
                    borderRadius: radius.xs,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}
                onPress={() => deactivate(item)}
              >
                <Ionicons name="eye-off-outline" size={14} color={colors.danger} />
                <Text style={[styles.actionChipText, { color: colors.danger }]}>Deactivate</Text>
              </Pressable>
            ) : (
              <View
                style={[
                  styles.actionChip,
                  { backgroundColor: colors.surfaceSubtle, borderRadius: radius.xs },
                ]}
              >
                <Text style={[styles.actionChipText, { color: colors.textSecondary }]}>Inactive</Text>
              </View>
            )}
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 16, flexGrow: 1 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 6,
    marginBottom: 16,
  },
  addBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  actions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: -10,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 5,
  },
  actionChipText: { fontSize: 13, fontWeight: '600' },
});
