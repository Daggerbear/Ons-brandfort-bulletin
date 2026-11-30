// src/games/core/TitleScene.js
// The main menu every game opens with: logo, animated backdrop, big buttons, stats line.
// Each game only supplies its own backdrop art, buttons and text through cfg.
import { makeButton, addSoundToggle, goTo, FONT } from "./ui";
import { makeSfx, readSoundPref } from "./sfx";

// cfg: { key, soundKey, brand, name, nameSize, tagline, accent, accentHex, drawBackdrop(scene),
//        buttons: [{ label | () => label, color, size, h, onClick(scene) }],
//        lines: () => [text], howTo: { title, steps, close }, onBack() }
export function makeTitleScene(Phaser, cfg) {
  const key = cfg.key || "title";
  const accent = cfg.accent ?? 0x22d3ee;
  const hex = cfg.accentHex || "#22d3ee";
  const txt = (size, color = "#ffffff", bold = false) => ({
    fontFamily: FONT,
    fontSize: `${size}px`,
    color,
    fontStyle: bold ? "bold" : "normal",
  });

  class TitleScene extends Phaser.Scene {
    constructor() {
      super(key);
    }

    create() {
      this.W = this.scale.width;
      this.H = this.scale.height;
      this.cameras.main.fadeIn(350, 0, 0, 0);
      this.sfx = makeSfx(readSoundPref(cfg.soundKey));
      this.items = [];
      this.lineTexts = [];
      this.overlay = [];
      if (cfg.drawBackdrop) cfg.drawBackdrop(this);
      this.buildTop();
      this.buildLogo();
      this.buildButtons();
      this.updateLines();
      this.game.events.emit("scene-change", key);
    }

    go(sceneKey) {
      goTo(this, sceneKey);
    }

    buildTop() {
      makeButton(this, { x: 24, y: 24, w: 96, h: 80, label: "←", size: 40, color: 0x94a3b8, onClick: () => cfg.onBack && cfg.onBack() });
      addSoundToggle(this, this.sfx, cfg.soundKey, 664, 62);
    }

    buildLogo() {
      const { W } = this;
      this.add
        .text(W / 2, 215, (cfg.brand || "").split("").join(" "), txt(24, hex, true))
        .setOrigin(0.5)
        .setDepth(6)
        .setAlpha(0.9);
      const size = cfg.nameSize || 92;
      const glow = this.add.text(W / 2, 330, cfg.name, txt(size, hex, true)).setOrigin(0.5).setDepth(5).setAlpha(0);
      const title = this.add
        .text(W / 2, 330, cfg.name, { ...txt(size, "#ffffff", true), stroke: hex, strokeThickness: 8 })
        .setOrigin(0.5)
        .setDepth(6)
        .setAlpha(0);
      this.tweens.add({ targets: title, y: { from: 250, to: 330 }, alpha: 1, duration: 650, ease: "Back.easeOut" });
      this.tweens.add({ targets: glow, y: { from: 250, to: 330 }, alpha: 0.35, duration: 650, ease: "Back.easeOut" });
      this.tweens.add({ targets: glow, scale: 1.1, duration: 1400, yoyo: true, repeat: -1, ease: "Sine.easeInOut", delay: 700 });
      this.add
        .text(W / 2, 414, cfg.tagline || "", txt(28, "#a5f3fc"))
        .setOrigin(0.5)
        .setDepth(6);
    }

    buildButtons() {
      let y = cfg.buttonsY || 490;
      cfg.buttons.forEach((b) => {
        const h = b.h || 112;
        const btn = makeButton(this, {
          x: 100, y, w: 520, h,
          label: typeof b.label === "function" ? b.label() : b.label,
          size: b.size || 40,
          color: b.color ?? accent,
          onClick: () => {
            this.sfx.tap();
            b.onClick(this);
          },
        });
        this.items.push({ btn, b });
        y += h + 22;
      });
      this.linesY = y + 12;
    }

    relabel() {
      this.items.forEach(({ btn, b }) => {
        if (typeof b.label === "function") btn.setLabel(b.label());
      });
      this.updateLines();
    }

    updateLines() {
      this.lineTexts.forEach((t) => t.destroy());
      this.lineTexts = (cfg.lines ? cfg.lines() : []).map((line, i) =>
        this.add
          .text(this.W / 2, this.linesY + i * 36, line, txt(24, "#94a3b8"))
          .setOrigin(0.5)
          .setDepth(6)
      );
    }

    showHowTo() {
      const h = cfg.howTo;
      if (!h || this.overlay.length) return;
      const D = 100;
      const dim = this.add.rectangle(this.W / 2, this.H / 2, this.W, this.H, 0x000000, 0.8).setDepth(D).setInteractive();
      const panel = this.add.graphics().setDepth(D + 1);
      panel.fillStyle(0x061a2c, 0.98);
      panel.fillRoundedRect(50, 220, 620, 760, 28);
      panel.lineStyle(3, accent, 0.8);
      panel.strokeRoundedRect(50, 220, 620, 760, 28);
      const title = this.add.text(this.W / 2, 290, h.title, txt(44, hex, true)).setOrigin(0.5).setDepth(D + 2);
      const body = this.add
        .text(90, 350, h.steps.join("\n\n"), { ...txt(30, "#e0f2fe"), wordWrap: { width: 540 }, lineSpacing: 6 })
        .setDepth(D + 2);
      const close = makeButton(this, {
        x: 140, y: 860, w: 440, h: 90, label: h.close, size: 34, color: accent, depth: D + 3,
        onClick: () => {
          this.overlay.forEach((o) => o.destroy());
          this.overlay = [];
        },
      });
      this.overlay = [dim, panel, title, body, close];
    }
  }

  return TitleScene;
}
