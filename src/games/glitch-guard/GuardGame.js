// src/games/glitch-guard/GuardGame.js
"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Pixelify_Sans } from "next/font/google";
import PhaserGame from "../core/PhaserGame";
import { setFont } from "../core/ui";
import { useLang } from "@/components/LangProvider";
import { makeScenes } from "./scenes";

// self-hosted by Next at build time, no runtime call to Google
const pixel = Pixelify_Sans({ subsets: ["latin"], display: "swap" });

export default function GuardGame() {
  const { lang } = useLang();
  const router = useRouter();
  const gameRef = useRef(null);
  const [ready, setReady] = useState(false);
  const L = lang === "af" ? "af" : "en";

  // the game starts once the pixel font is loaded (or after 2.5s, then it uses the normal font)
  useEffect(() => {
    let off = false;
    const family = pixel.style.fontFamily;
    setFont(family + ", system-ui, sans-serif");
    const go = () => {
      if (!off) setReady(true);
    };
    const t = setTimeout(go, 2500);
    const loads = document.fonts ? Promise.all([document.fonts.load("700 24px " + family), document.fonts.load("400 24px " + family)]) : Promise.resolve();
    loads.then(() => {
      clearTimeout(t);
      go();
    }).catch(go);
    return () => {
      off = true;
      clearTimeout(t);
      setFont(); // other games get their normal font back
    };
  }, []);

  // keep a battle safe when the phone sleeps or the tab closes
  useEffect(() => {
    const saveNow = () => {
      try {
        const f = gameRef.current && gameRef.current.registry.get("saveNow");
        if (f) f();
      } catch {}
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") saveNow();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", saveNow);
    return () => {
      saveNow();
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", saveNow);
    };
  }, []);

  return (
    <main className={"fixed inset-0 z-[70] bg-black " + pixel.className}>
      {ready && (
        <PhaserGame
          scenes={(Phaser) => makeScenes(Phaser, { lang: L, exit: () => router.push("/games") })}
          background="#050d1c"
          onReady={(g) => {
            gameRef.current = g;
          }}
        />
      )}
    </main>
  );
}
