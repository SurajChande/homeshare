import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ListItem } from '@/components/ListItem';
import { SectionHeader } from '@/components/SectionHeader';
import { FLOATING_TAB_BAR_HEIGHT } from '@/components/FloatingTabBar';
import { useAuth } from '@/context/AuthContext';
import { fetchMyMemberships } from '@/lib/api/societies';
import type { Membership } from '@/lib/types';
import { useTheme } from '@/lib/useTheme';

export default function SocietyTabScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const { colors, spacing, radius, shadow } = useTheme();
  const [memberships, setMemberships] = useState<Membership[]>([]);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      fetchMyMemberships(user.id)
        .then(setMemberships)
        .catch(() => setMemberships([]));
    }, [user])
  );

  const verifiedMembership = memberships.find((row) => row.status === 'verified');
  const pendingMembership = memberships.find((row) => row.status === 'pending');
  const canReportComplaint = Boolean(verifiedMembership);
  const societySubtitle = verifiedMembership
    ? `${verifiedMembership.societies?.name ?? 'Society'} · Flat ${verifiedMembership.flat}`
    : pendingMembership
      ? 'Join request pending'
      : 'Request to join a society';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingHorizontal: spacing.md, paddingBottom: FLOATING_TAB_BAR_HEIGHT + 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.title, { color: colors.text }]}>Society</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Join your society, report issues, and follow complaints.
        </Text>

        <SectionHeader title="Society" />
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderRadius: radius.lg,
              borderColor: colors.border,
            },
            shadow.sm,
          ]}
        >
          <ListItem
            title="Join a society"
            subtitle={societySubtitle}
            icon="business-outline"
            onPress={() => router.push('/society/join')}
          />
          {canReportComplaint ? (
            <>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <ListItem
                title="Complaints"
                subtitle="See society issues and track their status"
                icon="document-text-outline"
                onPress={() => router.push('/complaints')}
              />
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <ListItem
                title="Report a complaint"
                subtitle="Water, plumbing, security, and other society issues"
                icon="alert-circle-outline"
                onPress={() => router.push('/complaints/new')}
              />
            </>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { paddingTop: 16, gap: 12 },
  title: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 8,
  },
  card: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  divider: {
    height: 1,
    marginLeft: 64,
  },
});
