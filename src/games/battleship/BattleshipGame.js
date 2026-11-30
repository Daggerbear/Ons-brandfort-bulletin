// src/games/battleship/BattleshipGame.js
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import PhaserGame from "../core/PhaserGame";
import GameSponsorBanner from "@/components/GameSponsorBanner";
import { useLang } from "@/components/LangProvider";
import { makeBattleshipTitle } from "./title";
import { makeBattleshipScene } from "./BattleshipScene";

const SHARE_URL = "https://ons-brandfort-bulletin.vercel.app/games/battleship";

// Full-screen game: title screen, then the match, all inside one Phaser canvas.
// The sponsor banner shows on the title screen only.
export default function BattleshipGame() {
  const { lang } = useLang();
  const router = useRouter();
  const [onTitle, setOnTitle] = useState(true);

  const scenes = (Phaser) => [
    makeBattleshipTitle(Phaser, {
      lang,
      onBack: () => router.push("/games"),
      onOnline: () => router.push("/games/battleship/online"),
    }),
    makeBattleshipScene(Phaser, { lang, shareUrl: SHARE_URL }),
  ];

  return (
    <main className="fixed inset-0 z-[70] bg-black">
      <PhaserGame
        scenes={scenes}
        background="#04111f"
        onReady={(game) => game.events.on("scene-change", (key) => setOnTitle(key === "title"))}
      />
      {onTitle && (
        <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center">
          <div className="pointer-events-auto" style={{ transform: "scale(0.6)", transformOrigin: "bottom center" }}>
            <GameSponsorBanner gameSlug="battleship" />
          </div>
        </div>
      )}
    </main>
  );
}
