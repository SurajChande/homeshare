export type BookingStatus =
  | 'pending'
  | 'approved'
  | 'paid'
  | 'active'
  | 'completed'
  | 'declined'
  | 'cancelled';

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
  profiles?: Pick<Profile, 'display_name' | 'city'>;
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
  listings?: Pick<Listing, 'title' | 'image_paths' | 'daily_price_cents'>;
}

export interface Message {
  id: string;
  booking_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

export interface ListingFilters {
  search?: string;
  category?: string | null;
  minPriceCents?: number;
  maxPriceCents?: number;
  city?: string;
}

export interface ConversationPreview {
  booking_id: string;
  listing_title: string;
  other_party_name: string;
  last_message: string | null;
  last_message_at: string | null;
}

export interface Favorite {
  id: string;
  user_id: string;
  listing_id: string;
  created_at: string;
  listings?: Listing;
}

export interface WatchlistItem {
  id: string;
  user_id: string;
  listing_id: string;
  created_at: string;
  notify_price_drop: boolean;
  notify_sold: boolean;
  listings?: Listing;
}

export interface MarketplaceCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export type MembershipRole = 'resident' | 'committee';
export type MembershipStatus = 'pending' | 'verified' | 'rejected';

export interface Society {
  id: string;
  name: string;
  ward: string | null;
  city: string;
  created_at: string;
}

export interface Membership {
  id: string;
  society_id: string;
  user_id: string;
  flat: string;
  role: MembershipRole;
  status: MembershipStatus;
  created_at: string;
  societies?: Pick<Society, 'id' | 'name' | 'city' | 'ward'>;
  profiles?: Pick<Profile, 'display_name'>;
}

export type ComplaintCategory =
  | 'water'
  | 'plumbing'
  | 'drainage'
  | 'electricity'
  | 'cleanliness'
  | 'security'
  | 'parking'
  | 'noise'
  | 'other';

export type ComplaintStatus =
  | 'reported'
  | 'assigned'
  | 'in_progress'
  | 'resolved'
  | 'confirmed';

export interface Complaint {
  id: string;
  society_id: string;
  reporter_id: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  status: ComplaintStatus;
  assigned_to: string | null;
  due_date: string | null;
  cost_paise: number | null;
  households_affected: number;
  image_path: string | null;
  created_at: string;
  updated_at: string;
  societies?: Pick<Society, 'id' | 'name'>;
  reporter?: Pick<Profile, 'id' | 'display_name'>;
  assignee?: Pick<Profile, 'id' | 'display_name'> | null;
}

export interface ComplaintHistory {
  id: number;
  complaint_id: string;
  status: ComplaintStatus;
  changed_by: string | null;
  changed_at: string;
}
