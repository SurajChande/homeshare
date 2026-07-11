import { ScrollView, StyleSheet, View } from 'react-native';
import { MARKETPLACE_CATEGORIES } from '@/lib/marketplace-categories';
import type { ListingFilters } from '@/lib/types';
import { useTheme } from '@/lib/useTheme';
import { SearchBar } from '@/components/SearchBar';
import { PillButton } from '@/components/PillButton';

interface Props {
  filters: ListingFilters;
  onChange: (filters: ListingFilters) => void;
}

export function SearchFilters({ filters, onChange }: Props) {
  const { colors, spacing } = useTheme();

  return (
    <View style={[styles.wrap, { backgroundColor: colors.background }]}>
      <SearchBar
        value={filters.search ?? ''}
        onChangeText={(search) => onChange({ ...filters, search })}
        placeholder="Search listings…"
        style={styles.searchBar}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.chipsContent, { paddingHorizontal: spacing.md }]}
        style={styles.chips}
      >
        <PillButton
          label="All"
          active={!filters.category}
          onPress={() => onChange({ ...filters, category: null })}
        />
        {MARKETPLACE_CATEGORIES.map((c) => (
          <PillButton
            key={c.id}
            label={c.name}
            active={filters.category === c.name}
            onPress={() =>
              onChange({
                ...filters,
                category: filters.category === c.name ? null : c.name,
              })
            }
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingTop: 12,
    paddingBottom: 12,
  },
  searchBar: {
    marginHorizontal: 16,
    marginBottom: 12,
  },
  chips: {
    flexGrow: 0,
  },
  chipsContent: {
    gap: 8,
    paddingRight: 16,
  },
});
