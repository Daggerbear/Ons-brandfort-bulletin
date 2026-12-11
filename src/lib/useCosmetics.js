// src/lib/useCosmetics.js
// What exists in the shop, what you own, and what you are wearing.
"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";

export const KINDS = ["frame", "theme", "badge", "avatar", "title", "effect"];
// what you wear when you have not picked anything (all free, and built into the game)
export const DEFAULTS = { frame: "frame_default", theme: "theme_default", avatar: "avatar_photo", title: "title_newcomer", badge: null, effect: null };
export const FALLBACK = {
  frame: { ring: ["#22d3ee", "#a855f7", "#ec4899"], anim: "spin", orbit: null, crown: null, w: 4 },
  theme: { from: "#150a2e", via: "#0d0a24", to: "#06101f", accent: "#22d3ee" },
};

let catalogue = null; // the catalogue hardly ever changes, so it is fetched once per visit

export function useCosmetics() {
  const { user } = useAuth();
  const userId = user?.id;
  const [items, setItems] = useState(catalogue || []);
  const [owned, setOwned] = useState(() => new Set());
  const [keys, setKeys] = useState({ ...DEFAULTS });
  const [loading, setLoading] = useState(!catalogue);

  const load = useCallback(async () => {
    const jobs = [supabase.from("cosmetic_items").select("*").order("sort")];
    if (userId) {
      jobs.push(supabase.from("user_cosmetics").select("item_key"));
      jobs.push(supabase.from("user_equipped").select("*").maybeSingle());
    }
    const [cat, own, eq] = await Promise.all(jobs);
    if (!cat.error && cat.data) {
      catalogue = cat.data;
      setItems(cat.data);
    }
    if (own && !own.error) setOwned(new Set((own.data || []).map((r) => r.item_key)));
    const row = eq && !eq.error ? eq.data : null;
    setKeys({
      frame: row?.frame || DEFAULTS.frame,
      theme: row?.theme || DEFAULTS.theme,
      avatar: row?.avatar || DEFAULTS.avatar,
      title: row?.title || DEFAULTS.title,
      badge: row?.badge || null,
      effect: row?.effect || null,
    });
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const byKey = (k) => (k ? items.find((i) => i.key === k) || null : null);
  const equipped = Object.fromEntries(KINDS.map((k) => [k, byKey(keys[k])]));
  const isOwned = (item) => !!item && (item.price === 0 || owned.has(item.key));
  return { items, owned, keys, equipped, loading, reload: load, isOwned };
}
