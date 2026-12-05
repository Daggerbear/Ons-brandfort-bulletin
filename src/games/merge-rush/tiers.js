// src/games/merge-rush/tiers.js
// The merge chain: two of the same item merge into the next one. e = emoji, r = radius, pts = points for making it.
export const TIERS = [
  { e: "🪨", r: 22, color: 0x94a3b8, pts: 0, name: { en: "Pebble", af: "Klippie" } },
  { e: "🌽", r: 28, color: 0xfacc15, pts: 2, name: { en: "Maize", af: "Mielie" } },
  { e: "🍎", r: 35, color: 0xef4444, pts: 4, name: { en: "Apple", af: "Appel" } },
  { e: "🥟", r: 43, color: 0xf59e0b, pts: 8, name: { en: "Vetkoek", af: "Vetkoek" } },
  { e: "🥩", r: 52, color: 0xb91c1c, pts: 16, name: { en: "Biltong", af: "Biltong" } },
  { e: "🚜", r: 62, color: 0x22c55e, pts: 32, name: { en: "Tractor", af: "Trekker" } },
  { e: "🏗️", r: 73, color: 0x06b6d4, pts: 64, name: { en: "Silo", af: "Silo" } },
  { e: "📻", r: 85, color: 0xa855f7, pts: 128, name: { en: "Radio", af: "Radio" } },
  { e: "🏛️", r: 98, color: 0xec4899, pts: 256, name: { en: "Town Hall", af: "Stadsaal" } },
  { e: "👑", r: 112, color: 0xfde047, pts: 512, name: { en: "Brandfort", af: "Brandfort" } },
];
export const TOP_TIER_BONUS = 2000; // two top items vanish for this
