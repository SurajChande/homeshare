import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import type { MarketplaceCategory } from '@/lib/types';
import { useTheme } from '@/lib/useTheme';

type IoniconName = keyof typeof Ionicons.glyphMap;

interface CategoryCardProps {
  category: MarketplaceCategory;
  onPress: (category: MarketplaceCategory) => void;
}

export const CategoryCard = memo(function CategoryCard({ category, onPress }: CategoryCardProps) {
  const { colors, radius, shadow } = useTheme();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.94, { mass: 0.5, damping: 14 });
  };
  const handlePressOut = () => {
    scale.value = withSpring(1, { mass: 0.5, damping: 14 });
  };

  const iconBg = `${category.color}22`;

  return (
    <Pressable
      onPress={() => onPress(category)}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.pressable}
      accessibilityRole="button"
      accessibilityLabel={category.name}
    >
      <Animated.View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radius.md,
          },
          shadow.sm,
          animStyle,
        ]}
      >
        <View style={[styles.iconWrap, { backgroundColor: iconBg, borderRadius: radius.sm }]}>
          <Ionicons
            name={category.icon as IoniconName}
            size={22}
            color={category.color}
          />
        </View>
        <Text
          style={[styles.name, { color: colors.text }]}
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
        >
          {category.name}
        </Text>
      </Animated.View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  pressable: {
    flex: 1,
    minWidth: '30%',
  },
  card: {
    flex: 1,
    alignItems: 'center',
    padding: 12,
    gap: 8,
    borderWidth: 1,
    margin: 4,
    minHeight: 88,
    justifyContent: 'center',
  },
  iconWrap: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 15,
    letterSpacing: 0.1,
  },
});
