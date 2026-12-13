// src/components/RouteBanner.js
// Night banner shown at the top of the main pages. Add a page by adding a line to BANNERS.
"use client";
import { usePathname } from "next/navigation";
import { useLang } from "@/components/LangProvider";

const TALK = { img: "08_town_talk", af: "Dorpspraatjies", en: "Town talk" };
const BIZ = { img: "02_business", af: "Besighede", en: "Businesses" };

const BANNERS = {
  "/": { img: "01_community_feed", af: "Ons Brandfort", en: "Our Brandfort" },
  "/besighede": BIZ,
  "/vind": BIZ,
  "/business": BIZ,
  "/classifieds": { img: "04_buy_sell", af: "Koop & verkoop", en: "Buy & sell" },
  "/housing": { img: "05_housing", af: "Behuising", en: "Housing" },
  "/jobs": { img: "06_jobs", af: "Werk", en: "Jobs" },
  "/business-updates": { img: "09_specials", af: "Spesiale aanbiedings", en: "Specials" },
  "/emergency": { img: "10_emergency", af: "Noodkontakte", en: "Emergency" },
  "/profile": { img: "12_profile", af: "My profiel", en: "My profile" },
  "/feed": TALK,
  "/community": TALK,
  "/groups": TALK,
};

export default function RouteBanner() {
  const path = (usePathname() || "/").replace(/(.)\/$/, "$1");
  const { lang } = useLang();
  const b = BANNERS[path];
  if (!b) return null;

  return (
    <div className="relative mx-auto aspect-[200/64] w-full max-w-2xl overflow-hidden border-b border-neutral-800">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/banners/${b.img}.png`}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        style={{ imageRendering: "pixelated" }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/20 to-transparent" />
      <h1 className="absolute bottom-3 left-4 text-2xl font-black tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] sm:text-3xl">
        {lang === "af" ? b.af : b.en}
      </h1>
    </div>
  );
}
