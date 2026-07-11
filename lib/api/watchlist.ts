import { supabase } from '../supabase';
import type { WatchlistItem } from '../types';

export async function fetchWatchlist(userId: string): Promise<WatchlistItem[]> {
  const { data, error } = await supabase
    .from('watchlist')
    .select('*, listings(*, profiles(display_name, city))')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as WatchlistItem[];
}

export async function fetchWatchlistIds(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('watchlist')
    .select('listing_id')
    .eq('user_id', userId);

  if (error) throw error;
  return (data ?? []).map((w) => w.listing_id as string);
}

export async function addToWatchlist(userId: string, listingId: string): Promise<WatchlistItem> {
  const { data, error } = await supabase
    .from('watchlist')
    .insert({ user_id: userId, listing_id: listingId })
    .select()
    .single();

  if (error) throw error;
  return data as WatchlistItem;
}

export async function removeFromWatchlist(userId: string, listingId: string): Promise<void> {
  const { error } = await supabase
    .from('watchlist')
    .delete()
    .eq('user_id', userId)
    .eq('listing_id', listingId);

  if (error) throw error;
}
