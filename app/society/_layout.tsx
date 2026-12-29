import { Stack } from 'expo-router';
import { theme } from '@/lib/theme';

export default function SocietyLayout() {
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
      <Stack.Screen name="join" options={{ title: 'Join a society' }} />
      <Stack.Screen name="approvals" options={{ title: 'Join requests' }} />
      <Stack.Screen name="[id]" options={{ title: 'Join society' }} />
    </Stack>
  );
}
