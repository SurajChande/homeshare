import { useQuery } from '@tanstack/react-query';
import { fetchListings } from '@/lib/api/listings';
import type { Listing, ListingFilters } from '@/lib/types';

export const LISTINGS_KEY = 'listings';

export function useListings(filters: ListingFilters = {}) {
  return useQuery({
    queryKey: [LISTINGS_KEY, filters],
    queryFn: () => fetchListings(filters),
    select: (data: Listing[]) => data,
  });
}
