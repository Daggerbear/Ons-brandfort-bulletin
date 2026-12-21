// src/games/glitch-guard/BootScene.js
// Loads the pixel art once, then opens the title.
import { preloadArt, finishArt } from "./art";
import { FONT } from "./ui";

export function makeBoot(Phaser, ctx) {
  return class BootScene extends Phaser.Scene {
    constructor() {
      super("boot");
    }

    preload() {
      const t = this.add.text(360, 640, "0%", { fontFamily: FONT, fontSize: "40px", fontStyle: "bold", color: "#22d3ee" }).setOrigin(0.5);
      this.load.on("progress", (v) => t.setText(Math.round(v * 100) + "%"));
      preloadArt(this);
    }

    create() {
      finishArt(this, ctx);
      this.scene.start("title");
    }
  };
}
