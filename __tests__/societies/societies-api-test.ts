import {
  canReviewJoins,
  createSociety,
  fetchPendingMemberships,
  fetchSocieties,
  requestToJoin,
  reviewMembership,
} from '@/lib/api/societies';
import { supabase } from '@/lib/supabase';
import { mockQuery } from '../../test-utils/supabaseMock';

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

const from = supabase.from as jest.Mock;

const society = {
  id: 'soc-1',
  name: 'Green Acres',
  ward: 'Kothrud',
  city: 'Pune',
  created_at: '2026-01-01T00:00:00.000Z',
};

const membership = {
  id: 'mem-1',
  society_id: 'soc-1',
  user_id: 'user-1',
  flat: 'A-101',
  role: 'resident' as const,
  status: 'pending' as const,
  created_at: '2026-01-01T00:00:00.000Z',
};

describe('societies API', () => {
  beforeEach(() => {
    from.mockReset();
  });

  it('lists societies for a signed-in user', async () => {
    const query = mockQuery({ data: [society] });
    from.mockReturnValue(query);

    await expect(fetchSocieties()).resolves.toEqual([society]);
    expect(from).toHaveBeenCalledWith('societies');
    expect(query.order).toHaveBeenCalledWith('name', { ascending: true });
  });

  it('creates a society with a trimmed name', async () => {
    const query = mockQuery({ data: society });
    from.mockReturnValue(query);

    await expect(
      createSociety({ name: '  Green Acres  ', ward: ' Kothrud ', city: '' })
    ).resolves.toEqual(society);
    expect(query.insert).toHaveBeenCalledWith({
      name: 'Green Acres',
      ward: 'Kothrud',
      city: 'Pune',
    });
  });

  it('rejects a join request with no flat', async () => {
    await expect(
      requestToJoin({ userId: 'user-1', societyId: 'soc-1', flat: '   ' })
    ).rejects.toThrow('Flat is required');
    expect(from).not.toHaveBeenCalled();
  });

  it('requests to join as a pending resident', async () => {
    const query = mockQuery({ data: membership });
    from.mockReturnValue(query);

    await expect(
      requestToJoin({ userId: 'user-1', societyId: 'soc-1', flat: ' A-101 ' })
    ).resolves.toEqual(membership);
    expect(query.insert).toHaveBeenCalledWith({
      society_id: 'soc-1',
      user_id: 'user-1',
      flat: 'A-101',
      role: 'resident',
      status: 'pending',
    });
  });

  it('loads pending join requests', async () => {
    const query = mockQuery({ data: [membership] });
    from.mockReturnValue(query);

    await expect(fetchPendingMemberships()).resolves.toEqual([membership]);
    expect(query.eq).toHaveBeenCalledWith('status', 'pending');
  });

  it('approves a join request by changing only status', async () => {
    const verified = { ...membership, status: 'verified' as const };
    const query = mockQuery({ data: verified });
    from.mockReturnValue(query);

    await expect(reviewMembership('mem-1', 'verified')).resolves.toEqual(verified);
    expect(query.update).toHaveBeenCalledWith({ status: 'verified' });
    expect(query.eq).toHaveBeenCalledWith('id', 'mem-1');
  });

  it('lets platform admins and verified committee members review joins', () => {
    expect(canReviewJoins([], true)).toBe(true);
    expect(
      canReviewJoins(
        [{ ...membership, role: 'committee', status: 'verified' }],
        false
      )
    ).toBe(true);
    expect(canReviewJoins([membership], false)).toBe(false);
  });
});
