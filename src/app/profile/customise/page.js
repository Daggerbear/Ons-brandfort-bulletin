// src/app/profile/customise/page.js
"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { useLang } from "@/components/LangProvider";
import { useHunter } from "@/lib/useHunter";
import { HUNTERS_ENABLED } from "@/lib/features";
import { useCosmetics, KINDS, FALLBACK } from "@/lib/useCosmetics";
import AvatarFrame from "@/components/cosmetics/AvatarFrame";
import ProfileShell from "@/components/profile/ProfileShell";

const text = {
  af: {
    back: "← Terug na die Bulletin",
    title: "Pasmaak",
    sub: "Maak dit joune. Alles word met BB verdien, nooit met geld gekoop nie.",
    signIn: "Teken in om hierdie bladsy te sien.",
    kinds: { frame: "Rame", theme: "Temas", badge: "Kentekens", avatar: "Avatars", title: "Titels", effect: "Effekte" },
    filters: { all: "Alles", owned: "Myne", limited: "Beperk" },
    equipped: "✓ Aan",
    equip: "Dra",
    remove: "Haal af",
    buy: "Koop",
    earned: "🔒 Word verdien",
    needHunter: "Word 'n Hunter om BB te verdien",
    limited: "BEPERKTE TYD",
    left: "oor",
    yourBB: "Jou BB",
    preview: "Voorskou",
    reset: "Terug na wat ek dra",
    bought: "Gekoop en aangetrek!",
    notEnough: "Nie genoeg BB nie.",
    owned: "Jy besit dit al.",
    ended: "Die verkoping is verby.",
    failed: "Dit het nie gewerk nie. Probeer weer.",
    empty: "Niks hier nie.",
    noShop: "Die winkel is nog nie reg nie. Probeer later weer.",
    rarity: { common: "Gewoon", rare: "Skaars", epic: "Epies", legendary: "Legendaries" },
  },
  en: {
    back: "← Back to the Bulletin",
    title: "Customise",
    sub: "Make it yours. Everything is earned with BB, never bought with money.",
    signIn: "Sign in to see this page.",
    kinds: { frame: "Frames", theme: "Themes", badge: "Badges", avatar: "Avatars", title: "Titles", effect: "Effects" },
    filters: { all: "All", owned: "Owned", limited: "Limited" },
    equipped: "✓ Equipped",
    equip: "Equip",
    remove: "Remove",
    buy: "Buy",
    earned: "🔒 Earned in-game",
    needHunter: "Become a Hunter to earn BB",
    limited: "LIMITED TIME",
    left: "left",
    yourBB: "Your BB",
    preview: "Preview",
    reset: "Back to what I'm wearing",
    bought: "Bought and equipped!",
    notEnough: "Not enough BB.",
    owned: "You already own this.",
    ended: "This sale has ended.",
    failed: "That did not work. Please try again.",
    empty: "Nothing here.",
    noShop: "The shop is not ready yet. Please try again later.",
    rarity: { common: "Common", rare: "Rare", epic: "Epic", legendary: "Legendary" },
  },
};
const RARITY = { common: "#94a3b8", rare: "#38bdf8", epic: "#c084fc", legendary: "#fbbf24" };
const OPTIONAL = ["badge", "effect"]; // these can be taken off completely

const leftText = (until) => {
  const ms = new Date(until).getTime() - Date.now();
  if (ms <= 0) return "";
  const h = Math.floor(ms / 36e5);
  return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : `${h}h ${Math.floor((ms % 36e5) / 6e4)}m`;
};

