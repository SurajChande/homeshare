import {
  adminCancelBooking,
  adminUpdateUser,
  getAdminStats,
  getAllUsers,
} from '@/lib/api/admin';
import { supabase } from '@/lib/supabase';
import { mockQuery } from '../../test-utils/supabaseMock';

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

const from = supabase.from as jest.Mock;

describe('admin API', () => {
  beforeEach(() => {
    from.mockReset();
  });

  it('computes dashboard stats from users, listings, and bookings', async () => {
    from.mockImplementation((table: string) => {
      if (table === 'profiles') {
        return mockQuery({ count: 4, data: null });
      }
      if (table === 'listings') {
        return mockQuery({
          count: 3,
          data: [
            { id: 'l1', is_active: true },
            { id: 'l2', is_active: false },
            { id: 'l3', is_active: true },
          ],
        });
      }
      return mockQuery({
        data: [
          { id: 'b1', status: 'completed', total_cents: 1000 },
          { id: 'b2', status: 'paid', total_cents: 2000 },
          { id: 'b3', status: 'pending', total_cents: 500 },
        ],
      });
    });

    await expect(getAdminStats()).resolves.toEqual({
      totalUsers: 4,
      totalListings: 3,
      activeListings: 2,
      totalBookings: 3,
      completedBookings: 1,
      totalRevenueCents: 3000,
    });
  });

  it('lists all users for the admin portal', async () => {
    const users = [
      {
        id: 'user-1',
        display_name: 'Admin',
        avatar_url: null,
        city: 'Pune',
        is_admin: true,
        created_at: '2026-01-01T00:00:00.000Z',
      },
    ];
    const query = mockQuery({ data: users });
    from.mockReturnValue(query);

    await expect(getAllUsers()).resolves.toEqual(users);
    expect(from).toHaveBeenCalledWith('profiles');
    expect(query.order).toHaveBeenCalledWith('created_at', { ascending: false });
  });

  it('lets an admin grant admin access', async () => {
    const query = mockQuery({ error: null });
    from.mockReturnValue(query);

    await adminUpdateUser('user-2', { is_admin: true });
    expect(query.update).toHaveBeenCalledWith({ is_admin: true });
    expect(query.eq).toHaveBeenCalledWith('id', 'user-2');
  });

  it('lets an admin cancel a booking', async () => {
    const query = mockQuery({ error: null });
    from.mockReturnValue(query);

    await adminCancelBooking('booking-1');
    expect(from).toHaveBeenCalledWith('bookings');
    expect(query.update).toHaveBeenCalledWith({ status: 'cancelled' });
    expect(query.eq).toHaveBeenCalledWith('id', 'booking-1');
  });
});
