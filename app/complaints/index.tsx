import { useCallback, useMemo, useState } from 'react';
import {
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
import { formatDistanceToNow } from 'date-fns';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { PillButton } from '@/components/PillButton';
import { useAuth } from '@/context/AuthContext';
import { fetchComplaints } from '@/lib/api/complaints';
import { fetchMyMemberships } from '@/lib/api/societies';
import { COMPLAINT_CATEGORIES } from '@/lib/complaint-categories';
import { COMPLAINT_STATUS_LABEL } from '@/lib/constants';
import type {
  Complaint,
  ComplaintCategory,
  ComplaintStatus,
  Membership,
} from '@/lib/types';
import { useTheme } from '@/lib/useTheme';

type BadgeVariant = 'primary' | 'accent' | 'danger' | 'warning' | 'success' | 'neutral';
type Scope = 'all' | 'mine';

const STATUSES: ComplaintStatus[] = [
  'reported',
  'assigned',
  'in_progress',
  'resolved',
  'confirmed',
];

function statusVariant(status: ComplaintStatus): BadgeVariant {
  switch (status) {
    case 'reported':
      return 'warning';
    case 'assigned':
      return 'primary';
    case 'in_progress':
      return 'accent';
    case 'resolved':
    case 'confirmed':
      return 'success';
    default:
      return 'neutral';
  }
}

function categoryLabel(category: ComplaintCategory): string {
  return COMPLAINT_CATEGORIES.find((item) => item.id === category)?.label ?? category;
}

export default function ComplaintsScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const { colors, radius, shadow } = useTheme();
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [scope, setScope] = useState<Scope>('all');
  const [status, setStatus] = useState<ComplaintStatus | 'all'>('all');
  const [category, setCategory] = useState<ComplaintCategory | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const verified = useMemo(
    () => memberships.filter((row) => row.status === 'verified'),
    [memberships]
  );

  const load = useCallback(async () => {
    if (!user) return;
    const rows = await fetchMyMemberships(user.id);
    setMemberships(rows);
    if (!rows.some((row) => row.status === 'verified')) {
      setComplaints([]);
      return;
    }
    const data = await fetchComplaints({
      reporterId: scope === 'mine' ? user.id : undefined,
      status: status === 'all' ? undefined : status,
      category: category === 'all' ? undefined : category,
    });
    setComplaints(data);
  }, [category, scope, status, user]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load()
        .catch(() => setComplaints([]))
        .finally(() => setLoading(false));
    }, [load])
  );

  if (!loading && verified.length === 0) {
    return (
      <EmptyState
        title="Verified membership needed"
        message="Join a society and wait for approval before viewing complaints."
        icon="business-outline"
        actionLabel="Join a society"
        onAction={() => router.push('/society/join')}
      />
    );
  }

  return (
    <FlatList
      data={complaints}
      keyExtractor={(item) => item.id}
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.list}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={colors.primary}
          onRefresh={async () => {
            setRefreshing(true);
            await load().catch(() => setComplaints([]));
            setRefreshing(false);
          }}
        />
      }
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={[styles.help, { color: colors.textSecondary }]}>
            Complaints from your society, including issues reported by neighbours.
          </Text>
          <Button title="New complaint" onPress={() => router.push('/complaints/new')} />
          <View style={styles.scopeRow}>
            <PillButton label="All" active={scope === 'all'} onPress={() => setScope('all')} />
            <PillButton label="Mine" active={scope === 'mine'} onPress={() => setScope('mine')} />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            <PillButton
              label="All statuses"
              active={status === 'all'}
              onPress={() => setStatus('all')}
            />
            {STATUSES.map((value) => (
              <PillButton
                key={value}
                label={COMPLAINT_STATUS_LABEL[value]}
                active={status === value}
                onPress={() => setStatus(value)}
              />
            ))}
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            <PillButton
              label="All categories"
              active={category === 'all'}
              onPress={() => setCategory('all')}
            />
            {COMPLAINT_CATEGORIES.map((item) => (
              <PillButton
                key={item.id}
                label={item.label}
                active={category === item.id}
                onPress={() => setCategory(item.id)}
              />
            ))}
          </ScrollView>
        </View>
      }
      ListEmptyComponent={
        loading ? (
          <Text style={[styles.loading, { color: colors.textSecondary }]}>Loading…</Text>
        ) : (
          <EmptyState
            title="No complaints found"
            message={
              scope !== 'all' || status !== 'all' || category !== 'all'
                ? 'Try adjusting your filters.'
                : 'No complaints have been reported in your society yet.'
            }
            icon="document-text-outline"
            actionLabel="Submit a complaint"
            onAction={() => router.push('/complaints/new')}
          />
        )
      }
      renderItem={({ item }) => (
        <Pressable
          onPress={() => router.push(`/complaints/${item.id}`)}
          style={({ pressed }) => [
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.lg,
              opacity: pressed ? 0.78 : 1,
            },
            shadow.sm,
          ]}
          accessibilityRole="button"
          accessibilityLabel={item.title}
        >
          <View style={styles.cardBody}>
            <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={[styles.meta, { color: colors.textSecondary }]}>
              {categoryLabel(item.category)}
              {item.reporter?.display_name ? ` · ${item.reporter.display_name}` : ''}
              {` · ${formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}`}
            </Text>
          </View>
          <Badge
            label={COMPLAINT_STATUS_LABEL[item.status] ?? item.status}
            variant={statusVariant(item.status)}
            size="sm"
          />
          <Ionicons name="chevron-forward" size={16} color={colors.borderStrong} />
        </Pressable>
      )}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 40, flexGrow: 1 },
  header: { gap: 12, marginBottom: 16 },
  help: { fontSize: 15, lineHeight: 22 },
  scopeRow: { flexDirection: 'row', gap: 8 },
  chips: { gap: 8, paddingRight: 8 },
  loading: { textAlign: 'center', marginTop: 24 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    borderWidth: 1,
  },
  cardBody: { flex: 1, gap: 4 },
  title: { fontSize: 16, fontWeight: '700' },
  meta: { fontSize: 13 },
  separator: { height: 10 },
});