export default function CustomisePage() {
  const { user, loading } = useAuth();
  const inCafe = (usePathname() || "").startsWith("/games"); // shown as the Glitch Cafe shop tab
  const { lang } = useLang();
  const L = lang === "af" ? "af" : "en";
  const t = text[L];
  const { hunter } = useHunter();
  const isHunter = HUNTERS_ENABLED && !!hunter;
  const { items, keys, isOwned, reload } = useCosmetics();
  const [bb, setBb] = useState(null);
  const [kind, setKind] = useState("frame");
  const [filter, setFilter] = useState("all");
  const [preview, setPreview] = useState({});
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState(null);

  const loadBB = async () => {
    const { data, error } = await supabase.from("hunter_inventory").select("item, qty");
    if (!error) setBb((data || []).find((r) => r.item === "bb")?.qty ?? 0);
  };
  useEffect(() => {
    if (user && isHunter) loadBB();
  }, [user, isHunter]);

  const meta = user?.user_metadata || {};
  const photo = meta.avatar_url || meta.picture || "";
  const name = hunter?.gamer_name || meta.full_name || meta.name || "";
  const eff = { ...keys, ...preview };
  const pick = (k) => items.find((i) => i.key === eff[k]) || null;
  const previewing = Object.keys(preview).length > 0;
  const th = { ...FALLBACK.theme, ...(pick("theme")?.data || {}) };
  const titleItem = pick("title");
  const badge = pick("badge")?.data?.emoji;

  const list = useMemo(() => {
    const now = Date.now();
    return items
      .filter((i) => i.kind === kind)
      .filter((i) => {
        const ended = i.limited_until && new Date(i.limited_until).getTime() < now;
        if (ended && !isOwned(i)) return false;
        if (filter === "owned") return isOwned(i);
        if (filter === "limited") return !!i.limited_until && !ended;
        return true;
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, kind, filter, keys, preview]);

  const call = async (fn, args, okMsg) => {
    setMsg(null);
    const { error } = await supabase.rpc(fn, args);
    if (error) {
      const m = error.message || "";
      setMsg({ ok: false, text: m.includes("not_enough") ? t.notEnough : m.includes("already") ? t.owned : m.includes("ended") ? t.ended : t.failed });
      return false;
    }
    if (okMsg) setMsg({ ok: true, text: okMsg });
    return true;
  };

  const equip = async (item) => {
    setBusy(item.key);
    if (await call("cosmetic_equip", { p_kind: item.kind, p_key: item.key })) {
      setPreview((p) => {
        const n = { ...p };
        delete n[item.kind];
        return n;
      });
      await reload();
      window.dispatchEvent(new Event("cafe-refresh"));
    }
    setBusy(null);
  };
  const remove = async (k) => {
    setBusy(k);
    if (await call("cosmetic_equip", { p_kind: k, p_key: null })) {
      await reload();
      window.dispatchEvent(new Event("cafe-refresh"));
    }
    setBusy(null);
  };
  const buy = async (item) => {
    setBusy(item.key);
    if (await call("cosmetic_buy", { p_key: item.key }, t.bought)) {
      await call("cosmetic_equip", { p_kind: item.kind, p_key: item.key });
      await Promise.all([reload(), loadBB()]);
      window.dispatchEvent(new Event("cafe-refresh"));
      setPreview((p) => {
        const n = { ...p };
        delete n[item.kind];
        return n;
      });
    }
    setBusy(null);
  };

  const thumb = (item) => {
    const d = item.data || {};
    if (item.kind === "theme") return <span style={{ display: "block", width: "100%", height: 64, borderRadius: 12, background: `linear-gradient(150deg, ${d.from}, ${d.via} 55%, ${d.to})`, border: `1px solid ${d.accent}88` }} />;
    if (item.kind === "badge") return <span style={{ fontSize: 40, lineHeight: "64px" }}>{d.emoji}</span>;
    if (item.kind === "title") return <span style={{ display: "inline-block", marginTop: 14, borderRadius: 999, border: "1px solid rgba(255,255,255,.25)", padding: "6px 14px", fontSize: 13, fontWeight: 800, color: th.accent }}>{L === "af" ? item.name_af : item.name_en}</span>;
    return (
      <span style={{ display: "inline-block", padding: item.kind === "frame" && d.crown ? "10px 0 0" : 0 }}>
        <AvatarFrame
          size={64}
          photo={photo}
          name={name}
          frame={item.kind === "frame" ? d : pick("frame")?.data}
          avatar={item.kind === "avatar" ? (d.photo ? null : d) : null}
          effect={item.kind === "effect" ? d : null}
        />
      </span>
    );
  };

  return (
    <ProfileShell>
      {!inCafe && <Link href="/" className="pf-link text-sm">{t.back}</Link>}

      {loading ? (
        <div className="pf-card mt-6 h-40 animate-pulse" />
      ) : !user ? (
        <p className="pf-muted mt-6 text-center text-sm">{t.signIn}</p>
      ) : (
        <div className={`${inCafe ? "mt-0" : "mt-5"} space-y-4`}>

          <div style={{ borderRadius: 24, background: "#0b0614", border: "1px solid rgba(168,85,247,.35)", padding: 14, color: "#fff" }}>
            {/* the live preview */}
            <div style={inCafe
              ? { position: "sticky", top: "calc(3.25rem + env(safe-area-inset-top, 0px) + 6px)", zIndex: 5, display: "flex", alignItems: "center", gap: 14, borderRadius: 18, background: `linear-gradient(160deg, ${th.from}, ${th.via} 55%, ${th.to})`, border: `1px solid ${th.accent}88`, padding: "10px 14px", textAlign: "left", boxShadow: "0 8px 22px rgba(0,0,0,.55)" }
              : { borderRadius: 18, background: `linear-gradient(160deg, ${th.from}, ${th.via} 55%, ${th.to})`, border: `1px solid ${th.accent}66`, padding: "22px 12px 14px", textAlign: "center" }}>
              <div style={{ display: "flex", justifyContent: "center", flexShrink: 0, paddingTop: pick("frame")?.data?.crown ? (inCafe ? 8 : 12) : 0 }}>
                <AvatarFrame size={inCafe ? 72 : 112} photo={photo} name={name} frame={pick("frame")?.data} avatar={pick("avatar")?.data} effect={pick("effect")?.data} />
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
              <p style={{ marginTop: inCafe ? 0 : 10, fontSize: inCafe ? 16 : 18, fontWeight: 900 }}>{name} {badge}</p>
              {titleItem && <p style={{ fontSize: 12, fontWeight: 700, color: th.accent }}>{L === "af" ? titleItem.name_af : titleItem.name_en}</p>}
              <div style={{ marginTop: inCafe ? 6 : 10, display: "flex", justifyContent: inCafe ? "flex-start" : "center", gap: 8, flexWrap: "wrap" }}>
                {isHunter && <span style={{ borderRadius: 999, border: "1px solid rgba(250,204,21,.5)", padding: "4px 12px", fontSize: 12, fontWeight: 800, color: "#fde047" }}>🪙 {t.yourBB}: {bb ?? "–"}</span>}
                {previewing && (
                  <button type="button" onClick={() => setPreview({})} style={{ borderRadius: 999, border: "1px solid rgba(255,255,255,.3)", padding: "4px 12px", fontSize: 12, color: "#fff", background: "transparent" }}>
                    ↺ {t.reset}
                  </button>
                )}
              </div>
              </div>
            </div>
            <p style={{ margin: "10px 2px 0", fontSize: 11, color: "rgba(255,255,255,.55)" }}>{t.sub}</p>

            {/* kinds */}
            <div className="scrollbar-hide" style={{ display: "flex", gap: 6, overflowX: "auto", margin: "12px -2px 0", padding: "2px" }}>
              {KINDS.map((k) => (
                <button key={k} type="button" onClick={() => setKind(k)} aria-pressed={kind === k} style={{ flexShrink: 0, borderRadius: 12, padding: "8px 14px", fontSize: 12, fontWeight: 800, border: kind === k ? "1px solid #22d3ee" : "1px solid rgba(255,255,255,.15)", background: kind === k ? "linear-gradient(90deg,#22d3ee,#3b82f6)" : "transparent", color: kind === k ? "#000" : "#e2e8f0" }}>
                  {t.kinds[k]}
                </button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 6, margin: "10px 0 0" }}>
              {Object.keys(t.filters).map((f) => (
                <button key={f} type="button" onClick={() => setFilter(f)} aria-pressed={filter === f} style={{ borderRadius: 999, padding: "5px 12px", fontSize: 11, fontWeight: 700, border: filter === f ? "1px solid #f472b6" : "1px solid rgba(255,255,255,.15)", color: filter === f ? "#f9a8d4" : "#94a3b8", background: "transparent" }}>
                  {t.filters[f]}
                </button>
              ))}
            </div>

            {msg && <p style={{ marginTop: 10, fontSize: 12, fontWeight: 700, color: msg.ok ? "#86efac" : "#fca5a5" }}>{msg.text}</p>}

            {/* the items */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 12 }}>
              {list.map((item) => {
                const owned = isOwned(item);
                const worn = keys[item.kind] === item.key;
                const seen = eff[item.kind] === item.key;
                const price = item.price;
                const afford = bb !== null && price !== null && bb >= price;
                const color = RARITY[item.rarity] || RARITY.common;
                return (
                  <div
                    key={item.key}
                    onClick={() => setPreview((p) => ({ ...p, [item.kind]: item.key }))}
                    style={{ position: "relative", borderRadius: 16, border: `1.5px solid ${seen ? "#22d3ee" : color + "77"}`, background: "linear-gradient(180deg,#14092c,#0b0614)", padding: "12px 8px 10px", textAlign: "center", cursor: "pointer", boxShadow: seen ? "0 0 16px rgba(34,211,238,.35)" : "none" }}
                  >
                    {item.limited_until && (
                      <span style={{ position: "absolute", left: 6, top: 6, borderRadius: 6, background: "#ef4444", padding: "2px 6px", fontSize: 8, fontWeight: 900 }}>
                        ⏱ {leftText(item.limited_until)}
                      </span>
                    )}
                    {owned && <span style={{ position: "absolute", right: 6, top: 6, borderRadius: 6, background: "#16a34a", padding: "2px 6px", fontSize: 8, fontWeight: 900 }}>✓</span>}
                    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 72, paddingTop: 10 }}>{thumb(item)}</div>
                    <p style={{ marginTop: 6, fontSize: 13, fontWeight: 800 }}>{L === "af" ? item.name_af : item.name_en}</p>
                    <p style={{ fontSize: 9, fontWeight: 800, letterSpacing: ".12em", color }}>{t.rarity[item.rarity]?.toUpperCase()}</p>
                    <p style={{ margin: "4px 0 8px", fontSize: 10, lineHeight: 1.3, color: "rgba(255,255,255,.55)", minHeight: 26 }}>{L === "af" ? item.desc_af : item.desc_en}</p>
                    <div onClick={(e) => e.stopPropagation()}>
                      {worn ? (
                        <div style={{ display: "flex", gap: 6 }}>
                          <span style={{ flex: 1, borderRadius: 10, border: "1px solid #22d3ee", padding: "7px 0", fontSize: 12, fontWeight: 800, color: "#67e8f9" }}>{t.equipped}</span>
                          {OPTIONAL.includes(item.kind) && (
                            <button type="button" disabled={busy === item.kind} onClick={() => remove(item.kind)} style={{ borderRadius: 10, border: "1px solid rgba(255,255,255,.25)", padding: "7px 10px", fontSize: 11, color: "#cbd5e1", background: "transparent" }}>✕</button>
                          )}
                        </div>
                      ) : owned ? (
                        <button type="button" disabled={busy === item.key} onClick={() => equip(item)} style={{ width: "100%", borderRadius: 10, padding: "8px 0", fontSize: 12, fontWeight: 900, color: "#000", background: "linear-gradient(90deg,#22d3ee,#3b82f6)", border: "none" }}>
                          {t.equip}
                        </button>
                      ) : price === null ? (
                        <span style={{ display: "block", borderRadius: 10, border: "1px dashed rgba(255,255,255,.25)", padding: "7px 0", fontSize: 11, color: "#94a3b8" }}>{t.earned}</span>
                      ) : !isHunter ? (
                        <Link href="/profile/hunter" style={{ display: "block", borderRadius: 10, border: "1px solid rgba(250,204,21,.5)", padding: "7px 4px", fontSize: 10, fontWeight: 800, color: "#fde047", textDecoration: "none" }}>
                          🪙 {price} · {t.needHunter}
                        </Link>
                      ) : (
                        <button type="button" disabled={!afford || busy === item.key} onClick={() => buy(item)} style={{ width: "100%", borderRadius: 10, padding: "8px 0", fontSize: 12, fontWeight: 900, border: "none", color: afford ? "#000" : "#64748b", background: afford ? "linear-gradient(90deg,#fde047,#f59e0b)" : "#1e293b" }}>
                          🪙 {price} BB · {t.buy}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            {list.length === 0 && <p style={{ marginTop: 14, textAlign: "center", fontSize: 12, color: "#94a3b8" }}>{items.length === 0 ? t.noShop : t.empty}</p>}
          </div>
        </div>
      )}
    </ProfileShell>
  );
}
