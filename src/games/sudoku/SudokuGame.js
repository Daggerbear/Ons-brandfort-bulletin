// src/games/sudoku/SudokuGame.js
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import PhaserGame from "../core/PhaserGame";
import GameSponsorBanner from "@/components/GameSponsorBanner";
import { useLang } from "@/components/LangProvider";
import { makeSudokuTitle } from "./title";
import { makeSudokuScene } from "./SudokuScene";

// Full-screen game: title screen, then the game, all inside one Phaser canvas.
// The sponsor banner shows on the title screen only.
export default function SudokuGame() {
  const { lang } = useLang();
  const router = useRouter();
  const [onTitle, setOnTitle] = useState(true);

  const scenes = (Phaser) => [
    makeSudokuTitle(Phaser, { lang, onBack: () => router.push("/games") }),
    makeSudokuScene(Phaser, { lang }),
  ];

  return (
    <main className="fixed inset-0 z-[70] bg-black">
      <PhaserGame
        scenes={scenes}
        background="#070914"
        onReady={(game) => game.events.on("scene-change", (key) => setOnTitle(key === "title"))}
      />
      {onTitle && (
        <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center">
          <div className="pointer-events-auto" style={{ transform: "scale(0.6)", transformOrigin: "bottom center" }}>
            <GameSponsorBanner gameSlug="sudoku" />
          </div>
        </div>
      )}
    </main>
  );
}
