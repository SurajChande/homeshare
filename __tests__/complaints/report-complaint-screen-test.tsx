import NewComplaintScreen from '@/app/complaints/new';
import { createComplaint } from '@/lib/api/complaints';
import { fetchMyMemberships } from '@/lib/api/societies';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

const mockUser = { id: 'user-1' };
const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({}),
  useRouter: () => ({ push: jest.fn(), back: mockBack, replace: jest.fn() }),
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
  createComplaint: jest.fn(),
  uploadComplaintImage: jest.fn(),
}));

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
}));

describe('report complaint screen', () => {
  beforeEach(() => {
    mockBack.mockReset();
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
    (createComplaint as jest.Mock).mockReset();
    (createComplaint as jest.Mock).mockResolvedValue({ id: 'cmp-1' });
  });

  it('submits a complaint for the verified society', async () => {
    const { getByPlaceholderText, getByText } = await render(<NewComplaintScreen />);

    await waitFor(() => {
      expect(getByText('Reporting for Green Acres · Flat A-101')).toBeTruthy();
    });

    const titleInput = getByPlaceholderText('Brief description of the issue');
    const descriptionInput = getByPlaceholderText(
      'What happened, when it started, and any useful details'
    );
    await fireEvent.changeText(titleInput, 'Leaking tap');
    await fireEvent.changeText(
      descriptionInput,
      'Kitchen tap has been dripping since Monday.'
    );
    await waitFor(() => {
      expect(titleInput.props.value).toBe('Leaking tap');
      expect(descriptionInput.props.value).toBe(
        'Kitchen tap has been dripping since Monday.'
      );
    });
    await fireEvent.press(getByText('Submit complaint'));

    await waitFor(() => {
      expect(createComplaint).toHaveBeenCalledWith({
        societyId: 'soc-1',
        reporterId: 'user-1',
        title: 'Leaking tap',
        description: 'Kitchen tap has been dripping since Monday.',
        category: 'plumbing',
        imagePath: null,
      });
    });
    await waitFor(() => {
      expect(getByText('Submit complaint')).toBeTruthy();
    });
  });

  it('shows a validation message when the title is too short', async () => {
    const { getByPlaceholderText, getByText } = await render(<NewComplaintScreen />);

    await waitFor(() => {
      expect(getByText('Reporting for Green Acres · Flat A-101')).toBeTruthy();
    });

    await fireEvent.changeText(getByPlaceholderText('Brief description of the issue'), 'Hi');
    await fireEvent.changeText(
      getByPlaceholderText('What happened, when it started, and any useful details'),
      'Kitchen tap has been dripping since Monday.'
    );
    await fireEvent.press(getByText('Submit complaint'));

    await waitFor(() => {
      expect(getByText('Title must be at least 3 characters.')).toBeTruthy();
    });
    expect(createComplaint).not.toHaveBeenCalled();
  });

  it('shows the submit error when creating the complaint fails', async () => {
    (createComplaint as jest.Mock).mockRejectedValue({
      message: 'new row violates row-level security policy',
    });
    const { getByPlaceholderText, getByText } = await render(<NewComplaintScreen />);

    await waitFor(() => {
      expect(getByText('Reporting for Green Acres · Flat A-101')).toBeTruthy();
    });

    await fireEvent.changeText(getByPlaceholderText('Brief description of the issue'), 'Leaking tap');
    await fireEvent.changeText(
      getByPlaceholderText('What happened, when it started, and any useful details'),
      'Kitchen tap has been dripping since Monday.'
    );
    await fireEvent.press(getByText('Submit complaint'));

    await waitFor(() => {
      expect(getByText('new row violates row-level security policy')).toBeTruthy();
    });
  });
});
