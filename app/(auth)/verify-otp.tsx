/**
 * Reusable SMS OTP verification screen.
 *
 * Consumed by:
 *  - Phone sign-in  (mode=signin)
 *  - Phone sign-up  (mode=signup, displayName provided)
 *
 * Navigation params (via Expo Router search-params):
 *  phone        – E.164 phone number, e.g. "+14155552671"
 *  mode         – "signin" | "signup"
 *  displayName  – (signup only) the user's chosen display name
 */

import { useAuth } from '@/context/AuthContext';
import { getAuthErrorMessage } from '@/lib/auth-errors';
import { useTheme } from '@/lib/useTheme';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

const CODE_LENGTH = 6;

export default function VerifyOtpScreen() {
  const router = useRouter();
  const { sendPhoneOtp, verifyPhoneOtp } = useAuth();
  const { colors, spacing, radius, shadow } = useTheme();

  const { phone, mode, displayName } = useLocalSearchParams<{
    phone: string;
    mode: 'signin' | 'signup';
    displayName?: string;
  }>();

  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(''));
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [resending, setResending] = useState(false);

  const inputRefs = useRef<(TextInput | null)[]>(Array(CODE_LENGTH).fill(null));
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ─── Countdown ──────────────────────────────────────────────────────────────

  const startCountdown = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setSecondsLeft(60);
    timerRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          timerRef.current = null;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  useEffect(() => {
    startCountdown();
    // Focus first box after brief mount delay
    const t = setTimeout(() => inputRefs.current[0]?.focus(), 350);
    return () => {
      clearTimeout(t);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [startCountdown]);

  // ─── Auto-verify once all 6 digits filled ───────────────────────────────────

  useEffect(() => {
    if (digits.every((d) => d.length === 1)) {
      handleVerify(digits.join(''));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [digits]);

  // ─── Digit input handling ────────────────────────────────────────────────────

  const handleChange = (value: string, index: number) => {
    setError(null);

    // Paste detection: if >1 character arrives, try to distribute across boxes
    if (value.length > 1) {
      const pasted = value.replace(/\D/g, '').slice(0, CODE_LENGTH);
      if (pasted.length > 0) {
        const next = [...digits];
        for (let i = 0; i < CODE_LENGTH; i++) {
          next[i] = pasted[i] ?? '';
        }
        setDigits(next);
        const lastFilled = Math.min(pasted.length - 1, CODE_LENGTH - 1);
        inputRefs.current[lastFilled]?.focus();
      }
      return;
    }

    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[index] = digit;
    setDigits(next);

    if (digit && index < CODE_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (
    event: { nativeEvent: { key: string } },
    index: number
  ) => {
    if (event.nativeEvent.key === 'Backspace' && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = '';
      setDigits(next);
      inputRefs.current[index - 1]?.focus();
    }
  };

  // ─── Verify ─────────────────────────────────────────────────────────────────

  const handleVerify = async (token: string) => {
    if (token.length !== CODE_LENGTH || verifying) return;

    setVerifying(true);
    setError(null);
    try {
      await verifyPhoneOtp(phone, token, displayName);
      // AuthGate in _layout.tsx detects the new session and redirects to /(tabs).
    } catch (e: unknown) {
      const msg = getAuthErrorMessage(e);
      setError(msg);
      // Clear code so user can re-enter
      setDigits(Array(CODE_LENGTH).fill(''));
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    } finally {
      setVerifying(false);
    }
  };

  // ─── Resend ──────────────────────────────────────────────────────────────────

  const handleResend = async () => {
    if (secondsLeft > 0 || resending) return;
    setResending(true);
    setError(null);
    setDigits(Array(CODE_LENGTH).fill(''));
    try {
      await sendPhoneOtp(phone);
      startCountdown();
    } catch (e: unknown) {
      setError(getAuthErrorMessage(e));
    } finally {
      setResending(false);
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    }
  };

  // ─── Derived ─────────────────────────────────────────────────────────────────

  const maskedPhone = phone
    ? phone.slice(0, -4).replace(/\d/g, '•') + phone.slice(-4)
    : '';

  const canResend = secondsLeft === 0 && !resending;

  // ─── Render ──────────────────────────────────────────────────────────────────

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
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/login'))}
          style={styles.backBtn}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>

        {/* Brand */}
        <View style={styles.brand}>
          <View style={[styles.iconWrap, { backgroundColor: colors.primaryMuted, borderRadius: radius.md }]}>
            <Ionicons name="phone-portrait-outline" size={28} color={colors.primary} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Enter the code</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            We sent a 6-digit code to{'\n'}
            <Text style={{ color: colors.text, fontWeight: '700' }}>{maskedPhone}</Text>
          </Text>
        </View>

        {/* Code boxes */}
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
          <View style={styles.boxRow}>
            {digits.map((digit, index) => {
              const isFocused = false; // focus state handled by border colour below
              void isFocused;
              return (
                <TextInput
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  style={[
                    styles.box,
                    {
                      borderColor: digit ? colors.primary : colors.border,
                      backgroundColor: colors.background,
                      color: colors.text,
                      borderRadius: radius.sm,
                    },
                    error ? { borderColor: colors.danger } : null,
                  ]}
                  value={digit}
                  onChangeText={(v) => handleChange(v, index)}
                  onKeyPress={(e) => handleKeyPress(e, index)}
                  keyboardType="number-pad"
                  maxLength={6} // allow 6 for paste detection
                  selectTextOnFocus
                  accessibilityLabel={`Digit ${index + 1}`}
                  editable={!verifying}
                />
              );
            })}
          </View>

          {/* Error */}
          {error ? (
            <View style={styles.errorRow}>
              <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
              <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            </View>
          ) : null}

          {/* Verify button (shown while loading or if user hasn't filled all boxes) */}
          {verifying ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                Verifying…
              </Text>
            </View>
          ) : null}
        </View>

        {/* Resend */}
        <View style={styles.resendRow}>
          {secondsLeft > 0 ? (
            <Text style={[styles.resendHint, { color: colors.textSecondary }]}>
              Resend code in{' '}
              <Text style={{ color: colors.text, fontWeight: '600' }}>
                {secondsLeft}s
              </Text>
            </Text>
          ) : (
            <Pressable
              onPress={handleResend}
              disabled={!canResend}
              accessibilityRole="button"
              accessibilityLabel="Resend code"
            >
              {resending ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text
                  style={[
                    styles.resendBtn,
                    { color: canResend ? colors.primary : colors.textTertiary },
                  ]}
                >
                  Resend code
                </Text>
              )}
            </Pressable>
          )}
        </View>

        {/* Help text */}
        <Text style={[styles.helpText, { color: colors.textTertiary }]}>
          Check your messages app. The code expires in 10 minutes.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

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
    gap: 10,
    paddingTop: 32,
  },
  iconWrap: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
  card: {
    padding: 24,
    borderWidth: 1,
    gap: 20,
  },
  boxRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  box: {
    width: 48,
    height: 56,
    borderWidth: 2,
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '700',
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    justifyContent: 'center',
  },
  errorText: {
    fontSize: 14,
    fontWeight: '500',
    flexShrink: 1,
    textAlign: 'center',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 14,
  },
  resendRow: {
    alignItems: 'center',
  },
  resendHint: {
    fontSize: 14,
  },
  resendBtn: {
    fontSize: 15,
    fontWeight: '700',
  },
  helpText: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
});
