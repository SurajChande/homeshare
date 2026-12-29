import ProfileScreen from '@/app/(tabs)/profile';
import { fetchMyMemberships } from '@/lib/api/societies';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn(), replace: jest.fn() }),
  useFocusEffect: (effect: () => void) => {
    const React = require('react');
    React.useEffect(() => effect(), [effect]);
  },
}));

jest.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'user-1', email: 'resident@example.test' },
    profile: { display_name: 'Resident', city: 'Pune' },
    signOut: jest.fn(),
    refreshProfile: jest.fn(),
  }),
}));

jest.mock('@/lib/api/profiles', () => ({
  updateProfile: jest.fn(),
}));

jest.mock('@/lib/api/societies', () => ({
  fetchMyMemberships: jest.fn(),
}));

jest.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: true,
}));

jest.mock('@/components/FloatingTabBar', () => ({
  FLOATING_TAB_BAR_HEIGHT: 72,
}));

describe('profile screen', () => {
  beforeEach(() => {
    mockPush.mockReset();
    (fetchMyMemberships as jest.Mock).mockResolvedValue([
      {
        id: 'mem-1',
        society_id: 'soc-1',
        user_id: 'user-1',
        flat: 'A-101',
        role: 'resident',
        status: 'verified',
        created_at: '2026-01-01T00:00:00.000Z',
        societies: { id: 'soc-1', name: 'Green Acres', city: 'Pune', ward: 'Kothrud' },
      },
    ]);
  });

  it('shows messages and the earlier society actions', async () => {
    const { getByText, queryByText } = await render(<ProfileScreen />);

    await waitFor(() => {
      expect(getByText('Join a society')).toBeTruthy();
      expect(getByText('Complaints')).toBeTruthy();
      expect(getByText('Report a complaint')).toBeTruthy();
    });
    expect(getByText('Chats from your bookings')).toBeTruthy();
    expect(queryByText('Review join requests')).toBeNull();

    await fireEvent.press(getByText('Chats from your bookings'));
    expect(mockPush).toHaveBeenCalledWith('/messages');
    await fireEvent.press(getByText('Join a society'));
    expect(mockPush).toHaveBeenCalledWith('/society/join');
  });
});
