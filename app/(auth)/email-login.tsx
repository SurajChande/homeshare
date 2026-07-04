/**
 * Sign-in screen — Email/Password tab and Phone/OTP tab.
 *
 * The landing screen (login.tsx) can deep-link here with
 *   params: { tab: 'phone' }
 * to open the phone tab directly.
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
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { useAuth } from '@/context/AuthContext';
import { getAuthErrorMessage } from '@/lib/auth-errors';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useTheme } from '@/lib/useTheme';

// ─── Phone helpers ────────────────────────────────────────────────────────────

/** Strip formatting chars and ensure a leading "+". */
function normalizePhone(raw: string): string {
  const stripped = raw.replace(/[\s\-\(\)\.]/g, '');
  return stripped.startsWith('+') ? stripped : `+${stripped}`;
}

const E164_REGEX = /^\+[1-9]\d{6,14}$/;

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function EmailLoginScreen() {
  const router = useRouter();
  const { signIn, sendPhoneOtp } = useAuth();
  const { colors, spacing, radius, shadow } = useTheme();

  // Allow the landing screen to pre-select the phone tab.
  const { tab: initialTab } = useLocalSearchParams<{ tab?: string }>();
  const [activeTab, setActiveTab] = useState<'email' | 'phone'>(
    initialTab === 'phone' ? 'phone' : 'email'
  );

  // Email state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Phone state
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);

  // ─── Email sign-in ──────────────────────────────────────────────────────────

  const onEmailLogin = async () => {
    if (!isSupabaseConfigured) {
      Alert.alert(
        'Setup required',
        'Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to .env'
      );
      return;
    }
    setLoading(true);
    try {
      await signIn(email.trim(), password);
    } catch (e: unknown) {
      Alert.alert('Login failed', getAuthErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  // ─── Phone OTP send ─────────────────────────────────────────────────────────

  const onSendPhoneOtp = async () => {
    if (!isSupabaseConfigured) {
      Alert.alert(
        'Setup required',
        'Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to .env'
      );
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
      // Use string URL to avoid Expo Router typed-route exhaustion before type regen.
      router.push(
        `/(auth)/verify-otp?phone=${encodeURIComponent(e164)}&mode=signin` as never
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
        {/* Back */}
        <Pressable
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace('/(auth)/login')
          }
          style={styles.backBtn}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>

        {/* Brand */}
        <View style={styles.brand}>
          <View
            style={[
              styles.logoMark,
              { backgroundColor: colors.primary, borderRadius: radius.md },
            ]}
          >
            <Text style={styles.logoLetter}>H</Text>
          </View>
          <Text style={[styles.brandName, { color: colors.text }]}>Welcome back</Text>
          <Text style={[styles.tagline, { color: colors.textSecondary }]}>
            Sign in to your Homeshare account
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
                  returnKeyType="next"
                />
              </View>

              <View>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Password</Text>
                <View>
                  <TextInput
                    style={[inputBase, { paddingRight: 48 }]}
                    placeholder="••••••••"
                    placeholderTextColor={colors.textTertiary}
                    secureTextEntry={!showPassword}
                    autoComplete="password"
                    value={password}
                    onChangeText={setPassword}
                    returnKeyType="done"
                    onSubmitEditing={onEmailLogin}
                  />
                  <Pressable
                    style={styles.eyeBtn}
                    onPress={() => setShowPassword((v) => !v)}
                    hitSlop={8}
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off' : 'eye'}
                      size={18}
                      color={colors.textSecondary}
                    />
                  </Pressable>
                </View>
              </View>

              <Link href="/(auth)/forgot-password" style={styles.forgotLink}>
                <Text style={[styles.forgotText, { color: colors.primary }]}>
                  Forgot password?
                </Text>
              </Link>

              <Button title="Sign in" onPress={onEmailLogin} loading={loading} />
            </View>
          ) : (
            /* ── Phone form ── */
            <View style={styles.fields}>
              <View>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  Phone number
                </Text>
                <TextInput
                  style={[
                    inputBase,
                    phoneError
                      ? { borderColor: colors.danger }
                      : null,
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
                  onSubmitEditing={onSendPhoneOtp}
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

              <Button title="Send code" onPress={onSendPhoneOtp} loading={loading} />
            </View>
          )}
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: colors.textSecondary }]}>
            Don't have an account?{' '}
          </Text>
          <Link href="/(auth)/signup">
            <Text style={[styles.footerLink, { color: colors.primary }]}>Sign up</Text>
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
  backBtn: {
    position: 'absolute',
    top: 56,
    left: 20,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: {
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
    paddingTop: 32,
  },
  logoMark: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  logoLetter: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  brandName: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 15,
    textAlign: 'center',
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
    paddingVertical: 14,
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
  eyeBtn: {
    position: 'absolute',
    right: 16,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  forgotLink: {
    alignSelf: 'flex-end',
  },
  forgotText: {
    fontSize: 14,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: { fontSize: 15 },
  footerLink: { fontSize: 15, fontWeight: '700' },
});
