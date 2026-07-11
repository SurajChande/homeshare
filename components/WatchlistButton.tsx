import { memo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useIsWatching, useToggleWatchlist } from '@/hooks/useWatchlist';
import { useTheme } from '@/lib/useTheme';

interface WatchlistButtonProps {
  listingId: string;
}

export const WatchlistButton = memo(function WatchlistButton({ listingId }: WatchlistButtonProps) {
  const { colors, radius } = useTheme();
  const isWatching = useIsWatching(listingId);
  const { mutate: toggle, isPending } = useToggleWatchlist();

  const handlePress = () => {
    if (isPending) return;
    toggle({ listingId, isWatching });
  };

  const bg = isWatching ? colors.accentMuted : colors.surfaceSubtle;
  const textColor = isWatching ? colors.accentDark : colors.textSecondary;
  const borderColor = isWatching ? colors.accent : colors.border;

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.btn,
        {
          backgroundColor: bg,
          borderColor,
          borderRadius: radius.button,
          opacity: pressed ? 0.75 : 1,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={isWatching ? 'Remove from watchlist' : 'Add to watchlist'}
      accessibilityState={{ checked: isWatching }}
    >
      {isPending ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <View style={styles.inner}>
          <Ionicons
            name={isWatching ? 'eye' : 'eye-outline'}
            size={18}
            color={textColor}
          />
          <Text style={[styles.label, { color: textColor }]}>
            {isWatching ? 'Watching' : 'Add to Watchlist'}
          </Text>
          {isWatching && (
            <Ionicons name="checkmark-circle" size={16} color={colors.accent} />
          )}
        </View>
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  btn: {
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
  },
});
