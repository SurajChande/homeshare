import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export type MarketplaceTab = 'browse' | 'listings' | 'bookings';

const STORAGE_KEY = 'homeshare.marketplace.tab';

export function isMarketplaceTab(value: unknown): value is MarketplaceTab {
  return value === 'browse' || value === 'listings' || value === 'bookings';
}

export async function loadMarketplaceTab(): Promise<MarketplaceTab> {
  try {
    const stored =
      Platform.OS === 'web'
        ? globalThis.localStorage?.getItem(STORAGE_KEY)
        : await SecureStore.getItemAsync(STORAGE_KEY);
    return isMarketplaceTab(stored) ? stored : 'browse';
  } catch {
    return 'browse';
  }
}

export async function saveMarketplaceTab(tab: MarketplaceTab): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.setItem(STORAGE_KEY, tab);
      return;
    }
    await SecureStore.setItemAsync(STORAGE_KEY, tab);
  } catch {
    // Remembering the tab is optional.
  }
}
