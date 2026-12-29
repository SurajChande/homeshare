import ComplaintDetailScreen from '@/app/complaints/[id]';
import {
  fetchComplaintById,
  fetchComplaintHistory,
  getComplaintImageUrl,
} from '@/lib/api/complaints';
import { render, waitFor } from '@testing-library/react-native';

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'cmp-1' }),
  useFocusEffect: (effect: () => void) => {
    const React = require('react');
    React.useEffect(() => effect(), [effect]);
  },
}));

jest.mock('@/lib/api/complaints', () => ({
  fetchComplaintById: jest.fn(),
  fetchComplaintHistory: jest.fn(),
  getComplaintImageUrl: jest.fn(),
}));

describe('complaint detail screen', () => {
  beforeEach(() => {
    (fetchComplaintById as jest.Mock).mockResolvedValue({
      id: 'cmp-1',
      society_id: 'soc-1',
      reporter_id: 'user-2',
      title: 'Leaking tap',
      description: 'Kitchen tap has been dripping since Monday.',
      category: 'plumbing',
      status: 'in_progress',
      assigned_to: 'user-3',
      due_date: '2026-01-10',
      cost_paise: 25000,
      households_affected: 2,
      image_path: 'soc-1/user-2/tap.jpg',
      created_at: '2026-01-01T00:00:00.000Z',
      updated_at: '2026-01-02T00:00:00.000Z',
      societies: { id: 'soc-1', name: 'Green Acres' },
      reporter: { id: 'user-2', display_name: 'Asha' },
      assignee: { id: 'user-3', display_name: 'Committee member' },
    });
    (fetchComplaintHistory as jest.Mock).mockResolvedValue([
      {
        id: 1,
        complaint_id: 'cmp-1',
        status: 'reported',
        changed_by: 'user-2',
        changed_at: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 2,
        complaint_id: 'cmp-1',
        status: 'in_progress',
        changed_by: 'user-3',
        changed_at: '2026-01-02T00:00:00.000Z',
      },
    ]);
    (getComplaintImageUrl as jest.Mock).mockResolvedValue('https://signed.example/tap.jpg');
  });

  it('shows complaint details, assignment, and status history', async () => {
    const { getByText } = await render(<ComplaintDetailScreen />);

    await waitFor(() => {
      expect(getByText('Leaking tap')).toBeTruthy();
      expect(getByText('Kitchen tap has been dripping since Monday.')).toBeTruthy();
      expect(getByText('Reported by Asha')).toBeTruthy();
      expect(getByText('Assigned to Committee member')).toBeTruthy();
      expect(getByText('Due 2026-01-10')).toBeTruthy();
      expect(getByText('Status history')).toBeTruthy();
    });
  });
});
