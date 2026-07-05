import { memo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MARKETPLACE_CATEGORIES } from '@/lib/marketplace-categories';
import type { MarketplaceCategory } from '@/lib/types';
import { useTheme } from '@/lib/useTheme';

type IoniconName = keyof typeof Ionicons.glyphMap;

interface CategorySelectorProps {
  value: string;
  onChange: (category: MarketplaceCategory) => void;
  error?: string;
}

export const CategorySelector = memo(function CategorySelector({
  value,
  onChange,
  error,
}: CategorySelectorProps) {
  const { colors, radius, shadow } = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const selected = MARKETPLACE_CATEGORIES.find(
    (c) => c.name === value || c.id === value
  );

  const filtered = search.trim()
    ? MARKETPLACE_CATEGORIES.filter((c) =>
        c.name.toLowerCase().includes(search.toLowerCase())
      )
    : MARKETPLACE_CATEGORIES;

  const handleSelect = (cat: MarketplaceCategory) => {
    onChange(cat);
    setOpen(false);
    setSearch('');
  };

  const triggerBorder = error ? colors.danger : colors.border;

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={[
          styles.trigger,
          {
            backgroundColor: colors.surface,
            borderColor: triggerBorder,
            borderRadius: radius.md,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Select category"
      >
        {selected ? (
          <View style={styles.triggerContent}>
            <View style={[styles.iconBubble, { backgroundColor: `${selected.color}22`, borderRadius: radius.xs }]}>
              <Ionicons name={selected.icon as IoniconName} size={18} color={selected.color} />
            </View>
            <Text style={[styles.triggerText, { color: colors.text }]}>{selected.name}</Text>
          </View>
        ) : (
          <Text style={[styles.placeholder, { color: colors.textTertiary }]}>
            Choose a category…
          </Text>
        )}
        <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
      </Pressable>
      {error ? (
        <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
      ) : null}

      <Modal
        visible={open}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setOpen(false)}
      >
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.background, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 },
          ]}
        >
          {/* Header */}
          <View style={[styles.sheetHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>Select Category</Text>
            <Pressable onPress={() => { setOpen(false); setSearch(''); }} hitSlop={8}>
              <Ionicons name="close" size={24} color={colors.text} />
            </Pressable>
          </View>

          {/* Search */}
          <View
            style={[
              styles.searchWrap,
              { backgroundColor: colors.surfaceSubtle, borderRadius: radius.sm, marginHorizontal: 16, marginVertical: 12 },
            ]}
          >
            <Ionicons name="search-outline" size={18} color={colors.textTertiary} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Search categories…"
              placeholderTextColor={colors.textTertiary}
              value={search}
              onChangeText={setSearch}
              autoCorrect={false}
              autoCapitalize="none"
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
              </Pressable>
            )}
          </View>

          {/* List */}
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => {
              const isSelected = item.name === value || item.id === value;
              return (
                <Pressable
                  onPress={() => handleSelect(item)}
                  style={({ pressed }) => [
                    styles.row,
                    {
                      backgroundColor: isSelected
                        ? `${item.color}18`
                        : pressed
                        ? colors.surfaceSubtle
                        : colors.surface,
                      borderBottomColor: colors.border,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={item.name}
                  accessibilityState={{ selected: isSelected }}
                >
                  <View style={[styles.rowIconWrap, { backgroundColor: `${item.color}22`, borderRadius: 10 }]}>
                    <Ionicons name={item.icon as IoniconName} size={20} color={item.color} />
                  </View>
                  <Text style={[styles.rowName, { color: colors.text }]}>{item.name}</Text>
                  {isSelected && (
                    <Ionicons name="checkmark-circle" size={20} color={item.color} />
                  )}
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <Text style={[styles.noResults, { color: colors.textSecondary }]}>
                No categories found
              </Text>
            }
          />
        </View>
      </Modal>
    </>
  );
});

const styles = StyleSheet.create({
  trigger: {
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  triggerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconBubble: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  triggerText: {
    fontSize: 16,
    fontWeight: '500',
  },
  placeholder: {
    fontSize: 16,
    flex: 1,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
    marginLeft: 2,
  },
  sheet: {
    flex: 1,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowIconWrap: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
  },
  noResults: {
    textAlign: 'center',
    marginTop: 32,
    fontSize: 15,
  },
});
