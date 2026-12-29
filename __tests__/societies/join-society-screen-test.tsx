import JoinSocietyScreen from '@/app/society/[id]';
import { fetchMembershipForSociety, fetchSociety, requestToJoin } from '@/lib/api/societies';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

const mockUser = { id: 'user-1' };

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'soc-1' }),
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn() }),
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
  fetchSociety: jest.fn(),
  fetchMembershipForSociety: jest.fn(),
  requestToJoin: jest.fn(),
  leaveSociety: jest.fn(),
}));

describe('join society screen', () => {
  beforeEach(() => {
    (fetchSociety as jest.Mock).mockResolvedValue({
      id: 'soc-1',
      name: 'Green Acres',
      ward: 'Kothrud',
      city: 'Pune',
      created_at: '2026-01-01T00:00:00.000Z',
    });
    (fetchMembershipForSociety as jest.Mock).mockResolvedValue(null);
    (requestToJoin as jest.Mock).mockResolvedValue({
      id: 'mem-1',
      society_id: 'soc-1',
      user_id: 'user-1',
      flat: 'A-101',
      role: 'resident',
      status: 'pending',
      created_at: '2026-01-01T00:00:00.000Z',
    });
  });

  it('sends a pending join request with the flat number', async () => {
    const { getByPlaceholderText, getByText } = await render(<JoinSocietyScreen />);

    await waitFor(() => {
      expect(getByText('Green Acres')).toBeTruthy();
    });

    const flatInput = getByPlaceholderText('e.g. A-101');
    fireEvent.changeText(flatInput, 'A-101');
    await waitFor(() => {
      expect(flatInput.props.value).toBe('A-101');
    });
    fireEvent.press(getByText('Request to join'));

    await waitFor(() => {
      expect(requestToJoin).toHaveBeenCalledWith({
        userId: 'user-1',
        societyId: 'soc-1',
        flat: 'A-101',
      });
      expect(getByText('pending')).toBeTruthy();
    });
  });
});
