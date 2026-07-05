import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import {
  addFavorite,
  fetchFavoriteIds,
  fetchFavorites,
  removeFavorite,
} from '@/lib/api/favorites';
import type { Favorite } from '@/lib/types';

export const FAVORITES_KEY = 'favorites';
export const FAVORITE_IDS_KEY = 'favoriteIds';

export function useFavorites() {
  const { user } = useAuth();
  return useQuery({
    queryKey: [FAVORITES_KEY, user?.id],
    queryFn: () => fetchFavorites(user!.id),
    enabled: Boolean(user?.id),
    select: (data: Favorite[]) => data,
  });
}

export function useFavoriteIds() {
  const { user } = useAuth();
  return useQuery({
    queryKey: [FAVORITE_IDS_KEY, user?.id],
    queryFn: () => fetchFavoriteIds(user!.id),
    enabled: Boolean(user?.id),
    staleTime: 1000 * 60 * 5,
  });
}

export function useIsFavorite(listingId: string): boolean {
  const { data: ids = [] } = useFavoriteIds();
  return ids.includes(listingId);
}

export function useToggleFavorite() {
  const { user } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ listingId, isFav }: { listingId: string; isFav: boolean }) => {
      if (!user) throw new Error('Not authenticated');
      if (isFav) {
        await removeFavorite(user.id, listingId);
      } else {
        await addFavorite(user.id, listingId);
      }
    },
    onMutate: async ({ listingId, isFav }) => {
      await qc.cancelQueries({ queryKey: [FAVORITE_IDS_KEY, user?.id] });
      const prev = qc.getQueryData<string[]>([FAVORITE_IDS_KEY, user?.id]);
      qc.setQueryData<string[]>([FAVORITE_IDS_KEY, user?.id], (old = []) =>
        isFav ? old.filter((id) => id !== listingId) : [...old, listingId]
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev !== undefined) {
        qc.setQueryData([FAVORITE_IDS_KEY, user?.id], ctx.prev);
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: [FAVORITE_IDS_KEY, user?.id] });
      qc.invalidateQueries({ queryKey: [FAVORITES_KEY, user?.id] });
    },
  });
}
