import { Stack } from 'expo-router';
import { theme } from '@/lib/theme';

export default function MarketplaceLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: theme.colors.background },
        headerTintColor: theme.colors.primary,
        headerTitleStyle: {
          color: theme.colors.text,
          fontWeight: '700',
          fontSize: 17,
          letterSpacing: -0.2,
        } as object,
        headerShadowVisible: false,
        headerBackTitle: 'Back',
      }}
    >
      <Stack.Screen name="categories" options={{ title: 'Browse Categories' }} />
      <Stack.Screen name="category/[slug]" options={{ title: '' }} />
      <Stack.Screen name="favorites" options={{ title: 'Favorites' }} />
      <Stack.Screen name="watchlist" options={{ title: 'Watchlist' }} />
    </Stack>
  );
}
