import { useCallback, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { useAuth } from '@/context/AuthContext';
import {
  canReviewJoins,
  fetchMyMemberships,
  fetchPendingMemberships,
  reviewMembership,
} from '@/lib/api/societies';
import type { Membership } from '@/lib/types';
import { useTheme } from '@/lib/useTheme';

export default function JoinApprovalsScreen() {
  const { user, isAdmin } = useAuth();
  const { colors, radius, spacing } = useTheme();
  const [rows, setRows] = useState<Membership[]>([]);
  const [allowed, setAllowed] = useState(isAdmin);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const mine = await fetchMyMemberships(user.id);
      const canReview = canReviewJoins(mine, isAdmin);
      setAllowed(canReview);
      setRows(canReview ? await fetchPendingMemberships() : []);
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not load requests');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const review = async (membership: Membership, status: 'verified' | 'rejected') => {
    setActingId(membership.id);
    try {
      await reviewMembership(membership.id, status);
      setRows((current) => current.filter((row) => row.id !== membership.id));
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not update request');
    } finally {
      setActingId(null);
    }
  };

  if (!allowed && !loading) {
    return (
      <EmptyState
        title="Approval access needed"
        message="Only verified committee members and platform admins can review join requests."
        icon="lock-closed-outline"
      />
    );
  }

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      data={rows}
      keyExtractor={(item) => item.id}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
      contentContainerStyle={[styles.list, { padding: spacing.md }]}
      ListEmptyComponent={
        loading ? null : (
          <EmptyState
            title="No pending requests"
            message="New join requests will show up here."
            icon="checkmark-done-outline"
          />
        )
      }
      renderItem={({ item }) => (
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.lg,
            },
          ]}
        >
          <Text style={[styles.name, { color: colors.text }]}>
            {item.profiles?.display_name || 'Resident'}
          </Text>
          <Text style={{ color: colors.textSecondary }}>
            {item.societies?.name ?? 'Society'} · Flat {item.flat}
          </Text>
          <View style={styles.actions}>
            <Button
              title="Reject"
              variant="secondary"
              onPress={() => review(item, 'rejected')}
              loading={actingId === item.id}
              fullWidth={false}
              style={styles.action}
            />
            <Button
              title="Verify"
              onPress={() => review(item, 'verified')}
              loading={actingId === item.id}
              fullWidth={false}
              style={styles.action}
            />
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { gap: 12, flexGrow: 1, paddingBottom: 32 },
  card: { padding: 16, borderWidth: 1, gap: 6 },
  name: { fontSize: 17, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  action: { flex: 1 },
});
