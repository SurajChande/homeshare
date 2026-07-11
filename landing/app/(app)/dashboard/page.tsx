import { createClient } from "@/lib/supabase/server";
import { getPublicImageUrl } from "@/lib/supabase/client";
import {
  MARKETPLACE_CATEGORIES,
  getCategoryDisplay,
  formatCents,
  type Listing,
} from "@/lib/types";
import Link from "next/link";
import { Search, MapPin, Package, Heart, SlidersHorizontal } from "lucide-react";

interface PageProps {
  searchParams: Promise<{
    search?: string;
    category?: string;
    city?: string;
  }>;
}

function ListingCard({ listing }: { listing: Listing }) {
  const imgUrl = listing.image_paths?.[0]
    ? getPublicImageUrl(listing.image_paths[0])
    : null;
  const cat = getCategoryDisplay(listing.category);

  return (
    <Link href={`/listings/${listing.id}`} className="group block">
      {/* Square image */}
      <div className="relative aspect-square rounded-2xl overflow-hidden bg-slate-100 mb-3">
        {imgUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imgUrl}
            alt={listing.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-5xl bg-gradient-to-br from-slate-100 to-slate-200">
            {cat.icon}
          </div>
        )}

        {/* Heart overlay */}
        <button
          aria-label="Save to wishlist"
          className="absolute top-3 right-3 p-1 text-white/90 hover:text-rose-400 transition-colors z-10"
          onClick={(e) => e.preventDefault()}
        >
          <Heart className="w-5 h-5 drop-shadow-md" strokeWidth={2.2} />
        </button>

        {/* Category pill */}
        <span
          className="absolute top-3 left-3 px-2.5 py-1 bg-white/90 backdrop-blur-sm rounded-full text-[11px] font-semibold text-slate-700"
          style={{ maxWidth: "55%" }}
        >
          <span className="mr-1">{cat.icon}</span>
          {cat.name}
        </span>

        {/* Inactive overlay */}
        {!listing.is_active && (
          <div className="absolute inset-0 bg-white/50 flex items-center justify-center">
            <span className="text-xs font-semibold text-slate-600 bg-white px-3 py-1.5 rounded-full border border-slate-200 shadow-sm">
              Unavailable
            </span>
          </div>
        )}
      </div>

      {/* Info — no card box, Airbnb-style text below image */}
      <div className="space-y-0.5 px-0.5">
        <div className="flex items-start justify-between gap-1">
          <h3 className="font-semibold text-slate-900 text-sm leading-snug line-clamp-1 group-hover:text-slate-700 transition-colors">
            {listing.title}
          </h3>
        </div>
        {listing.city && (
          <p className="text-sm text-slate-500 flex items-center gap-1">
            <MapPin className="w-3 h-3 shrink-0" />
            {listing.city}
          </p>
        )}
        {listing.profiles?.display_name && (
          <p className="text-xs text-slate-400">
            by {listing.profiles.display_name}
          </p>
        )}
        <p className="text-sm mt-1">
          <span className="font-semibold text-slate-900">
            {formatCents(listing.daily_price_cents)}
          </span>
          <span className="text-slate-500 font-normal"> / day</span>
        </p>
      </div>
    </Link>
  );
}

export default async function DashboardPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const { search, category, city } = params;

  const supabase = await createClient();

  let query = supabase
    .from("listings")
    .select("*, profiles(display_name, city)")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (category) {
    query = query.eq("category", category);
  }
  if (city?.trim()) {
    query = query.ilike("city", `%${city.trim()}%`);
  }
  if (search?.trim()) {
    query = query.or(
      `title.ilike.%${search.trim()}%,description.ilike.%${search.trim()}%`
    );
  }

  const { data: listings } = await query.limit(60);
  const items = (listings ?? []) as Listing[];

  const hasFilters = search || category || city;

  return (
    <div>
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-slate-900 mb-0.5">Browse listings</h1>
        <p className="text-slate-500 text-sm">
          Borrow what you need from neighbours in your community
        </p>
      </div>

      {/* Search + filter bar */}
      <form method="GET" className="flex flex-col sm:flex-row gap-2.5 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <input
            name="search"
            defaultValue={search}
            type="text"
            placeholder="Search listings…"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent shadow-sm"
          />
        </div>
        <div className="relative">
          <SlidersHorizontal className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <select
            name="category"
            defaultValue={category ?? ""}
            className="pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 shadow-sm appearance-none cursor-pointer"
          >
            <option value="">All categories</option>
            {MARKETPLACE_CATEGORIES.map((c) => (
              <option key={c.id} value={c.name}>
                {c.icon} {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="relative">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <input
            name="city"
            defaultValue={city}
            type="text"
            placeholder="City"
            className="pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 shadow-sm w-32"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-sm"
        >
          Search
        </button>
        {hasFilters && (
          <Link
            href="/dashboard"
            className="px-4 py-2.5 text-sm text-slate-500 hover:text-slate-800 rounded-xl border border-slate-200 bg-white text-center"
          >
            Clear
          </Link>
        )}
      </form>

      {/* Category horizontal scroll */}
      <div className="flex gap-2 mb-8 overflow-x-auto pb-2 scrollbar-hide -mx-4 px-4">
        <Link
          href="/dashboard"
          className={`shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
            !category
              ? "bg-slate-900 text-white"
              : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"
          }`}
        >
          All
        </Link>
        {MARKETPLACE_CATEGORIES.map((c) => {
          const isActive = category === c.name;
          return (
            <Link
              key={c.id}
              href={`/dashboard?${new URLSearchParams({
                ...(search ? { search } : {}),
                ...(city ? { city } : {}),
                category: c.name,
              }).toString()}`}
              className={`shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                isActive
                  ? "bg-slate-900 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"
              }`}
            >
              <span>{c.icon}</span>
              {c.name}
            </Link>
          );
        })}
      </div>

      {/* Results */}
      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <Package className="w-12 h-12 text-slate-300 mb-4" />
          <p className="text-slate-500 font-medium">No listings found</p>
          <p className="text-sm text-slate-400 mt-1">
            Try adjusting your filters or{" "}
            <Link href="/my-listings" className="text-indigo-600 hover:underline">
              post your own listing
            </Link>
            .
          </p>
        </div>
      ) : (
        <>
          <p className="text-sm text-slate-500 mb-5">
            {items.length} listing{items.length !== 1 ? "s" : ""} found
          </p>
          {/* Airbnb-style compact grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-4 gap-y-8">
            {items.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
