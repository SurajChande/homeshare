import {
  createComplaint,
  fetchComplaintById,
  fetchComplaintHistory,
  fetchComplaints,
  getComplaintImageUrl,
  uploadComplaintImage,
} from '@/lib/api/complaints';
import { supabase } from '@/lib/supabase';
import { mockQuery } from '../../test-utils/supabaseMock';

jest.mock('expo-file-system/legacy', () => ({
  readAsStringAsync: jest.fn(async () => 'aGVsbG8='),
  EncodingType: { Base64: 'base64' },
}));

jest.mock('base64-arraybuffer', () => ({
  decode: jest.fn(() => new ArrayBuffer(4)),
}));

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: jest.fn(),
    storage: { from: jest.fn() },
  },
}));

const from = supabase.from as jest.Mock;
const storageFrom = supabase.storage.from as jest.Mock;

const complaint = {
  id: 'cmp-1',
  society_id: 'soc-1',
  reporter_id: 'user-1',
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
};

describe('complaints API', () => {
  beforeEach(() => {
    from.mockReset();
    storageFrom.mockReset();
    const readAsStringAsync = jest.requireMock('expo-file-system/legacy')
      .readAsStringAsync as jest.Mock;
    readAsStringAsync.mockClear();
    readAsStringAsync.mockResolvedValue('aGVsbG8=');
  });

  it('rejects a short title before inserting', async () => {
    await expect(
      createComplaint({
        societyId: 'soc-1',
        reporterId: 'user-1',
        title: 'Hi',
        description: 'Kitchen tap has been dripping since Monday.',
        category: 'plumbing',
      })
    ).rejects.toThrow('Title must be at least 3 characters');
    expect(from).not.toHaveBeenCalled();
  });

  it('inserts a reported complaint for the signed-in member', async () => {
    const query = mockQuery({ data: complaint });
    from.mockReturnValue(query);

    await expect(
      createComplaint({
        societyId: 'soc-1',
        reporterId: 'user-1',
        title: '  Leaking tap  ',
        description: '  Kitchen tap has been dripping since Monday.  ',
        category: 'plumbing',
      })
    ).resolves.toEqual(complaint);

    expect(from).toHaveBeenCalledWith('complaints');
    expect(query.insert).toHaveBeenCalledWith({
      society_id: 'soc-1',
      reporter_id: 'user-1',
      title: 'Leaking tap',
      description: 'Kitchen tap has been dripping since Monday.',
      category: 'plumbing',
      image_path: null,
    });
  });

  it('uploads a complaint photo under society and user folders', async () => {
    const upload = jest.fn(async () => ({ error: null }));
    storageFrom.mockReturnValue({ upload });

    const path = await uploadComplaintImage({
      societyId: 'soc-1',
      userId: 'user-1',
      uri: 'file://tap.jpg',
      mimeType: 'image/jpeg',
    });

    expect(storageFrom).toHaveBeenCalledWith('complaint-images');
    expect(path.startsWith('soc-1/user-1/')).toBe(true);
    expect(path.endsWith('.jpg')).toBe(true);
    expect(upload).toHaveBeenCalled();
  });

  it('uploads a complaint photo from picker base64 when file reads are unavailable', async () => {
    const upload = jest.fn(async () => ({ error: null }));
    storageFrom.mockReturnValue({ upload });
    const readAsStringAsync = jest.requireMock('expo-file-system/legacy')
      .readAsStringAsync as jest.Mock;

    const path = await uploadComplaintImage({
      societyId: 'soc-1',
      userId: 'user-1',
      uri: 'blob:http://localhost/photo',
      mimeType: 'image/jpeg',
      base64: 'aGVsbG8=',
    });

    expect(path.startsWith('soc-1/user-1/')).toBe(true);
    expect(upload).toHaveBeenCalled();
    expect(readAsStringAsync).not.toHaveBeenCalled();
  });

  it('lists society complaints with optional filters', async () => {
    const query = mockQuery({ data: [complaint] });
    from.mockReturnValue(query);

    await expect(
      fetchComplaints({
        societyId: 'soc-1',
        status: 'reported',
        category: 'plumbing',
        reporterId: 'user-1',
      })
    ).resolves.toEqual([complaint]);

    expect(from).toHaveBeenCalledWith('complaints');
    expect(query.eq).toHaveBeenCalledWith('society_id', 'soc-1');
    expect(query.eq).toHaveBeenCalledWith('status', 'reported');
    expect(query.eq).toHaveBeenCalledWith('category', 'plumbing');
    expect(query.eq).toHaveBeenCalledWith('reporter_id', 'user-1');
  });

  it('loads one complaint by id', async () => {
    const query = mockQuery({ data: complaint });
    from.mockReturnValue(query);

    await expect(fetchComplaintById('cmp-1')).resolves.toEqual(complaint);
    expect(query.eq).toHaveBeenCalledWith('id', 'cmp-1');
  });

  it('loads complaint status history in time order', async () => {
    const history = [
      {
        id: 1,
        complaint_id: 'cmp-1',
        status: 'reported',
        changed_by: 'user-1',
        changed_at: '2026-01-01T00:00:00.000Z',
      },
    ];
    const query = mockQuery({ data: history });
    from.mockReturnValue(query);

    await expect(fetchComplaintHistory('cmp-1')).resolves.toEqual(history);
    expect(from).toHaveBeenCalledWith('complaint_history');
    expect(query.eq).toHaveBeenCalledWith('complaint_id', 'cmp-1');
    expect(query.order).toHaveBeenCalledWith('changed_at', { ascending: true });
  });

  it('creates a signed URL for a private complaint photo', async () => {
    const createSignedUrl = jest.fn(async () => ({
      data: { signedUrl: 'https://signed.example/tap.jpg' },
      error: null,
    }));
    storageFrom.mockReturnValue({ createSignedUrl });

    await expect(getComplaintImageUrl('soc-1/user-1/tap.jpg')).resolves.toBe(
      'https://signed.example/tap.jpg'
    );
    expect(storageFrom).toHaveBeenCalledWith('complaint-images');
    expect(createSignedUrl).toHaveBeenCalledWith('soc-1/user-1/tap.jpg', 3600);
  });
});
