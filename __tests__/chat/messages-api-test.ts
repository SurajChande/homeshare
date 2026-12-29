import {
  fetchConversationPreviews,
  fetchMessages,
  sendMessage,
  subscribeToMessages,
} from '@/lib/api/messages';
import { supabase } from '@/lib/supabase';
import { mockQuery } from '../../test-utils/supabaseMock';

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: jest.fn(),
    channel: jest.fn(),
    removeChannel: jest.fn(),
  },
}));

const from = supabase.from as jest.Mock;
const channel = supabase.channel as jest.Mock;
const removeChannel = supabase.removeChannel as jest.Mock;

const message = {
  id: 'msg-1',
  booking_id: 'booking-1',
  sender_id: 'renter-1',
  body: 'Is Saturday free?',
  created_at: '2026-01-02T00:00:00.000Z',
};

describe('chat API', () => {
  beforeEach(() => {
    from.mockReset();
    channel.mockReset();
    removeChannel.mockReset();
  });

  it('loads messages for a booking in chronological order', async () => {
    const query = mockQuery({ data: [message] });
    from.mockReturnValue(query);

    await expect(fetchMessages('booking-1')).resolves.toEqual([message]);
    expect(from).toHaveBeenCalledWith('messages');
    expect(query.eq).toHaveBeenCalledWith('booking_id', 'booking-1');
    expect(query.order).toHaveBeenCalledWith('created_at', { ascending: true });
  });

  it('sends a trimmed chat message', async () => {
    const query = mockQuery({ data: message });
    from.mockReturnValue(query);

    await expect(
      sendMessage('booking-1', 'renter-1', '  Is Saturday free?  ')
    ).resolves.toEqual(message);

    expect(query.insert).toHaveBeenCalledWith({
      booking_id: 'booking-1',
      sender_id: 'renter-1',
      body: 'Is Saturday free?',
    });
  });

  it('subscribes to new booking messages and unsubscribes', () => {
    const subscribe = jest.fn();
    const on = jest.fn(() => ({ subscribe }));
    const channelInstance = { on };
    channel.mockReturnValue(channelInstance);
    subscribe.mockReturnValue(channelInstance);

    const unsubscribe = subscribeToMessages('booking-1', jest.fn());
    expect(channel).toHaveBeenCalledWith('messages:booking-1');
    expect(on).toHaveBeenCalled();

    unsubscribe();
    expect(removeChannel).toHaveBeenCalledWith(channelInstance);
  });

  it('builds conversation previews for the current user', async () => {
    from.mockImplementation((table: string) => {
      if (table === 'bookings') {
        return mockQuery({
          data: [
            {
              id: 'booking-1',
              renter_id: 'renter-1',
              owner_id: 'owner-1',
              listings: { title: 'Drill' },
            },
          ],
        });
      }
      if (table === 'profiles') {
        return mockQuery({ data: { display_name: 'Owner' } });
      }
      return mockQuery({
        data: { body: 'Is Saturday free?', created_at: message.created_at },
      });
    });

    await expect(fetchConversationPreviews('renter-1')).resolves.toEqual([
      {
        booking_id: 'booking-1',
        listing_title: 'Drill',
        other_party_name: 'Owner',
        last_message: 'Is Saturday free?',
        last_message_at: message.created_at,
      },
    ]);
  });
});
