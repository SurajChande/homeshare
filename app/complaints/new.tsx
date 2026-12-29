import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { useAuth } from '@/context/AuthContext';
import { createComplaint, uploadComplaintImage } from '@/lib/api/complaints';
import { fetchMyMemberships } from '@/lib/api/societies';
import { COMPLAINT_CATEGORIES } from '@/lib/complaint-categories';
import type { ComplaintCategory, Membership } from '@/lib/types';
import { useTheme } from '@/lib/useTheme';

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim()) return message;
  }
  return fallback;
}

export default function NewComplaintScreen() {
  const { societyId: societyIdParam } = useLocalSearchParams<{ societyId?: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const { colors, radius, spacing } = useTheme();
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [societyId, setSocietyId] = useState(societyIdParam ?? '');
  const [category, setCategory] = useState<ComplaintCategory>('plumbing');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState('image/jpeg');
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const loadedOnce = useRef(false);

  const verified = useMemo(
    () => memberships.filter((row) => row.status === 'verified'),
    [memberships]
  );
  const selected = verified.find((row) => row.society_id === societyId) ?? verified[0];

  const load = useCallback(async () => {
    if (!user) return;
    if (!loadedOnce.current) setLoading(true);
    try {
      const rows = await fetchMyMemberships(user.id);
      setMemberships(rows);
      const verifiedRows = rows.filter((row) => row.status === 'verified');
      const preferred =
        verifiedRows.find((row) => row.society_id === societyIdParam) ?? verifiedRows[0];
      setSocietyId(preferred?.society_id ?? '');
    } catch (e: unknown) {
      setError(errorMessage(e, 'Could not load membership'));
    } finally {
      loadedOnce.current = true;
      setLoading(false);
    }
  }, [societyIdParam, user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setImageMime(result.assets[0].mimeType ?? 'image/jpeg');
      setImageBase64(result.assets[0].base64 ?? null);
      setError('');
    }
  };

  const submit = async () => {
    if (!user || !selected) {
      setError('Verified membership is needed to report a complaint.');
      return;
    }
    if (title.trim().length < 3) {
      setError('Title must be at least 3 characters.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Description must be at least 10 characters.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      let imagePath: string | null = null;
      if (imageUri) {
        imagePath = await uploadComplaintImage({
          societyId: selected.society_id,
          userId: user.id,
          uri: imageUri,
          mimeType: imageMime,
          base64: imageBase64,
        });
      }
      const created = await createComplaint({
        societyId: selected.society_id,
        reporterId: user.id,
        title,
        description,
        category,
        imagePath,
      });
      router.replace(`/complaints/${created.id}`);
    } catch (e: unknown) {
      setError(errorMessage(e, 'Could not report complaint'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.textSecondary }}>Loading…</Text>
      </View>
    );
  }

  if (!selected) {
    return (
      <EmptyState
        title="Verified membership needed"
        message="Join a society and wait for approval before reporting a complaint."
        icon="business-outline"
        actionLabel="Join a society"
        onAction={() => router.push('/society/join')}
      />
    );
  }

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
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[styles.content, { padding: spacing.md }]}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.help, { color: colors.textSecondary }]}>
        Reporting for {selected.societies?.name ?? 'your society'} · Flat {selected.flat}
      </Text>

      {verified.length > 1 ? (
        <View style={styles.chips}>
          {verified.map((row) => {
            const active = row.society_id === selected.society_id;
            return (
              <Pressable
                key={row.id}
                onPress={() => setSocietyId(row.society_id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                    borderRadius: radius.md,
                  },
                ]}
              >
                <Text style={{ color: active ? colors.textOnPrimary : colors.text }}>
                  {row.societies?.name ?? 'Society'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <Text style={[styles.label, { color: colors.textSecondary }]}>Category</Text>
      <View style={styles.chips}>
        {COMPLAINT_CATEGORIES.map((item) => {
          const active = item.id === category;
          return (
            <Pressable
              key={item.id}
              onPress={() => setCategory(item.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                  borderRadius: radius.md,
                },
              ]}
            >
              <Text style={{ color: active ? colors.textOnPrimary : colors.text }}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.label, { color: colors.textSecondary }]}>Title</Text>
      <TextInput
        style={inputStyle}
        placeholder="Brief description of the issue"
        placeholderTextColor={colors.textTertiary}
        value={title}
        onChangeText={setTitle}
      />

      <Text style={[styles.label, { color: colors.textSecondary }]}>Description</Text>
      <TextInput
        style={[inputStyle, styles.textarea]}
        placeholder="What happened, when it started, and any useful details"
        placeholderTextColor={colors.textTertiary}
        value={description}
        onChangeText={setDescription}
        multiline
      />

      <Text style={[styles.label, { color: colors.textSecondary }]}>Photo (optional)</Text>
      {imageUri ? (
        <View>
          <Image source={{ uri: imageUri }} style={[styles.preview, { borderRadius: radius.md }]} />
          <Button
            title="Remove photo"
            variant="ghost"
            onPress={() => {
              setImageUri(null);
              setImageBase64(null);
            }}
          />
        </View>
      ) : (
        <Pressable
          onPress={pickImage}
          style={[
            styles.photoBox,
            {
              borderColor: colors.border,
              backgroundColor: colors.surface,
              borderRadius: radius.md,
            },
          ]}
        >
          <Ionicons name="image-outline" size={28} color={colors.textTertiary} />
          <Text style={{ color: colors.textSecondary }}>Add a photo</Text>
        </Pressable>
      )}

      {error ? (
        <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
      ) : null}

      <Button title="Submit complaint" onPress={submit} loading={saving} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { gap: 10, paddingBottom: 40 },
  help: { fontSize: 15, lineHeight: 22 },
  label: { fontSize: 13, fontWeight: '600', marginTop: 6 },
  input: {
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  textarea: { minHeight: 120, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8 },
  photoBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    minHeight: 120,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  preview: { width: '100%', height: 180 },
  error: { fontSize: 14, lineHeight: 20, marginTop: 4 },
});
