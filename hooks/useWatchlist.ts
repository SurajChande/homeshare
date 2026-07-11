import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import {
  addToWatchlist,
  fetchWatchlist,
  fetchWatchlistIds,
  removeFromWatchlist,
} from '@/lib/api/watchlist';
import type { WatchlistItem } from '@/lib/types';

export const WATCHLIST_KEY = 'watchlist';
export const WATCHLIST_IDS_KEY = 'watchlistIds';

export function useWatchlist() {
  const { user } = useAuth();
  return useQuery({
    queryKey: [WATCHLIST_KEY, user?.id],
    queryFn: () => fetchWatchlist(user!.id),
    enabled: Boolean(user?.id),
    select: (data: WatchlistItem[]) => data,
  });
}

export function useWatchlistIds() {
  const { user } = useAuth();
  return useQuery({
    queryKey: [WATCHLIST_IDS_KEY, user?.id],
    queryFn: () => fetchWatchlistIds(user!.id),
    enabled: Boolean(user?.id),
    staleTime: 1000 * 60 * 5,
  });
}

export function useIsWatching(listingId: string): boolean {
  const { data: ids = [] } = useWatchlistIds();
  return ids.includes(listingId);
}

export function useToggleWatchlist() {
  const { user } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ listingId, isWatching }: { listingId: string; isWatching: boolean }) => {
      if (!user) throw new Error('Not authenticated');
      if (isWatching) {
        await removeFromWatchlist(user.id, listingId);
      } else {
        await addToWatchlist(user.id, listingId);
      }
    },
    onMutate: async ({ listingId, isWatching }) => {
      await qc.cancelQueries({ queryKey: [WATCHLIST_IDS_KEY, user?.id] });
      const prev = qc.getQueryData<string[]>([WATCHLIST_IDS_KEY, user?.id]);
      qc.setQueryData<string[]>([WATCHLIST_IDS_KEY, user?.id], (old = []) =>
        isWatching ? old.filter((id) => id !== listingId) : [...old, listingId]
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev !== undefined) {
        qc.setQueryData([WATCHLIST_IDS_KEY, user?.id], ctx.prev);
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: [WATCHLIST_IDS_KEY, user?.id] });
      qc.invalidateQueries({ queryKey: [WATCHLIST_KEY, user?.id] });
    },
  });
}
