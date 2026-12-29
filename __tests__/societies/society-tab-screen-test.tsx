import SocietyTabScreen from '@/app/(tabs)/society';
import { fetchMyMemberships } from '@/lib/api/societies';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

const mockUser = { id: 'user-1' };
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
    user: mockUser,
  }),
}));

jest.mock('@/lib/api/societies', () => ({
  fetchMyMemberships: jest.fn(),
}));

jest.mock('@/components/FloatingTabBar', () => ({
  FLOATING_TAB_BAR_HEIGHT: 72,
}));

describe('society tab screen', () => {
  beforeEach(() => {
    mockPush.mockReset();
    (fetchMyMemberships as jest.Mock).mockResolvedValue([]);
  });

  it('shows join a society and hides complaints until membership is verified', async () => {
    const { getByText, queryByText } = await render(<SocietyTabScreen />);

    await waitFor(() => {
      expect(getByText('Join a society')).toBeTruthy();
    });
    expect(queryByText('Complaints')).toBeNull();
    expect(queryByText('Report a complaint')).toBeNull();
    expect(queryByText('Review join requests')).toBeNull();

    await fireEvent.press(getByText('Join a society'));
    expect(mockPush).toHaveBeenCalledWith('/society/join');
  });

  it('shows complaints actions for a verified member', async () => {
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

    const { getByText } = await render(<SocietyTabScreen />);

    await waitFor(() => {
      expect(getByText('Complaints')).toBeTruthy();
      expect(getByText('Report a complaint')).toBeTruthy();
    });

    await fireEvent.press(getByText('Complaints'));
    expect(mockPush).toHaveBeenCalledWith('/complaints');
    await fireEvent.press(getByText('Report a complaint'));
    expect(mockPush).toHaveBeenCalledWith('/complaints/new');
  });
});
