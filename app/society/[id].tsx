import { useCallback, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { useAuth } from '@/context/AuthContext';
import {
  fetchMembershipForSociety,
  fetchSociety,
  leaveSociety,
  requestToJoin,
} from '@/lib/api/societies';
import type { Membership, Society } from '@/lib/types';
import { useTheme } from '@/lib/useTheme';

export default function JoinSocietyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const { colors, radius, spacing } = useTheme();
  const [society, setSociety] = useState<Society | null>(null);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [flat, setFlat] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user || !id) return;
    setLoading(true);
    setError(null);
    try {
      const [societyRow, membershipRow] = await Promise.all([
        fetchSociety(id),
        fetchMembershipForSociety(user.id, id),
      ]);
      setSociety(societyRow);
      setMembership(membershipRow);
      setFlat(membershipRow?.flat ?? '');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not load society');
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const submit = async () => {
    if (!user || !id) return;
    if (!flat.trim()) {
      Alert.alert('Flat required', 'Enter your flat number to request to join.');
      return;
    }
    setSaving(true);
    try {
      if (membership?.status === 'rejected') {
        await leaveSociety(membership.id);
      }
      const row = await requestToJoin({
        userId: user.id,
        societyId: id,
        flat,
      });
      setMembership(row);
      Alert.alert('Request sent', 'Your join request is pending approval.');
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not send request');
    } finally {
      setSaving(false);
    }
  };

  const leave = () => {
    if (!membership) return;
    Alert.alert('Leave society', 'This removes your membership request.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: async () => {
          try {
            await leaveSociety(membership.id);
            setMembership(null);
            setFlat('');
          } catch (e: unknown) {
            Alert.alert('Error', e instanceof Error ? e.message : 'Could not leave');
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.textSecondary }}>Loading…</Text>
      </View>
    );
  }

  if (!society) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.text }}>{error ?? 'Society not found'}</Text>
      </View>
    );
  }

  const canRequest = !membership || membership.status === 'rejected';

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[styles.content, { padding: spacing.md }]}
    >
      <Text style={[styles.title, { color: colors.text }]}>{society.name}</Text>
      <Text style={[styles.meta, { color: colors.textSecondary }]}>
        {[society.ward, society.city].filter(Boolean).join(' · ')}
      </Text>

      {membership ? (
        <View style={styles.statusRow}>
          <Badge
            label={membership.status}
            variant={
              membership.status === 'verified'
                ? 'success'
                : membership.status === 'rejected'
                  ? 'danger'
                  : 'warning'
            }
          />
          <Text style={{ color: colors.textSecondary }}>Flat {membership.flat}</Text>
        </View>
      ) : null}

      {membership?.status === 'pending' ? (
        <Text style={[styles.help, { color: colors.textSecondary }]}>
          Your request is waiting for committee or admin approval.
        </Text>
      ) : null}
      {membership?.status === 'verified' ? (
        <>
          <Text style={[styles.help, { color: colors.textSecondary }]}>
            You are a verified {membership.role} of this society.
          </Text>
          <Button
            title="View complaints"
            onPress={() => router.push('/complaints')}
          />
          <Button
            title="Report a complaint"
            variant="secondary"
            onPress={() =>
              router.push({
                pathname: '/complaints/new',
                params: { societyId: membership.society_id },
              })
            }
          />
        </>
      ) : null}
      {membership?.status === 'rejected' ? (
        <Text style={[styles.help, { color: colors.textSecondary }]}>
          This request was rejected. You can send a new request with your flat number.
        </Text>
      ) : null}

      {canRequest ? (
        <View style={styles.form}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Flat</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                color: colors.text,
                borderRadius: radius.md,
              },
            ]}
            placeholder="e.g. A-101"
            placeholderTextColor={colors.textTertiary}
            value={flat}
            onChangeText={setFlat}
            autoCapitalize="characters"
          />
          <Button title="Request to join" onPress={submit} loading={saving} />
        </View>
      ) : (
        <Button title="Leave society" variant="danger" onPress={leave} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { gap: 12, paddingBottom: 40 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.4 },
  meta: { fontSize: 15 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  help: { fontSize: 15, lineHeight: 22 },
  form: { gap: 10, marginTop: 8 },
  label: { fontSize: 13, fontWeight: '600' },
  input: {
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
});
