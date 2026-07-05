import { createClient } from "@/lib/supabase/server";
import { getPublicImageUrl } from "@/lib/supabase/client";
import { getCategoryDisplay, formatCents, type Listing } from "@/lib/types";
import Link from "next/link";
import { Package, Eye, MapPin } from "lucide-react";
import ToggleActive from "./ToggleActive";

export default async function MyListingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: listings } = await supabase
    .from("listings")
    .select("*")
    .eq("owner_id", user!.id)
    .order("created_at", { ascending: false });

  const items = (listings ?? []) as Listing[];
  const active = items.filter((l) => l.is_active);
  const inactive = items.filter((l) => !l.is_active);

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 mb-0.5">My Listings</h1>
          <p className="text-slate-500 text-sm">
            {active.length} active · {inactive.length} paused
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 text-sm font-medium rounded-xl">
          <Package className="w-4 h-4" />
          New listings via mobile app
        </div>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <Package className="w-12 h-12 text-slate-300 mb-4" />
          <p className="text-slate-500 font-medium">No listings yet</p>
          <p className="text-sm text-slate-400 mt-2 max-w-xs">
            Open the HomeShare mobile app to create your first listing with photos.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-4 gap-y-8">
          {items.map((listing) => {
            const imgUrl = listing.image_paths?.[0]
              ? getPublicImageUrl(listing.image_paths[0])
              : null;
            const cat = getCategoryDisplay(listing.category);

            return (
              <div
                key={listing.id}
                className={`group ${!listing.is_active ? "opacity-60" : ""}`}
              >
                {/* Square image */}
                <div className="relative aspect-square rounded-2xl overflow-hidden bg-slate-100 mb-3">
                  {imgUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imgUrl}
                      alt={listing.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-4xl bg-gradient-to-br from-slate-100 to-slate-200">
                      {cat.icon}
                    </div>
                  )}

                  {/* Category pill */}
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-white/90 backdrop-blur-sm rounded-full text-[10px] font-semibold text-slate-700">
                    {cat.icon} {cat.name}
                  </span>

                  {/* Paused overlay */}
                  {!listing.is_active && (
                    <div className="absolute inset-0 bg-white/50 flex items-center justify-center">
                      <span className="text-xs font-semibold text-slate-600 bg-white px-3 py-1.5 rounded-full border border-slate-200 shadow-sm">
                        Paused
                      </span>
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="space-y-0.5 px-0.5 mb-2.5">
                  <h3 className="font-semibold text-slate-900 text-sm leading-snug line-clamp-1">
                    {listing.title}
                  </h3>
                  {listing.city && (
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3 shrink-0" />
                      {listing.city}
                    </p>
                  )}
                  <p className="text-sm">
                    <span className="font-semibold text-slate-900">
                      {formatCents(listing.daily_price_cents)}
                    </span>
                    <span className="text-slate-500 font-normal"> / day</span>
                  </p>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <Link
                    href={`/listings/${listing.id}`}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                  >
                    <Eye className="w-3 h-3" />
                    View
                  </Link>
                  <ToggleActive listingId={listing.id} isActive={listing.is_active} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
