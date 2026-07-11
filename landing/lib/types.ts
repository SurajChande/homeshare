// Shared types — mirrors /lib/types.ts from the Expo app

export type BookingStatus =
  | "pending"
  | "approved"
  | "paid"
  | "active"
  | "completed"
  | "declined"
  | "cancelled";

export interface Profile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  city: string | null;
  is_admin: boolean;
  created_at: string;
}

export interface Listing {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  category: string;
  daily_price_cents: number;
  deposit_cents: number;
  city: string;
  latitude: number | null;
  longitude: number | null;
  image_paths: string[];
  is_active: boolean;
  created_at: string;
  profiles?: Pick<Profile, "display_name" | "city">;
}

export interface Booking {
  id: string;
  listing_id: string;
  renter_id: string;
  owner_id: string;
  start_date: string;
  end_date: string;
  status: BookingStatus;
  total_cents: number;
  stripe_payment_intent_id: string | null;
  created_at: string;
  updated_at: string;
  listings?: Pick<Listing, "title" | "image_paths" | "daily_price_cents">;
}

export interface Message {
  id: string;
  booking_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

export interface ConversationPreview {
  booking_id: string;
  listing_title: string;
  other_party_name: string;
  last_message: string | null;
  last_message_at: string | null;
}

export interface ListingFilters {
  search?: string;
  category?: string | null;
  city?: string;
}

export interface MarketplaceCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export const MARKETPLACE_CATEGORIES: MarketplaceCategory[] = [
  { id: "furniture",             name: "Furniture",               icon: "🛋️",  color: "#5E81F4" },
  { id: "electronics",           name: "Electronics",             icon: "📺",  color: "#F4A261" },
  { id: "home-appliances",       name: "Home Appliances",         icon: "🏠",  color: "#2EC4B6" },
  { id: "home-decor",            name: "Home Décor",              icon: "🎨",  color: "#E76F51" },
  { id: "kitchen-dining",        name: "Kitchen & Dining",        icon: "🍳",  color: "#E9C46A" },
  { id: "clothing-accessories",  name: "Clothing & Accessories",  icon: "👕",  color: "#F72585" },
  { id: "books-stationery",      name: "Books & Stationery",      icon: "📚",  color: "#7B2D8B" },
  { id: "baby-kids",             name: "Baby & Kids",             icon: "🧸",  color: "#FF6B8A" },
  { id: "sports-fitness",        name: "Sports & Fitness",        icon: "🏋️", color: "#22C55E" },
  { id: "musical-instruments",   name: "Musical Instruments",     icon: "🎸",  color: "#8B5CF6" },
  { id: "pets",                  name: "Pets",                    icon: "🐾",  color: "#F97316" },
  { id: "gardening",             name: "Gardening",               icon: "🌿",  color: "#15803D" },
  { id: "tools-diy",             name: "Tools & DIY",             icon: "🔧",  color: "#B45309" },
  { id: "vehicles-accessories",  name: "Vehicles & Accessories",  icon: "🚗",  color: "#64748B" },
  { id: "mobile-phones-tablets", name: "Mobile Phones & Tablets", icon: "📱",  color: "#0EA5E9" },
  { id: "computers-accessories", name: "Computers & Accessories", icon: "💻",  color: "#6366F1" },
  { id: "services",              name: "Services",                icon: "💼",  color: "#0891B2" },
  { id: "free-items",            name: "Free Items",              icon: "🎁",  color: "#16A34A" },
  { id: "lost-found",            name: "Lost & Found",            icon: "🔍",  color: "#DC2626" },
  { id: "others",                name: "Others",                  icon: "📦",  color: "#78716C" },
];

export function getCategoryDisplay(stored: string): MarketplaceCategory {
  return (
    MARKETPLACE_CATEGORIES.find(
      (c) => c.name.toLowerCase() === stored.toLowerCase()
    ) ??
    MARKETPLACE_CATEGORIES.find(
      (c) => c.id === stored
    ) ??
    MARKETPLACE_CATEGORIES[MARKETPLACE_CATEGORIES.length - 1]
  );
}

export const STATUS_LABELS: Record<BookingStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  paid: "Paid",
  active: "Active",
  completed: "Completed",
  declined: "Declined",
  cancelled: "Cancelled",
};

export const STATUS_COLORS: Record<BookingStatus, string> = {
  pending: "bg-amber-100 text-amber-700",
  approved: "bg-blue-100 text-blue-700",
  paid: "bg-indigo-100 text-indigo-700",
  active: "bg-emerald-100 text-emerald-700",
  completed: "bg-slate-100 text-slate-600",
  declined: "bg-red-100 text-red-700",
  cancelled: "bg-slate-100 text-slate-500",
};

export function formatCents(cents: number): string {
  return `₹${(cents / 100).toLocaleString("en-IN")}`;
}

export function rentalDays(startDate: string, endDate: string): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  return Math.max(
    1,
    Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
  );
}
