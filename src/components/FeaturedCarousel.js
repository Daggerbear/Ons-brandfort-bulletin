"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { supabase } from "@/lib/supabase";

const AUTO_MS = 5000; // time between automatic slides
const IDLE_MS = 8000; // after a swipe, wait this long before auto-scrolling again

export default function FeaturedCarousel({ lang }) {
  const [featured, setFeatured] = useState([]);
  const [index, setIndex] = useState(0);
  const trackRef = useRef(null);
  const sectionRef = useRef(null);
  const pausedUntil = useRef(0);
  const inView = useRef(true);

  const text = {
    af: {
      label: "Uitgelig: Plaaslike Besighede",
      sponsored: "Geborg",
      empty: "Wil jy hier wees? Kontak Jaco om jou besigheid uit te lig.",
      featured: "Uitgelig",
    },
    en: {
      label: "Featured Local Businesses",
      sponsored: "Sponsored",
      empty: "Want to be here? Contact Jaco to feature your business.",
      featured: "Featured",
    },
  };
  const t = text[lang] || text.af;

  useEffect(() => {
    (async () => {
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from("featured_businesses")
        .select("*, businesses(*)")
        .eq("active", true)
        .or(`featured_until.is.null,featured_until.gt.${nowIso}`)
        .order("display_order", { ascending: true });
      if (!error) setFeatured(data || []);
    })();
  }, []);

  const slideWidth = () => {
    const el = trackRef.current;
    const first = el?.children[0];
    if (!el || !first) return 0;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    return first.getBoundingClientRect().width + gap;
  };

  const goTo = (i) => {
    const el = trackRef.current;
    const w = slideWidth();
    if (!el || !w) return;
    el.scrollTo({ left: i * w, behavior: "smooth" });
  };

  // dots follow the real scroll position, so swiping and auto-scroll agree
  const onScroll = () => {
    const el = trackRef.current;
    const w = slideWidth();
    if (!el || !w) return;
    const i = Math.min(featured.length - 1, Math.max(0, Math.round(el.scrollLeft / w)));
    setIndex((prev) => (prev === i ? prev : i));
  };

  // a finger on the carousel pauses the auto-scroll for a while
  const hold = () => {
    pausedUntil.current = Date.now() + IDLE_MS;
  };

  // auto-scroll: only while visible, not touched, and the person hasn't asked for less motion
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => (inView.current = e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, [featured.length]);

  useEffect(() => {
    if (featured.length <= 1) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      if (!inView.current || document.hidden || Date.now() < pausedUntil.current) return;
      const el = trackRef.current;
      const w = slideWidth();
      if (!el || !w) return;
      const current = Math.round(el.scrollLeft / w);
      goTo(current + 1 >= featured.length ? 0 : current + 1);
    }, AUTO_MS);
    return () => clearInterval(timer);
  }, [featured.length]); // eslint-disable-line react-hooks/exhaustive-deps

  if (featured.length === 0) {
    return (
      <section className="w-full border-y border-neutral-800 bg-neutral-950 py-6">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-neutral-400">{t.label}</h2>
          <div className="rounded-2xl border border-dashed border-neutral-700 bg-neutral-900 p-6 text-center">
            <p className="text-sm text-neutral-400">{t.empty}</p>
          </div>
        </div>
      </section>
    );
  }

  const many = featured.length > 1;

  return (
    <section ref={sectionRef} className="w-full border-y border-neutral-800 bg-neutral-950 py-6">
      <div className="mx-auto mb-3 flex max-w-2xl items-center gap-2 px-4 sm:px-6">
        <h2 className="text-sm font-bold uppercase tracking-wide text-neutral-400">{t.label}</h2>
        <span className="rounded-full border border-neutral-700 px-2 py-0.5 text-[10px] uppercase tracking-wide text-neutral-500">
          {t.sponsored}
        </span>
      </div>

      <div
        ref={trackRef}
        onScroll={onScroll}
        onTouchStart={hold}
        onTouchMove={hold}
        onPointerDown={hold}
        onWheel={hold}
        className="scrollbar-hide mx-auto flex max-w-2xl snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-4 sm:px-6"
        style={{ scrollPaddingLeft: "1rem", WebkitOverflowScrolling: "touch" }}
      >
        {featured.map((item) => {
          const business = item.businesses;
          const name = business?.name || item.custom_name;
          const description = business?.description || item.custom_description;
          const displayImage = item.custom_image_url || business?.logo_url;
          const hasCustomFlyer = !!item.custom_image_url;
          const href = business ? `/business/${business.id}` : "#";
          return (
            <Link
              key={item.id}
              href={href}
              className={`relative block flex-shrink-0 snap-start overflow-hidden rounded-2xl border-2 border-yellow-500/70 bg-neutral-900 shadow-lg shadow-yellow-500/10 transition active:scale-[0.98] ${
                many ? "w-[88%]" : "w-full"
              }`}
            >
              <div className="flex items-center gap-1 bg-yellow-500 px-3 py-1 text-xs font-bold uppercase tracking-wide text-black">
                👑 {t.featured}
              </div>
              {displayImage && (
                <div className="relative w-full bg-black" style={{ aspectRatio: "3 / 2" }}>
                  <Image src={displayImage} alt={name || ""} fill sizes="(max-width: 672px) 88vw, 590px" className="object-contain" draggable={false} />
                </div>
              )}
              {!hasCustomFlyer && (
                <div className="p-4 pt-3">
                  <h3 className="text-lg font-semibold text-orange-400">{name}</h3>
                  {description && <p className="mt-1 line-clamp-2 text-sm text-neutral-400">{description}</p>}
                </div>
              )}
            </Link>
          );
        })}
      </div>

      {many && (
        <div className="mt-3 flex justify-center gap-2">
          {featured.map((_, i) => (
            <button
              key={i}
              onClick={() => {
                hold();
                goTo(i);
              }}
              aria-label={`Go to slide ${i + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${i === index ? "w-6 bg-orange-500" : "w-2 bg-neutral-700"}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
