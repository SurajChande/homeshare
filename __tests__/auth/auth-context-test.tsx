import { AuthProvider, useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { act, render, waitFor } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: jest.fn(),
      onAuthStateChange: jest.fn(),
      signInWithPassword: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
      resetPasswordForEmail: jest.fn(),
      signInWithOtp: jest.fn(),
      verifyOtp: jest.fn(),
      updateUser: jest.fn(),
    },
  },
  isSupabaseConfigured: true,
}));

jest.mock('@/lib/api/profiles', () => ({
  ensureProfile: jest.fn(async (id: string, displayName?: string) => ({
    id,
    display_name: displayName ?? 'User',
    avatar_url: null,
    city: null,
    is_admin: false,
    created_at: '2026-01-01T00:00:00.000Z',
  })),
}));

const auth = supabase.auth as unknown as {
  getSession: jest.Mock;
  onAuthStateChange: jest.Mock;
  signInWithPassword: jest.Mock;
  signUp: jest.Mock;
  signOut: jest.Mock;
};

function Probe({
  onReady,
}: {
  onReady: (value: ReturnType<typeof useAuth>) => void;
}) {
  const value = useAuth();
  onReady(value);
  return (
    <>
      <Text>{value.loading ? 'loading' : 'ready'}</Text>
      <Text>{value.session ? 'signed-in' : 'signed-out'}</Text>
      <Pressable onPress={() => value.signIn(' renter@example.com ', 'secret')}>
        <Text>sign-in</Text>
      </Pressable>
    </>
  );
}

describe('AuthContext signup and login', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    auth.getSession.mockResolvedValue({ data: { session: null } });
    auth.onAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: jest.fn() } },
    });
  });

  it('starts signed out when there is no session', async () => {
    const { getByText } = await render(
      <AuthProvider>
        <Probe onReady={() => undefined} />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(getByText('ready')).toBeTruthy();
      expect(getByText('signed-out')).toBeTruthy();
    });
  });

  it('signs in with trimmed email and password', async () => {
    const session = {
      access_token: 'token',
      user: { id: 'user-1', user_metadata: { display_name: 'Renter' } },
    };
    auth.signInWithPassword.mockResolvedValue({
      data: { session },
      error: null,
    });

    let authValue: ReturnType<typeof useAuth> | null = null;
    await render(
      <AuthProvider>
        <Probe onReady={(value) => { authValue = value; }} />
      </AuthProvider>
    );

    await waitFor(() => expect(authValue?.loading).toBe(false));

    await act(async () => {
      await authValue!.signIn(' renter@example.com ', 'secret');
    });

    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'renter@example.com',
      password: 'secret',
    });
    await waitFor(() => expect(authValue?.session).toEqual(session));
  });

  it('throws when login returns no session', async () => {
    auth.signInWithPassword.mockResolvedValue({
      data: { session: null },
      error: null,
    });

    let authValue: ReturnType<typeof useAuth> | null = null;
    await render(
      <AuthProvider>
        <Probe onReady={(value) => { authValue = value; }} />
      </AuthProvider>
    );
    await waitFor(() => expect(authValue?.loading).toBe(false));

    await expect(authValue!.signIn('a@example.com', 'secret')).rejects.toThrow(
      'No session returned'
    );
  });

  it('signs up and reports when email confirmation is required', async () => {
    auth.signUp.mockResolvedValue({
      data: { session: null },
      error: null,
    });

    let authValue: ReturnType<typeof useAuth> | null = null;
    await render(
      <AuthProvider>
        <Probe onReady={(value) => { authValue = value; }} />
      </AuthProvider>
    );
    await waitFor(() => expect(authValue?.loading).toBe(false));

    let result: { needsEmailConfirmation: boolean } | undefined;
    await act(async () => {
      result = await authValue!.signUp('new@example.com', 'secret', 'New User');
    });

    expect(auth.signUp).toHaveBeenCalledWith({
      email: 'new@example.com',
      password: 'secret',
      options: { data: { display_name: 'New User' } },
    });
    expect(result).toEqual({ needsEmailConfirmation: true });
  });

  it('signs up and applies the session when confirmation is not required', async () => {
    const session = {
      access_token: 'token',
      user: { id: 'user-2', user_metadata: { display_name: 'Owner' } },
    };
    auth.signUp.mockResolvedValue({
      data: { session },
      error: null,
    });

    let authValue: ReturnType<typeof useAuth> | null = null;
    await render(
      <AuthProvider>
        <Probe onReady={(value) => { authValue = value; }} />
      </AuthProvider>
    );
    await waitFor(() => expect(authValue?.loading).toBe(false));

    let result: { needsEmailConfirmation: boolean } | undefined;
    await act(async () => {
      result = await authValue!.signUp('owner@example.com', 'secret', 'Owner');
    });

    expect(result).toEqual({ needsEmailConfirmation: false });
    await waitFor(() => expect(authValue?.profile?.display_name).toBe('Owner'));
  });
});
