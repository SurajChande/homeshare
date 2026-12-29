import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Badge } from '@/components/Badge';
import { EmptyState } from '@/components/EmptyState';
import { ListItem } from '@/components/ListItem';
import { useAuth } from '@/context/AuthContext';
import { fetchMyMemberships, fetchSocieties } from '@/lib/api/societies';
import type { Membership, Society } from '@/lib/types';
import { useTheme } from '@/lib/useTheme';

function statusLabel(status: Membership['status']): string {
  if (status === 'verified') return 'Verified';
  if (status === 'rejected') return 'Rejected';
  return 'Pending';
}

function statusVariant(status: Membership['status']) {
  if (status === 'verified') return 'success' as const;
  if (status === 'rejected') return 'danger' as const;
  return 'warning' as const;
}

export default function JoinSocietyListScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const { colors, spacing } = useTheme();
  const [societies, setSocieties] = useState<Society[]>([]);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [societyRows, membershipRows] = await Promise.all([
        fetchSocieties(),
        fetchMyMemberships(user.id),
      ]);
      setSocieties(societyRows);
      setMemberships(membershipRows);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not load societies');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const membershipBySociety = new Map(memberships.map((row) => [row.society_id, row]));

  return (
    <View style={[styles.safe, { backgroundColor: colors.background }]}>
      <FlatList
        data={societies}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        contentContainerStyle={[styles.list, { padding: spacing.md }]}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Request to join with your flat number. A committee member or platform admin must approve it.
            </Text>
            {error ? (
              <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          loading ? null : (
            <EmptyState
              title="No societies yet"
              message="A platform admin needs to add a society before residents can join."
              icon="business-outline"
            />
          )
        }
        renderItem={({ item }) => {
          const membership = membershipBySociety.get(item.id);
          return (
            <ListItem
              title={item.name}
              subtitle={[item.ward, item.city].filter(Boolean).join(' · ')}
              icon="business-outline"
              onPress={() => router.push(`/society/${item.id}`)}
              rightElement={
                membership ? (
                  <Badge
                    label={statusLabel(membership.status)}
                    variant={statusVariant(membership.status)}
                    size="sm"
                  />
                ) : null
              }
            />
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  list: { gap: 10, paddingBottom: 32, flexGrow: 1 },
  header: { gap: 12, marginBottom: 8 },
  subtitle: { fontSize: 15, lineHeight: 22 },
  error: { fontSize: 14 },
});
