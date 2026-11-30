// src/games/core/PhaserGame.js
"use client";
import { useEffect, useRef } from "react";

// Mounts one Phaser game inside a div. Every game in Glitch Cafe will use this.
//
// scenes: a function that receives Phaser and returns a Scene class (or an array of them).
//         It is called in the browser only, after Phaser has loaded, so nothing breaks on the server.
// width/height: the game's own coordinate space. 720 x 1280 is portrait phone size and looks
//               sharp on high-resolution screens. The canvas scales to fit the screen.
export default function PhaserGame({
  scenes,
  width = 720,
  height = 1280,
  background = "#050d1c",
  onReady,
  className = "",
  style,
}) {
  const box = useRef(null);

  useEffect(() => {
    let game = null;
    let cancelled = false;

    (async () => {
      // Phaser touches window when it loads, so it is only imported here in the browser
      const mod = await import("phaser");
      const Phaser = mod.default || mod;
      if (cancelled || !box.current) return;

      game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: box.current,
        width,
        height,
        backgroundColor: background,
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
        render: { antialias: true },
        input: { activePointers: 2 },
        scene: [].concat(scenes(Phaser)),
      });
      if (onReady) onReady(game, Phaser);
    })();

    return () => {
      cancelled = true;
      if (game) {
        game.destroy(true);
        game = null;
      }
    };
    // the game is created once per mount on purpose
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={box}
      className={className}
      style={{ width: "100%", height: "100%", touchAction: "none", ...style }}
    />
  );
}
