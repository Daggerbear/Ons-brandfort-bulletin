// src/components/cosmetics/AvatarFrame.js
// A profile picture with its glowing frame, optional orbiting symbols, crown and floating effect.
// Everything is styled inline, so it looks the same wherever it is used.
"use client";
import { useState } from "react";
import { FALLBACK } from "@/lib/useCosmetics";

const CSS = `
@keyframes cf-spin { to { transform: rotate(360deg); } }
@keyframes cf-pulse { 0%,100% { opacity: .75; transform: scale(1); } 50% { opacity: 1; transform: scale(1.06); } }
@keyframes cf-flicker { 0%,100% { opacity: 1; } 8% { opacity: .55; } 12% { opacity: 1; } 60% { opacity: .85; } 64% { opacity: .5; } 68% { opacity: 1; } }
@keyframes cf-rise { 0% { transform: translateY(0) scale(.6); opacity: 0; } 15% { opacity: 1; } 100% { transform: translateY(-120%) scale(1); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .cf-anim { animation: none !important; } }
`;
const ANIM = {
  spin: "cf-spin 6s linear infinite",
  pulse: "cf-pulse 1.8s ease-in-out infinite",
  flicker: "cf-flicker 2.6s steps(1) infinite",
  none: "none",
};

// frame / avatar / effect are the `data` of the equipped items (or null)
export default function AvatarFrame({ size = 96, photo = "", name = "", frame = null, avatar = null, effect = null }) {
  const [bad, setBad] = useState(false);
  const f = { ...FALLBACK.frame, ...(frame || {}) };
  const ring = f.ring && f.ring.length ? f.ring : FALLBACK.frame.ring;
  const w = Math.max(3, Math.round((f.w || 4) * (size / 96)));
  const inner = size - w * 2;
  const showEmoji = avatar && avatar.emoji;
  const orbit = f.orbit ? Array.from({ length: 8 }) : [];

  return (
    <span style={{ position: "relative", display: "inline-block", width: size, height: size, flexShrink: 0 }}>
      <style>{CSS}</style>

      {/* the glowing ring */}
      <span
        className="cf-anim"
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          background: `conic-gradient(from 0deg, ${ring[0]}, ${ring[1] || ring[0]}, ${ring[2] || ring[0]}, ${ring[0]})`,
          animation: ANIM[f.anim] || ANIM.spin,
          boxShadow: `0 0 ${size * 0.22}px ${ring[0]}88`,
        }}
      />
      <span style={{ position: "absolute", inset: w, borderRadius: "50%", background: "#0b0614" }} />

      {/* the picture */}
      <span style={{ position: "absolute", inset: w + 2, borderRadius: "50%", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
        {showEmoji ? (
          <span style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: inner * 0.56, background: `linear-gradient(145deg, ${avatar.bg?.[0] || "#312e81"}, ${avatar.bg?.[1] || "#a855f7"})` }}>
            {avatar.emoji}
          </span>
        ) : photo && !bad ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" referrerPolicy="no-referrer" onError={() => setBad(true)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          <span style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: inner * 0.42, fontWeight: 900, color: "#fff", background: "linear-gradient(135deg,#c026d3,#06b6d4)" }}>
            {(name || "?").slice(0, 1).toUpperCase()}
          </span>
        )}
      </span>

      {/* symbols circling the frame */}
      {orbit.length > 0 && (
        <span className="cf-anim" style={{ position: "absolute", inset: -size * 0.06, animation: "cf-spin 16s linear infinite", pointerEvents: "none" }}>
          {orbit.map((_, i) => {
            const a = (i / orbit.length) * Math.PI * 2;
            return (
              <span
                key={i}
                style={{
                  position: "absolute",
                  left: `${50 + Math.cos(a) * 50}%`,
                  top: `${50 + Math.sin(a) * 50}%`,
                  transform: "translate(-50%,-50%)",
                  fontSize: size * 0.17,
                  lineHeight: 1,
                  filter: `drop-shadow(0 0 4px ${ring[0]})`,
                }}
              >
                {f.orbit}
              </span>
            );
          })}
        </span>
      )}

      {f.crown && (
        <span style={{ position: "absolute", left: "50%", top: -size * 0.2, transform: "translateX(-50%)", fontSize: size * 0.3, lineHeight: 1, filter: "drop-shadow(0 0 6px rgba(253,224,71,.9))" }}>{f.crown}</span>
      )}

      {/* floating effect */}
      {effect && effect.emoji && (
        <span style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span
              key={i}
              className="cf-anim"
              style={{
                position: "absolute",
                left: `${10 + i * 15}%`,
                bottom: "12%",
                fontSize: size * 0.15,
                lineHeight: 1,
                opacity: 0,
                animation: `cf-rise ${2.6 + (i % 3) * 0.5}s ease-out ${i * 0.45}s infinite`,
              }}
            >
              {effect.emoji}
            </span>
          ))}
        </span>
      )}
    </span>
  );
}
