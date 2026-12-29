import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BookingsTab } from '@/components/marketplace/BookingsTab';
import { BrowseTab } from '@/components/marketplace/BrowseTab';
import { MyListingsTab } from '@/components/marketplace/MyListingsTab';
import {
  isMarketplaceTab,
  loadMarketplaceTab,
  saveMarketplaceTab,
  type MarketplaceTab,
} from '@/lib/marketplace-tab';
import { useTheme } from '@/lib/useTheme';

const TABS: { id: MarketplaceTab; label: string }[] = [
  { id: 'browse', label: 'Browse' },
  { id: 'listings', label: 'My Listings' },
  { id: 'bookings', label: 'Bookings' },
];

export default function MarketplaceScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<MarketplaceTab>('browse');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const requested = Array.isArray(params.tab) ? params.tab[0] : params.tab;
    if (isMarketplaceTab(requested)) {
      setTab(requested);
      saveMarketplaceTab(requested);
      setReady(true);
      return;
    }
    loadMarketplaceTab().then((stored) => {
      if (!cancelled) {
        setTab(stored);
        setReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [params.tab]);

  const selectTab = (next: MarketplaceTab) => {
    setTab(next);
    saveMarketplaceTab(next);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Marketplace</Text>
        <Pressable
          onPress={() => router.push('/(tabs)/profile')}
          accessibilityRole="button"
          accessibilityLabel="Profile"
          hitSlop={8}
        >
          <Ionicons name="person-circle-outline" size={30} color={colors.text} />
        </Pressable>
      </View>

      <View style={[styles.segment, { backgroundColor: colors.surfaceSubtle }]}>
        {TABS.map((item) => {
          const active = tab === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => selectTab(item.id)}
              style={[
                styles.segmentItem,
                active && { backgroundColor: colors.primary },
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <Text
                style={[
                  styles.segmentLabel,
                  { color: active ? colors.textOnPrimary : colors.textSecondary },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.body}>
        {ready ? (
          <>
            <View style={[styles.pane, tab !== 'browse' && styles.hidden]}>
              <BrowseTab />
            </View>
            <View style={[styles.pane, tab !== 'listings' && styles.hidden]}>
              <MyListingsTab active={tab === 'listings'} />
            </View>
            <View style={[styles.pane, tab !== 'bookings' && styles.hidden]}>
              <BookingsTab active={tab === 'bookings'} />
            </View>
          </>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  segment: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 14,
    padding: 4,
    flexDirection: 'row',
  },
  segmentItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
  },
  segmentLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  body: { flex: 1 },
  pane: { flex: 1 },
  hidden: { display: 'none' },
});
