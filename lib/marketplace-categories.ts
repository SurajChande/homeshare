import type { MarketplaceCategory } from './types';

export const MARKETPLACE_CATEGORIES: MarketplaceCategory[] = [
  { id: 'furniture',              name: 'Furniture',                icon: 'bed-outline',                    color: '#5E81F4' },
  { id: 'electronics',            name: 'Electronics',              icon: 'tv-outline',                     color: '#F4A261' },
  { id: 'home-appliances',        name: 'Home Appliances',          icon: 'home-outline',                   color: '#2EC4B6' },
  { id: 'home-decor',             name: 'Home Décor',               icon: 'color-palette-outline',          color: '#E76F51' },
  { id: 'kitchen-dining',         name: 'Kitchen & Dining',         icon: 'restaurant-outline',             color: '#E9C46A' },
  { id: 'clothing-accessories',   name: 'Clothing & Accessories',   icon: 'shirt-outline',                  color: '#F72585' },
  { id: 'books-stationery',       name: 'Books & Stationery',       icon: 'book-outline',                   color: '#7B2D8B' },
  { id: 'baby-kids',              name: 'Baby & Kids',              icon: 'happy-outline',                  color: '#FF6B8A' },
  { id: 'sports-fitness',         name: 'Sports & Fitness',         icon: 'barbell-outline',                color: '#22C55E' },
  { id: 'musical-instruments',    name: 'Musical Instruments',      icon: 'musical-notes-outline',          color: '#8B5CF6' },
  { id: 'pets',                   name: 'Pets',                     icon: 'paw-outline',                    color: '#F97316' },
  { id: 'gardening',              name: 'Gardening',                icon: 'leaf-outline',                   color: '#15803D' },
  { id: 'tools-diy',              name: 'Tools & DIY',              icon: 'construct-outline',              color: '#B45309' },
  { id: 'vehicles-accessories',   name: 'Vehicles & Accessories',   icon: 'car-outline',                    color: '#64748B' },
  { id: 'mobile-phones-tablets',  name: 'Mobile Phones & Tablets',  icon: 'phone-portrait-outline',         color: '#0EA5E9' },
  { id: 'computers-accessories',  name: 'Computers & Accessories',  icon: 'laptop-outline',                 color: '#6366F1' },
  { id: 'services',               name: 'Services',                 icon: 'briefcase-outline',              color: '#0891B2' },
  { id: 'free-items',             name: 'Free Items',               icon: 'gift-outline',                   color: '#16A34A' },
  { id: 'lost-found',             name: 'Lost & Found',             icon: 'search-outline',                 color: '#DC2626' },
  { id: 'others',                 name: 'Others',                   icon: 'ellipsis-horizontal-outline',    color: '#78716C' },
];

export function getCategoryById(id: string): MarketplaceCategory | undefined {
  return MARKETPLACE_CATEGORIES.find((c) => c.id === id);
}

export function getCategoryByName(name: string): MarketplaceCategory | undefined {
  return MARKETPLACE_CATEGORIES.find(
    (c) => c.name.toLowerCase() === name.toLowerCase()
  );
}

/** Returns a display-safe category name from stored DB value */
export function getCategoryName(stored: string): string {
  const byName = getCategoryByName(stored);
  if (byName) return byName.name;
  const byId = getCategoryById(stored);
  return byId?.name ?? stored;
}

/** Resolved category object from any stored value (id or name) */
export function resolveCategory(stored: string): MarketplaceCategory {
  return (
    getCategoryByName(stored) ??
    getCategoryById(stored) ??
    MARKETPLACE_CATEGORIES[MARKETPLACE_CATEGORIES.length - 1]
  );
}
