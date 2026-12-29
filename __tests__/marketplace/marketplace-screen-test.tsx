import MarketplaceScreen from '@/app/(tabs)/index';
import { fetchListings, fetchMyListings } from '@/lib/api/listings';
import { fetchMyBookings } from '@/lib/api/bookings';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

const mockUser = { id: 'user-1' };

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({}),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
  useFocusEffect: (effect: () => void) => {
    const React = require('react');
    React.useEffect(() => effect(), [effect]);
  },
  Link: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    user: mockUser,
    profile: { display_name: 'Phase3' },
  }),
}));

jest.mock('@/lib/api/listings', () => ({
  fetchListings: jest.fn(),
  fetchMyListings: jest.fn(),
  updateListing: jest.fn(),
  listingImageUrl: () => '',
}));

jest.mock('@/lib/api/bookings', () => ({
  fetchMyBookings: jest.fn(),
  updateBookingStatus: jest.fn(),
}));

jest.mock('@/components/FavoriteButton', () => ({
  FavoriteButton: () => null,
}));

jest.mock('@/components/FloatingTabBar', () => ({
  FLOATING_TAB_BAR_HEIGHT: 72,
}));

jest.mock('@/components/ListingCard', () => ({
  ListingCard: ({ listing }: { listing: { title: string } }) => {
    const { Text } = require('react-native');
    return <Text>{listing.title}</Text>;
  },
}));

jest.mock('@/components/LoadingSkeleton', () => ({
  ListingCardSkeleton: () => null,
}));

jest.mock('@/lib/marketplace-tab', () => ({
  isMarketplaceTab: (value: unknown) =>
    value === 'browse' || value === 'listings' || value === 'bookings',
  loadMarketplaceTab: jest.fn(async () => 'browse'),
  saveMarketplaceTab: jest.fn(async () => undefined),
}));

describe('marketplace screen', () => {
  beforeEach(() => {
    (fetchListings as jest.Mock).mockResolvedValue([
      {
        id: 'listing-1',
        owner_id: 'owner-1',
        title: 'Drill',
        description: 'Cordless drill',
        category: 'Tools & DIY',
        daily_price_cents: 200000,
        deposit_cents: 0,
        city: 'Pune',
        latitude: null,
        longitude: null,
        image_paths: [],
        is_active: true,
        created_at: '2026-01-01T00:00:00.000Z',
      },
    ]);
    (fetchMyListings as jest.Mock).mockResolvedValue([]);
    (fetchMyBookings as jest.Mock).mockResolvedValue([]);
  });

  it('shows Marketplace and switches between Browse, My Listings, and Bookings', async () => {
    const { getByText, getByPlaceholderText } = await render(<MarketplaceScreen />);

    await waitFor(() => {
      expect(getByText('Marketplace')).toBeTruthy();
      expect(getByPlaceholderText('Search listings...')).toBeTruthy();
      expect(getByText('Drill')).toBeTruthy();
    });

    fireEvent.press(getByText('My Listings'));
    await waitFor(() => {
      expect(getByText('+ New listing')).toBeTruthy();
      expect(getByText('No listings yet')).toBeTruthy();
    });

    fireEvent.press(getByText('Bookings'));
    await waitFor(() => {
      expect(getByText('No bookings yet')).toBeTruthy();
    });
  });
});
