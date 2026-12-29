import { Stack } from 'expo-router';
import { theme } from '@/lib/theme';

export default function ComplaintsLayout() {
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
      <Stack.Screen name="index" options={{ title: 'Complaints' }} />
      <Stack.Screen name="new" options={{ title: 'Report complaint' }} />
      <Stack.Screen name="[id]" options={{ title: 'Complaint' }} />
    </Stack>
  );
}
