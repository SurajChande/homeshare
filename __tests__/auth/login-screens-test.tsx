import EmailLoginScreen from '@/app/(auth)/email-login';
import SignupScreen from '@/app/(auth)/signup';
import { render } from '@testing-library/react-native';

jest.mock('expo-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => children,
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
  useLocalSearchParams: () => ({}),
}));

jest.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    signIn: jest.fn(),
    signUp: jest.fn(),
    sendPhoneOtp: jest.fn(),
  }),
}));

jest.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: true,
}));

describe('auth screens', () => {
  it('renders email login', async () => {
    const { getByText, getByPlaceholderText } = await render(<EmailLoginScreen />);
    expect(getByText('Welcome back')).toBeTruthy();
    expect(getByPlaceholderText('you@example.com')).toBeTruthy();
    expect(getByText('Sign in')).toBeTruthy();
  });

  it('renders email signup', async () => {
    const { getAllByText, getByPlaceholderText } = await render(<SignupScreen />);
    expect(getAllByText('Create account').length).toBeGreaterThan(0);
    expect(getByPlaceholderText('Jane Smith')).toBeTruthy();
    expect(getByPlaceholderText('you@example.com')).toBeTruthy();
  });
});
