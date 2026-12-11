// src/components/profile/ProfileHero.js
// The top of the Bulletin profile: your photo and frame, name, title and bio, in the theme you chose.
// (Level, XP, BB and the game shortcuts now live in the Glitch Cafe profile at /games/me.)
"use client";
import { useLang } from "@/components/LangProvider";
import { useCosmetics, FALLBACK } from "@/lib/useCosmetics";
import AvatarFrame from "@/components/cosmetics/AvatarFrame";

export default function ProfileHero({ user, profile, roleLabel, signedInAs }) {
  const { lang } = useLang();
  const L = lang === "af" ? "af" : "en";
  const { equipped } = useCosmetics();

  const meta = user?.user_metadata || {};
  const photo = meta.avatar_url || meta.picture || "";
  const shown = profile?.display_name || meta.full_name || meta.name || "";
  const th = { ...FALLBACK.theme, ...(equipped.theme?.data || {}) };
  const titleItem = equipped.title;
  const titleText = titleItem ? (L === "af" ? titleItem.name_af : titleItem.name_en) : "";
  const badge = equipped.badge?.data?.emoji;

  return (
    <section
      style={{
        position: "relative",
        overflow: "hidden",
        borderRadius: 24,
        border: `1px solid ${th.accent}66`,
        background: `linear-gradient(160deg, ${th.from}, ${th.via} 55%, ${th.to})`,
        boxShadow: `0 0 30px ${th.accent}33`,
        padding: "26px 16px 18px",
        textAlign: "center",
        color: "#fff",
      }}
    >
      <span aria-hidden="true" style={{ position: "absolute", inset: 0, opacity: 0.18, backgroundImage: `linear-gradient(${th.accent} 1px, transparent 1px), linear-gradient(90deg, ${th.accent} 1px, transparent 1px)`, backgroundSize: "28px 28px", maskImage: "linear-gradient(180deg, #000, transparent 85%)", WebkitMaskImage: "linear-gradient(180deg, #000, transparent 85%)" }} />

      <div style={{ position: "relative" }}>
        <div style={{ display: "flex", justifyContent: "center", paddingTop: equipped.frame?.data?.crown ? 14 : 0 }}>
          <AvatarFrame size={104} photo={photo} name={shown} frame={equipped.frame?.data} avatar={equipped.avatar?.data} effect={equipped.effect?.data} />
        </div>

        <p style={{ marginTop: 12, fontSize: 22, fontWeight: 900, lineHeight: 1.1 }}>
          {shown} {badge && <span title="badge">{badge}</span>}
        </p>
        {titleText && <p style={{ marginTop: 4, fontSize: 13, fontWeight: 700, color: th.accent, letterSpacing: ".04em" }}>{titleText}</p>}
        {roleLabel && (
          <p style={{ display: "inline-block", marginTop: 8, borderRadius: 999, border: `1px solid ${th.accent}88`, background: "rgba(0,0,0,.35)", padding: "4px 12px", fontSize: 11, fontWeight: 800, color: th.accent }}>
            ✔ {roleLabel}
          </p>
        )}
        {profile?.bio && <p style={{ margin: "8px auto 0", maxWidth: 320, fontSize: 13, lineHeight: 1.4, color: "rgba(255,255,255,.78)" }}>{profile.bio}</p>}

        {signedInAs && user?.email && <p style={{ marginTop: 14, fontSize: 10, color: "rgba(255,255,255,.45)" }}>{signedInAs} {user.email}</p>}
      </div>
    </section>
  );
}
