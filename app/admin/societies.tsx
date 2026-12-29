import { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { ListItem } from '@/components/ListItem';
import { createSociety, fetchSocieties } from '@/lib/api/societies';
import type { Society } from '@/lib/types';
import { useTheme } from '@/lib/useTheme';

export default function AdminSocietiesScreen() {
  const router = useRouter();
  const { colors, radius, spacing } = useTheme();
  const [societies, setSocieties] = useState<Society[]>([]);
  const [name, setName] = useState('');
  const [ward, setWard] = useState('');
  const [city, setCity] = useState('Pune');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setSocieties(await fetchSocieties());
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not load societies');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const save = async () => {
    setSaving(true);
    try {
      await createSociety({ name, ward, city });
      setName('');
      setWard('');
      setCity('Pune');
      await load();
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not create society');
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = [
    styles.input,
    {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      color: colors.text,
      borderRadius: radius.md,
    },
  ];

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      data={societies}
      keyExtractor={(item) => item.id}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
      contentContainerStyle={[styles.list, { padding: spacing.md }]}
      ListHeaderComponent={
        <View style={styles.form}>
          <Text style={[styles.title, { color: colors.text }]}>Societies</Text>
          <Text style={{ color: colors.textSecondary }}>
            Add a society so residents can request to join.
          </Text>
          <TextInput
            style={inputStyle}
            placeholder="Society name"
            placeholderTextColor={colors.textTertiary}
            value={name}
            onChangeText={setName}
          />
          <TextInput
            style={inputStyle}
            placeholder="Ward"
            placeholderTextColor={colors.textTertiary}
            value={ward}
            onChangeText={setWard}
          />
          <TextInput
            style={inputStyle}
            placeholder="City"
            placeholderTextColor={colors.textTertiary}
            value={city}
            onChangeText={setCity}
          />
          <Button title="Add society" onPress={save} loading={saving} />
          <Button
            title="Review join requests"
            variant="secondary"
            onPress={() => router.push('/society/approvals')}
          />
        </View>
      }
      ListEmptyComponent={
        loading ? null : (
          <EmptyState
            title="No societies yet"
            message="Create the first society to open join requests."
            icon="business-outline"
          />
        )
      }
      renderItem={({ item }) => (
        <ListItem
          title={item.name}
          subtitle={[item.ward, item.city].filter(Boolean).join(' · ')}
          icon="business-outline"
          showChevron={false}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { gap: 10, paddingBottom: 40, flexGrow: 1 },
  form: { gap: 10, marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.4 },
  input: {
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
});
