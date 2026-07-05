import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CategoryCard } from '@/components/CategoryCard';
import { MARKETPLACE_CATEGORIES } from '@/lib/marketplace-categories';
import type { MarketplaceCategory } from '@/lib/types';
import { useTheme } from '@/lib/useTheme';

export default function CategoriesScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const handlePress = (category: MarketplaceCategory) => {
    router.push(`/marketplace/category/${category.id}`);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['bottom']}>
      <FlatList
        data={MARKETPLACE_CATEGORIES}
        keyExtractor={(item) => item.id}
        numColumns={3}
        contentContainerStyle={styles.list}
        columnWrapperStyle={styles.row}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Find exactly what you're looking for
          </Text>
        }
        renderItem={({ item }) => (
          <CategoryCard category={item} onPress={handlePress} />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  list: {
    padding: 12,
    paddingBottom: 32,
  },
  row: {
    justifyContent: 'flex-start',
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 8,
    marginLeft: 4,
  },
});
