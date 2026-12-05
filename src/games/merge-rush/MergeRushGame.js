// src/games/merge-rush/MergeRushGame.js
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import PhaserGame from "../core/PhaserGame";
import GameSponsorBanner from "@/components/GameSponsorBanner";
import { useLang } from "@/components/LangProvider";
import { saveScore, topScores, currentPlayerName } from "@/lib/scores";
import { makeMergeTitle } from "./title";
import { makeMergeScene } from "./MergeScene";

const TABLE = "merge_rush_scores";
const SHARE_URL = "https://ons-brandfort-bulletin.vercel.app/games/merge-rush";

// Full-screen game: title screen, then the game, all inside one Phaser canvas.
// The sponsor banner shows on the title screen only.
export default function MergeRushGame() {
  const { lang } = useLang();
  const router = useRouter();
  const [onTitle, setOnTitle] = useState(true);

  const shared = {
    lang,
    playerName: () => currentPlayerName(),
    topScores: async () => (await topScores(TABLE, 10)).map((r) => ({ name: r.player_name, score: r.score })),
  };

  const scenes = (Phaser) => [
    makeMergeTitle(Phaser, { ...shared, onBack: () => router.push("/games") }),
    makeMergeScene(Phaser, { ...shared, shareUrl: SHARE_URL, saveScore: (score) => saveScore(TABLE, score) }),
  ];

  return (
    <main className="fixed inset-0 z-[70] bg-black">
      <PhaserGame
        scenes={scenes}
        background="#0b0713"
        onReady={(game) => game.events.on("scene-change", (key) => setOnTitle(key === "title"))}
      />
      {onTitle && (
        <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center">
          <div className="pointer-events-auto" style={{ transform: "scale(0.6)", transformOrigin: "bottom center" }}>
            <GameSponsorBanner gameSlug="merge-rush" />
          </div>
        </div>
      )}
    </main>
  );
}
