import { useCallback, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { format, formatDistanceToNow } from 'date-fns';
import { Badge } from '@/components/Badge';
import {
  fetchComplaintById,
  fetchComplaintHistory,
  getComplaintImageUrl,
} from '@/lib/api/complaints';
import { COMPLAINT_CATEGORIES } from '@/lib/complaint-categories';
import { COMPLAINT_STATUS_LABEL, COMPLAINT_STATUS_STEPS } from '@/lib/constants';
import type { Complaint, ComplaintHistory, ComplaintStatus } from '@/lib/types';
import { formatCents } from '@/lib/utils';
import { useTheme } from '@/lib/useTheme';

type BadgeVariant = 'primary' | 'accent' | 'danger' | 'warning' | 'success' | 'neutral';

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

function categoryLabel(category: Complaint['category']): string {
  return COMPLAINT_CATEGORIES.find((item) => item.id === category)?.label ?? category;
}

export default function ComplaintDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, radius, shadow, spacing } = useTheme();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [history, setHistory] = useState<ComplaintHistory[]>([]);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const row = await fetchComplaintById(id);
      setComplaint(row);
      if (!row) {
        setHistory([]);
        setImageUrl(null);
        return;
      }
      const [historyRows, signedUrl] = await Promise.all([
        fetchComplaintHistory(row.id),
        row.image_path ? getComplaintImageUrl(row.image_path) : Promise.resolve(null),
      ]);
      setHistory(historyRows);
      setImageUrl(signedUrl);
    } catch {
      setComplaint(null);
      setHistory([]);
      setImageUrl(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.textSecondary }}>Loading…</Text>
      </View>
    );
  }

  if (!complaint) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.text }}>Complaint not found</Text>
      </View>
    );
  }

  const currentStep = COMPLAINT_STATUS_STEPS.indexOf(complaint.status);

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[styles.content, { padding: spacing.md }]}
    >
      <View style={styles.titleRow}>
        <Text style={[styles.title, { color: colors.text }]}>{complaint.title}</Text>
        <Badge
          label={COMPLAINT_STATUS_LABEL[complaint.status] ?? complaint.status}
          variant={statusVariant(complaint.status)}
        />
      </View>
      <Text style={[styles.meta, { color: colors.textSecondary }]}>
        {categoryLabel(complaint.category)}
        {complaint.societies?.name ? ` · ${complaint.societies.name}` : ''}
        {` · ${format(new Date(complaint.created_at), 'MMM d, yyyy')}`}
      </Text>
      {complaint.reporter?.display_name ? (
        <Text style={[styles.meta, { color: colors.textSecondary }]}>
          Reported by {complaint.reporter.display_name}
        </Text>
      ) : null}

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
        <View style={styles.timeline}>
          {COMPLAINT_STATUS_STEPS.map((step, index) => {
            const reached = index <= currentStep;
            return (
              <View key={step} style={styles.step}>
                <View
                  style={[
                    styles.stepDot,
                    {
                      backgroundColor: reached ? colors.primary : colors.surfaceSubtle,
                      borderColor: reached ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={{ color: reached ? colors.textOnPrimary : colors.textTertiary, fontWeight: '700' }}>
                    {index + 1}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.stepLabel,
                    { color: reached ? colors.primary : colors.textTertiary },
                  ]}
                >
                  {COMPLAINT_STATUS_LABEL[step]}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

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
        <Text style={[styles.section, { color: colors.text }]}>Description</Text>
        <Text style={[styles.body, { color: colors.textSecondary }]}>{complaint.description}</Text>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={[styles.photo, { borderRadius: radius.md }]} />
        ) : null}
        {complaint.assignee?.display_name ? (
          <Text style={[styles.meta, { color: colors.text }]}>
            Assigned to {complaint.assignee.display_name}
          </Text>
        ) : null}
        {complaint.due_date ? (
          <Text style={[styles.meta, { color: colors.textSecondary }]}>Due {complaint.due_date}</Text>
        ) : null}
        {complaint.cost_paise != null ? (
          <Text style={[styles.meta, { color: colors.textSecondary }]}>
            Cost {formatCents(complaint.cost_paise)}
          </Text>
        ) : null}
        <Text style={[styles.meta, { color: colors.textSecondary }]}>
          Households affected: {complaint.households_affected}
        </Text>
      </View>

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
        <Text style={[styles.section, { color: colors.text }]}>Status history</Text>
        {history.length === 0 ? (
          <Text style={[styles.meta, { color: colors.textSecondary }]}>No status updates yet.</Text>
        ) : (
          history.map((row) => (
            <View key={row.id} style={styles.historyRow}>
              <Text style={[styles.historyStatus, { color: colors.text }]}>
                {COMPLAINT_STATUS_LABEL[row.status] ?? row.status}
              </Text>
              <Text style={[styles.meta, { color: colors.textSecondary }]}>
                {formatDistanceToNow(new Date(row.changed_at), { addSuffix: true })}
              </Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { gap: 12, paddingBottom: 40 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  title: { flex: 1, fontSize: 26, fontWeight: '800', letterSpacing: -0.4 },
  meta: { fontSize: 14, lineHeight: 20 },
  card: { borderWidth: 1, padding: 16, gap: 10 },
  section: { fontSize: 15, fontWeight: '700' },
  body: { fontSize: 15, lineHeight: 22 },
  photo: { width: '100%', height: 200 },
  timeline: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  step: { flex: 1, alignItems: 'center', gap: 6 },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: { fontSize: 10, fontWeight: '600', textAlign: 'center' },
  historyRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  historyStatus: { fontSize: 14, fontWeight: '600' },
});
