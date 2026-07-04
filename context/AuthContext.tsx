import { ensureProfile } from '@/lib/api/profiles';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/lib/types';
import type { Session, User } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';

export type SignUpResult = {
  needsEmailConfirmation: boolean;
};

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isAdmin: boolean;
  loading: boolean;
  isRecoveryMode: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  clearRecoveryMode: () => void;
  markRecoveryMode: () => void;
  /** Send an SMS OTP to the given E.164 phone number via Supabase → Twilio. */
  sendPhoneOtp: (phone: string) => Promise<void>;
  /**
   * Verify the SMS OTP and sign the user in.
   * Pass `displayName` on first-time phone sign-ups so the profile is created
   * with the correct name.
   */
  verifyPhoneOtp: (phone: string, token: string, displayName?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);

  const loadProfile = useCallback(async (user: User) => {
    try {
      const p = await ensureProfile(
        user.id,
        user.user_metadata?.display_name as string | undefined
      );
      setProfile(p);
    } catch {
      // Profile issues should not block auth
      setProfile(null);
    }
  }, []);

  const applySession = useCallback(
    async (next: Session | null) => {
      setSession(next);
      if (next?.user) {
        await loadProfile(next.user);
      } else {
        setProfile(null);
      }
    },
    [loadProfile]
  );

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      applySession(s).finally(() => setLoading(false));
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryMode(true);
      }
      applySession(s);
    });

    return () => sub.subscription.unsubscribe();
  }, [applySession]);

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw error;
    if (!data.session) {
      throw new Error('No session returned. Check if email confirmation is required.');
    }
    await applySession(data.session);
  };

  const signUp = async (
    email: string,
    password: string,
    displayName: string
  ): Promise<SignUpResult> => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { display_name: displayName } },
    });
    if (error) throw error;

    if (data.session) {
      await applySession(data.session);
      return { needsEmailConfirmation: false };
    }

    return { needsEmailConfirmation: true };
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    await applySession(null);
  };

  const resetPassword = async (email: string) => {
    // On web the custom scheme homeshare:// is not navigable — use the actual origin.
    const redirectTo =
      Platform.OS === 'web'
        ? `${window.location.origin}/reset-password-confirm`
        : 'homeshare:///reset-password-confirm';
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo,
    });
    if (error) throw error;
  };

  const clearRecoveryMode = () => setIsRecoveryMode(false);
  const markRecoveryMode = () => setIsRecoveryMode(true);

  const refreshProfile = async () => {
    if (session?.user) await loadProfile(session.user);
  };

  const sendPhoneOtp = async (phone: string) => {
    const { error } = await supabase.auth.signInWithOtp({ phone });
    if (error) throw error;
  };

  const verifyPhoneOtp = async (
    phone: string,
    token: string,
    displayName?: string
  ) => {
    const { data, error } = await supabase.auth.verifyOtp({
      phone,
      token,
      type: 'sms',
    });
    if (error) throw error;
    if (!data.session) throw new Error('No session returned after OTP verification.');

    // For phone sign-ups that provide a display name, persist it in user metadata
    // before loading the profile so ensureProfile() creates the row with the
    // correct name rather than defaulting to 'User'.
    if (displayName) {
      try {
        await supabase.auth.updateUser({ data: { display_name: displayName } });
      } catch {
        // Non-critical — the user can update their name in profile settings.
      }
    }

    // Re-fetch the session so applySession receives the latest user metadata.
    const { data: fresh } = await supabase.auth.getSession();
    await applySession(fresh.session ?? data.session);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        isAdmin: profile?.is_admin === true,
        loading,
        isRecoveryMode,
        signIn,
        signUp,
        signOut,
        resetPassword,
        refreshProfile,
        clearRecoveryMode,
        markRecoveryMode,
        sendPhoneOtp,
        verifyPhoneOtp,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
