/**
 * Sign-up screen — Email/Password tab and Phone/OTP tab.
 *
 * Email registration: existing email + password + display-name flow.
 * Phone registration: display-name + phone → OTP sent → verify-otp screen.
 */

import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { useAuth } from '@/context/AuthContext';
import { getAuthErrorMessage } from '@/lib/auth-errors';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useTheme } from '@/lib/useTheme';

// ─── Phone helpers ────────────────────────────────────────────────────────────

function normalizePhone(raw: string): string {
  const stripped = raw.replace(/[\s\-\(\)\.]/g, '');
  return stripped.startsWith('+') ? stripped : `+${stripped}`;
}

const E164_REGEX = /^\+[1-9]\d{6,14}$/;

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function SignupScreen() {
  const router = useRouter();
  const { signUp, sendPhoneOtp } = useAuth();
  const { colors, spacing, radius, shadow } = useTheme();

  const [activeTab, setActiveTab] = useState<'email' | 'phone'>('email');

  // Email fields
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Phone fields
  const [phoneName, setPhoneName] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);

  // ─── Email sign-up ──────────────────────────────────────────────────────────

  const onEmailSignup = async () => {
    if (!isSupabaseConfigured) {
      Alert.alert('Setup required', 'Configure Supabase env vars in .env first.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Password too short', 'Use at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      const { needsEmailConfirmation } = await signUp(
        email.trim(),
        password,
        displayName.trim() || 'User'
      );
      if (needsEmailConfirmation) {
        Alert.alert(
          'Confirm your email',
          'We sent a confirmation link to your inbox. Click it, then return here to log in.'
        );
      }
    } catch (e: unknown) {
      Alert.alert('Sign up failed', getAuthErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  // ─── Phone OTP send ─────────────────────────────────────────────────────────

  const onPhoneSignup = async () => {
    if (!isSupabaseConfigured) {
      Alert.alert('Setup required', 'Configure Supabase env vars in .env first.');
      return;
    }

    const e164 = normalizePhone(phone.trim());
    if (!E164_REGEX.test(e164)) {
      setPhoneError('Enter a valid number with country code — e.g. +14155552671');
      return;
    }
    setPhoneError(null);
    setLoading(true);
    try {
      await sendPhoneOtp(e164);
      const name = encodeURIComponent(phoneName.trim() || 'User');
      router.push(
        `/(auth)/verify-otp?phone=${encodeURIComponent(e164)}&mode=signup&displayName=${name}` as never
      );
    } catch (e: unknown) {
      Alert.alert('Could not send code', getAuthErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  // ─── Shared styles ──────────────────────────────────────────────────────────

  const inputBase = {
    ...styles.input,
    backgroundColor: colors.background,
    borderColor: colors.border,
    color: colors.text,
    borderRadius: radius.md,
  };

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <KeyboardAvoidingView
      style={[styles.outer, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.container, { paddingHorizontal: spacing.lg }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Create account</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Join your neighborhood on Homeshare.
          </Text>
        </View>

        {/* Tab switcher */}
        <View
          style={[
            styles.tabRow,
            { backgroundColor: colors.surfaceSubtle, borderRadius: radius.sm },
          ]}
        >
          <Pressable
            onPress={() => setActiveTab('email')}
            style={[
              styles.tab,
              activeTab === 'email' && {
                backgroundColor: colors.surface,
                borderRadius: radius.xs,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.08,
                shadowRadius: 4,
                elevation: 2,
              },
            ]}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'email' }}
          >
            <Ionicons
              name="mail-outline"
              size={15}
              color={activeTab === 'email' ? colors.primary : colors.textSecondary}
            />
            <Text
              style={[
                styles.tabLabel,
                { color: activeTab === 'email' ? colors.text : colors.textSecondary },
              ]}
            >
              Email
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('phone')}
            style={[
              styles.tab,
              activeTab === 'phone' && {
                backgroundColor: colors.surface,
                borderRadius: radius.xs,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.08,
                shadowRadius: 4,
                elevation: 2,
              },
            ]}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'phone' }}
          >
            <Ionicons
              name="call-outline"
              size={15}
              color={activeTab === 'phone' ? colors.primary : colors.textSecondary}
            />
            <Text
              style={[
                styles.tabLabel,
                { color: activeTab === 'phone' ? colors.text : colors.textSecondary },
              ]}
            >
              Phone
            </Text>
          </Pressable>
        </View>

        {/* Form card */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderRadius: radius.lg,
              borderColor: colors.border,
            },
            shadow.md,
          ]}
        >
          {activeTab === 'email' ? (
            /* ── Email form ── */
            <View style={styles.fields}>
              <View>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Your name</Text>
                <TextInput
                  style={inputBase}
                  placeholder="Jane Smith"
                  placeholderTextColor={colors.textTertiary}
                  value={displayName}
                  onChangeText={setDisplayName}
                />
              </View>
              <View>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Email</Text>
                <TextInput
                  style={inputBase}
                  placeholder="you@example.com"
                  placeholderTextColor={colors.textTertiary}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                  value={email}
                  onChangeText={setEmail}
                />
              </View>
              <View>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Password</Text>
                <TextInput
                  style={inputBase}
                  placeholder="Minimum 6 characters"
                  placeholderTextColor={colors.textTertiary}
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                />
              </View>

              <Button
                title="Create account"
                onPress={onEmailSignup}
                loading={loading}
                style={styles.submitBtn}
              />
            </View>
          ) : (
            /* ── Phone form ── */
            <View style={styles.fields}>
              <View>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Your name</Text>
                <TextInput
                  style={inputBase}
                  placeholder="Jane Smith"
                  placeholderTextColor={colors.textTertiary}
                  value={phoneName}
                  onChangeText={setPhoneName}
                />
              </View>
              <View>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  Phone number
                </Text>
                <TextInput
                  style={[
                    inputBase,
                    phoneError ? { borderColor: colors.danger } : null,
                  ]}
                  placeholder="+1 415 555 2671"
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="phone-pad"
                  autoComplete="tel"
                  value={phone}
                  onChangeText={(v) => {
                    setPhone(v);
                    if (phoneError) setPhoneError(null);
                  }}
                  returnKeyType="done"
                  onSubmitEditing={onPhoneSignup}
                />
                {phoneError ? (
                  <Text style={[styles.fieldError, { color: colors.danger }]}>
                    {phoneError}
                  </Text>
                ) : (
                  <Text style={[styles.fieldHint, { color: colors.textTertiary }]}>
                    Include country code, e.g. +14155552671
                  </Text>
                )}
              </View>

              <Button
                title="Send verification code"
                onPress={onPhoneSignup}
                loading={loading}
                style={styles.submitBtn}
              />
            </View>
          )}
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: colors.textSecondary }]}>
            Already have an account?{' '}
          </Text>
          <Link href="/(auth)/login">
            <Text style={[styles.footerLink, { color: colors.primary }]}>Log in</Text>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  outer: { flex: 1 },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 48,
    gap: 24,
  },
  header: {
    gap: 6,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 23,
  },
  // Tab switcher
  tabRow: {
    flexDirection: 'row',
    padding: 4,
    gap: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    gap: 6,
  },
  tabLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  // Form card
  card: {
    padding: 24,
    borderWidth: 1,
    gap: 20,
  },
  fields: {
    gap: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 16,
  },
  fieldError: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
  },
  fieldHint: {
    fontSize: 12,
    marginTop: 4,
  },
  submitBtn: {
    marginTop: 4,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 15,
  },
  footerLink: {
    fontSize: 15,
    fontWeight: '700',
  },
});
