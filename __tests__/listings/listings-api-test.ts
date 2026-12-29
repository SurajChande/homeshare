import {
  createListing,
  fetchListingById,
  fetchListings,
  fetchMyListings,
  updateListing,
} from '@/lib/api/listings';
import { supabase } from '@/lib/supabase';
import { mockQuery } from '../../test-utils/supabaseMock';

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: jest.fn(),
    storage: { from: jest.fn() },
  },
  getPublicImageUrl: (path: string) => `https://cdn.example/${path}`,
}));

const from = supabase.from as jest.Mock;

const listing = {
  id: 'listing-1',
  owner_id: 'owner-1',
  title: 'Drill',
  description: 'Cordless drill',
  category: 'Tools & DIY',
  daily_price_cents: 50000,
  deposit_cents: 10000,
  city: 'Pune',
  latitude: null,
  longitude: null,
  image_paths: [],
  is_active: true,
  created_at: '2026-01-01T00:00:00.000Z',
};

describe('listings API', () => {
  beforeEach(() => {
    from.mockReset();
  });

  it('fetches active listings and applies search filters', async () => {
    const query = mockQuery({ data: [listing] });
    from.mockReturnValue(query);

    const rows = await fetchListings({
      search: 'drill',
      category: 'Tools & DIY',
      minPriceCents: 1000,
      maxPriceCents: 90000,
      city: 'Pune',
    });

    expect(from).toHaveBeenCalledWith('listings');
    expect(query.eq).toHaveBeenCalledWith('is_active', true);
    expect(query.eq).toHaveBeenCalledWith('category', 'Tools & DIY');
    expect(query.gte).toHaveBeenCalledWith('daily_price_cents', 1000);
    expect(query.lte).toHaveBeenCalledWith('daily_price_cents', 90000);
    expect(query.ilike).toHaveBeenCalledWith('city', '%Pune%');
    expect(query.or).toHaveBeenCalledWith(
      'title.ilike.%drill%,description.ilike.%drill%'
    );
    expect(rows).toEqual([listing]);
  });

  it('fetches listings owned by the current user', async () => {
    const query = mockQuery({ data: [listing] });
    from.mockReturnValue(query);

    await expect(fetchMyListings('owner-1')).resolves.toEqual([listing]);
    expect(query.eq).toHaveBeenCalledWith('owner_id', 'owner-1');
  });

  it('returns a listing by id', async () => {
    from.mockReturnValue(mockQuery({ data: listing }));
    await expect(fetchListingById('listing-1')).resolves.toEqual(listing);
  });

  it('returns null when a listing lookup fails', async () => {
    from.mockReturnValue(mockQuery({ error: { message: 'not found' } }));
    await expect(fetchListingById('missing')).resolves.toBeNull();
  });

  it('creates a listing', async () => {
    const query = mockQuery({ data: listing });
    from.mockReturnValue(query);

    const created = await createListing({
      owner_id: 'owner-1',
      title: 'Drill',
      description: 'Cordless drill',
      category: 'Tools & DIY',
      daily_price_cents: 50000,
      deposit_cents: 10000,
      city: 'Pune',
      latitude: null,
      longitude: null,
      is_active: true,
    });

    expect(query.insert).toHaveBeenCalled();
    expect(created).toEqual(listing);
  });

  it('updates a listing', async () => {
    const query = mockQuery({ data: { ...listing, title: 'Hammer drill' } });
    from.mockReturnValue(query);

    const updated = await updateListing('listing-1', { title: 'Hammer drill' });
    expect(query.update).toHaveBeenCalledWith({ title: 'Hammer drill' });
    expect(query.eq).toHaveBeenCalledWith('id', 'listing-1');
    expect(updated.title).toBe('Hammer drill');
  });
});
