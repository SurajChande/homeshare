import { memo } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useIsFavorite, useToggleFavorite } from '@/hooks/useFavorites';
import { useTheme } from '@/lib/useTheme';

interface FavoriteButtonProps {
  listingId: string;
  size?: number;
  /** If true, renders with a semi-transparent background (for cards on images) */
  withBackground?: boolean;
}

export const FavoriteButton = memo(function FavoriteButton({
  listingId,
  size = 22,
  withBackground = false,
}: FavoriteButtonProps) {
  const { colors } = useTheme();
  const isFav = useIsFavorite(listingId);
  const { mutate: toggle, isPending } = useToggleFavorite();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    if (isPending) return;
    scale.value = withSequence(
      withSpring(1.4, { mass: 0.4, damping: 10 }),
      withSpring(1, { mass: 0.4, damping: 10 })
    );
    toggle({ listingId, isFav });
  };

  return (
    <Pressable
      onPress={handlePress}
      hitSlop={8}
      style={withBackground ? [styles.bg, { backgroundColor: colors.surface }] : undefined}
      accessibilityRole="button"
      accessibilityLabel={isFav ? 'Remove from favorites' : 'Add to favorites'}
      accessibilityState={{ checked: isFav }}
    >
      <Animated.View style={animStyle}>
        <Ionicons
          name={isFav ? 'heart' : 'heart-outline'}
          size={size}
          color={isFav ? colors.danger : colors.textSecondary}
        />
      </Animated.View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  bg: {
    borderRadius: 999,
    padding: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
});
