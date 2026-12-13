// src/components/FeedCards.js
"use client";
import Link from "next/link";
import SafeImage from "@/components/SafeImage";

// One card style for Buy & Sell, Housing and Jobs. Same shell as a post (rounded, left colour bar, p-4)
// and always the same 16:9 picture area, so every card in the feed lines up.
const STRIPE = {
  "text-amber-400": "border-l-amber-400 from-amber-500/10",
  "text-sky-400": "border-l-sky-400 from-sky-500/10",
  "text-emerald-400": "border-l-emerald-400 from-emerald-500/10",
};

export function ListingCard({ href, icon, badge, tag, tagClass, title, meta, price, image, ago }) {
  const stripe = STRIPE[tagClass] || "border-l-orange-400 from-orange-500/10";
  const placeholder = (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-neutral-800 to-neutral-900 text-5xl">{icon}</div>
  );
  return (
    <Link
      href={href}
      className={`block rounded-2xl border border-l-4 border-neutral-800 bg-gradient-to-br to-neutral-900 p-4 transition active:scale-[0.99] hover:border-orange-500 ${stripe}`}
    >
      <div className="mb-3 flex items-center gap-3">
        {badge ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/ui/badges/badge_${badge}.png`} alt="" width={44} height={44} className="h-11 w-11 flex-shrink-0" style={{ imageRendering: "pixelated" }} />
        ) : (
          <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-neutral-800 text-lg">{icon}</span>
        )}
        <div className="min-w-0 flex-1">
          <p className={`truncate text-sm font-bold uppercase tracking-wide ${tagClass}`}>{tag}</p>
          <p className="text-xs text-neutral-500">{ago}</p>
        </div>
        {price && (
          <span className="flex-shrink-0 rounded-full bg-orange-500/15 px-3 py-1 text-sm font-bold text-orange-400">{price}</span>
        )}
      </div>
      <p className="line-clamp-2 text-base font-semibold text-white">{title}</p>
      {meta && <p className="mt-1 truncate text-xs text-neutral-400">{meta}</p>}
      <div className="relative mt-3 aspect-video w-full overflow-hidden rounded-xl bg-neutral-800">
        {image ? (
          <SafeImage src={image} alt={title || ""} fill sizes="(max-width: 672px) 100vw, 640px" className="object-cover" fallback={placeholder} />
        ) : (
          placeholder
        )}
      </div>
    </Link>
  );
}

export function AdCard({ ad, lang = "af" }) {
  const href = ad.business_id ? `/business/${ad.business_id}` : "/besighede";
  return (
    <Link
      href={href}
      className="block rounded-2xl border border-neutral-800 bg-neutral-900 p-3 transition hover:border-orange-500"
    >
      <p className="mb-2 flex items-center justify-between text-xs">
        <span className="font-semibold text-white">{ad.business_name}</span>
        <span className="text-[10px] uppercase tracking-wide text-neutral-500">
          {lang === "af" ? "Geborg" : "Sponsored"}
        </span>
      </p>
      <SafeImage
        src={ad.image_url}
        alt={ad.business_name || ""}
        width={800}
        height={400}
        className="w-full rounded-xl object-cover"
      />
    </Link>
  );
}

export function EventTile({ event }) {
  return (
    <Link
      href={`/events/${event.id}`}
      className="w-40 flex-shrink-0 overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-900 transition hover:border-orange-500"
    >
      <div className="relative h-20 w-full bg-gradient-to-br from-orange-900 to-neutral-900">
        {event.image_url && (
          <SafeImage
            src={event.image_url}
            alt={event.title || ""}
            fill
            sizes="160px"
            className="object-cover"
          />
        )}
      </div>
      <div className="p-2.5">
        <p className="line-clamp-2 text-sm font-semibold text-white">{event.title}</p>
        <p className="mt-1 truncate text-[11px] text-neutral-400">
          {event.date} {event.time && `· ${event.time}`}
        </p>
      </div>
    </Link>
  );
}