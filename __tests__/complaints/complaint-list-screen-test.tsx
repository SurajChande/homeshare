import ComplaintsScreen from '@/app/complaints/index';
import { fetchComplaints } from '@/lib/api/complaints';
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

jest.mock('@/lib/api/complaints', () => ({
  fetchComplaints: jest.fn(),
}));

const complaint = {
  id: 'cmp-1',
  society_id: 'soc-1',
  reporter_id: 'user-2',
  title: 'Leaking tap',
  description: 'Kitchen tap has been dripping since Monday.',
  category: 'plumbing',
  status: 'reported',
  assigned_to: null,
  due_date: null,
  cost_paise: null,
  households_affected: 1,
  image_path: null,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
  reporter: { id: 'user-2', display_name: 'Asha' },
};

describe('complaint list screen', () => {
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
    (fetchComplaints as jest.Mock).mockResolvedValue([complaint]);
  });

  it('shows society complaints and opens a complaint', async () => {
    const { getByText, getAllByText } = await render(<ComplaintsScreen />);

    await waitFor(() => {
      expect(getByText('Leaking tap')).toBeTruthy();
      expect(getAllByText('Reported').length).toBeGreaterThan(0);
    });

    fireEvent.press(getByText('Leaking tap'));
    expect(mockPush).toHaveBeenCalledWith('/complaints/cmp-1');
  });

  it('filters to the signed-in reporter when Mine is selected', async () => {
    const { getByText } = await render(<ComplaintsScreen />);

    await waitFor(() => {
      expect(getByText('Leaking tap')).toBeTruthy();
    });

    fireEvent.press(getByText('Mine'));

    await waitFor(() => {
      expect(fetchComplaints).toHaveBeenCalledWith({
        reporterId: 'user-1',
        status: undefined,
        category: undefined,
      });
    });
  });
});
