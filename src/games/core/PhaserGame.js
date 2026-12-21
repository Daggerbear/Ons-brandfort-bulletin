// src/games/core/PhaserGame.js
"use client";
import { useEffect, useRef } from "react";
import { preloadUi, finishUi } from "./uiSkin";

// Mounts one Phaser game inside a div. Every game in Glitch Cafe will use this.
//
// scenes: a function that receives Phaser and returns a Scene class (or an array of them).
//         It is called in the browser only, after Phaser has loaded, so nothing breaks on the server.
// width/height: the game's own coordinate space. 720 x 1280 is portrait phone size and looks
//               sharp on high-resolution screens. The canvas scales to fit the screen.
// Loads the shared pixel-art UI skin first, then starts the game's own first scene.
// If anything about that fails the game still starts, just with the old look.
function withUiBoot(Phaser, list) {
  try {
    const f = list[0];
    const key = typeof f === "function" ? new f().sys.settings.key : f.key || (f.sys && f.sys.settings.key);
    if (!key) return list;
    class UiBoot extends Phaser.Scene {
      constructor() {
        super("__uiboot");
      }
      preload() {
        preloadUi(this);
      }
      create() {
        finishUi(this);
        this.scene.start(key);
      }
    }
    return [UiBoot, ...list];
  } catch {
    return list;
  }
}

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
        scene: withUiBoot(Phaser, [].concat(scenes(Phaser))),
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
