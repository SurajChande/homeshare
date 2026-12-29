import {
  createBooking,
  fetchBookingById,
  fetchMyBookings,
  updateBookingStatus,
} from '@/lib/api/bookings';
import { supabase } from '@/lib/supabase';
import { mockQuery } from '../../test-utils/supabaseMock';

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: jest.fn(),
    auth: { getSession: jest.fn() },
    functions: { invoke: jest.fn() },
  },
}));

const from = supabase.from as jest.Mock;

const booking = {
  id: 'booking-1',
  listing_id: 'listing-1',
  renter_id: 'renter-1',
  owner_id: 'owner-1',
  start_date: '2026-02-01',
  end_date: '2026-02-03',
  status: 'pending',
  total_cents: 160000,
  stripe_payment_intent_id: null,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
};

describe('bookings API', () => {
  beforeEach(() => {
    from.mockReset();
  });

  it('creates a pending booking request', async () => {
    const query = mockQuery({ data: booking });
    from.mockReturnValue(query);

    const created = await createBooking({
      listing_id: 'listing-1',
      renter_id: 'renter-1',
      owner_id: 'owner-1',
      start_date: '2026-02-01',
      end_date: '2026-02-03',
      total_cents: 160000,
    });

    expect(from).toHaveBeenCalledWith('bookings');
    expect(query.insert).toHaveBeenCalledWith({
      listing_id: 'listing-1',
      renter_id: 'renter-1',
      owner_id: 'owner-1',
      start_date: '2026-02-01',
      end_date: '2026-02-03',
      total_cents: 160000,
      status: 'pending',
    });
    expect(created.status).toBe('pending');
  });

  it('lets the owner approve a booking', async () => {
    const query = mockQuery({ data: { ...booking, status: 'approved' } });
    from.mockReturnValue(query);

    const updated = await updateBookingStatus('booking-1', 'approved');
    expect(query.update).toHaveBeenCalledWith({ status: 'approved' });
    expect(query.eq).toHaveBeenCalledWith('id', 'booking-1');
    expect(updated.status).toBe('approved');
  });

  it('lets the owner decline a booking', async () => {
    const query = mockQuery({ data: { ...booking, status: 'declined' } });
    from.mockReturnValue(query);

    const updated = await updateBookingStatus('booking-1', 'declined');
    expect(updated.status).toBe('declined');
  });

  it('loads bookings for the current user as renter or owner', async () => {
    const query = mockQuery({ data: [booking] });
    from.mockReturnValue(query);

    await expect(fetchMyBookings('renter-1')).resolves.toEqual([booking]);
    expect(query.or).toHaveBeenCalledWith(
      'renter_id.eq.renter-1,owner_id.eq.renter-1'
    );
  });

  it('returns a booking by id', async () => {
    from.mockReturnValue(mockQuery({ data: booking }));
    await expect(fetchBookingById('booking-1')).resolves.toEqual(booking);
  });
});
