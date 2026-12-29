import { createPaymentIntent } from '@/lib/api/bookings';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: jest.fn(),
    auth: { getSession: jest.fn() },
    functions: { invoke: jest.fn() },
  },
}));

const getSession = supabase.auth.getSession as jest.Mock;
const invoke = supabase.functions.invoke as jest.Mock;

describe('payments in test mode', () => {
  beforeEach(() => {
    getSession.mockReset();
    invoke.mockReset();
  });

  it('creates a payment intent for an authenticated renter', async () => {
    getSession.mockResolvedValue({
      data: { session: { access_token: 'test-token' } },
    });
    invoke.mockResolvedValue({
      data: { clientSecret: 'pi_test_secret', paymentIntentId: 'pi_test_123' },
      error: null,
    });

    await expect(createPaymentIntent('booking-1')).resolves.toEqual({
      clientSecret: 'pi_test_secret',
      paymentIntentId: 'pi_test_123',
    });

    expect(invoke).toHaveBeenCalledWith('create-payment-intent', {
      body: { bookingId: 'booking-1' },
      headers: { Authorization: 'Bearer test-token' },
    });
  });

  it('rejects payment when the user is not signed in', async () => {
    getSession.mockResolvedValue({ data: { session: null } });
    await expect(createPaymentIntent('booking-1')).rejects.toThrow(
      'Not authenticated'
    );
    expect(invoke).not.toHaveBeenCalled();
  });

  it('surfaces payment function errors', async () => {
    getSession.mockResolvedValue({
      data: { session: { access_token: 'test-token' } },
    });
    invoke.mockResolvedValue({
      data: { error: 'Booking must be approved first' },
      error: null,
    });

    await expect(createPaymentIntent('booking-1')).rejects.toThrow(
      'Booking must be approved first'
    );
  });
});
