// src/games/glitch-guard/title.js
// Glitch Guard's main menu, built from the shared TitleScene like the other games.
import { makeTitleScene } from "../core/TitleScene";
import { TILE, STAGES, TOWERS, CAMPAIGN } from "./data";
import { pathFor, posAt } from "./engine";
import { load, clearedCount } from "./save";
import { tr } from "./strings";
import { launch } from "./ui";
import { showLeave } from "./overlays";
import { buildMapArt, walkFrame, ENEMY_ART } from "./art";

// a neon map in the background with little glitches walking the path
function drawArtBackdrop(scene) {
  const oy = 330;
  buildMapArt(scene, 0, { oy, alpha: 0.55, depth: 0 });
  const P = pathFor(0);
  const kinds = ["crawler", "runner", "crawler", "swarm", "brute", "crawler"];
  kinds.forEach((type, i) => {
    const A = ENEMY_ART[type];
    const im = scene.add.image(P.pts[0].x, P.pts[0].y + oy, "c" + A.v + "D", 0).setOrigin(0.5, 0.62).setScale(A.scale).setDepth(1).setTint(A.tint);
    let px = P.pts[0].x, py = P.pts[0].y;
    const o = { t: 0 };
    scene.tweens.add({
      targets: o, t: 1, duration: 18000, repeat: -1, delay: i * 2800,
      onUpdate: () => {
        const p = posAt(P, o.t * P.total);
        walkFrame(im, type, p.x - px, p.y - py, scene.time.now / 1000, i);
        px = p.x;
        py = p.y;
        im.setPosition(p.x, p.y + oy);
        im.setDepth(1 + p.y / 2000);
      },
    });
  });
}

// the old vector backdrop, used if the art did not load
function drawBackdrop(scene) {
  const oy = 330;
  const g = scene.add.graphics().setDepth(0);
  g.lineStyle(1, 0x22d3ee, 0.06);
  for (let x = 0; x <= 720; x += 60) g.lineBetween(x, 0, x, 1280);
  for (let y = 0; y <= 1280; y += 60) g.lineBetween(0, y, 720, y);
  const P = pathFor(0);
  g.lineStyle(60, 0x0a2a44, 0.6);
  for (let i = 1; i < P.pts.length; i++) g.lineBetween(P.pts[i - 1].x, P.pts[i - 1].y + oy, P.pts[i].x, P.pts[i].y + oy);
  g.fillStyle(0x0a2a44, 0.6);
  for (const p of P.pts) g.fillCircle(p.x, p.y + oy, 30);
  g.lineStyle(4, 0x38bdf8, 0.3);
  for (let i = 1; i < P.pts.length; i++) g.lineBetween(P.pts[i - 1].x, P.pts[i - 1].y + oy, P.pts[i].x, P.pts[i].y + oy);
  const picks = [[2, 2, "pulse"], [5, 3, "frost"], [3, 5, "arc"], [6, 6, "mortar"], [4, 8, "sniper"]];
  for (const [c, r, type] of picks) {
    const x = c * TILE + TILE / 2, y = r * TILE + TILE / 2 + oy;
    const ring = scene.add.circle(x, y, 28, 0x061a2c, 0.9).setStrokeStyle(4, TOWERS[type].color, 0.8).setDepth(0);
    scene.add.circle(x, y, 10, TOWERS[type].color, 0.9).setDepth(0);
    scene.tweens.add({ targets: ring, scale: 1.12, duration: 1100 + c * 120, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }
  for (let i = 0; i < 6; i++) {
    const dot = scene.add.circle(P.pts[0].x, P.pts[0].y + oy, 13, i % 3 === 0 ? 0xfde047 : 0x4ade80, 0.9).setDepth(0);
    const o = { t: 0 };
    scene.tweens.add({
      targets: o, t: 1, duration: 16000, repeat: -1, delay: i * 2600,
      onUpdate: () => {
        const p = posAt(P, o.t * P.total);
        dot.setPosition(p.x, p.y + oy);
      },
    });
  }
}

// ctx: { lang, exit(), launch }
export function makeGuardTitle(Phaser, ctx) {
  const L = ctx.lang;
  const T = (k) => tr(L, k);
  let titleScene = null;
  return makeTitleScene(Phaser, {
    key: "title",
    soundKey: "ggSound",
    brand: "GLITCH CAFE",
    name: "GLITCH GUARD",
    nameSize: 74,
    tagline: T("tag"),
    accent: 0x22d3ee,
    accentHex: "#22d3ee",
    drawBackdrop: (scene) => {
      titleScene = scene; // the back arrow needs it to open the confirm box
      if (ctx.art && ctx.art.ok) drawArtBackdrop(scene);
      else drawBackdrop(scene);
    },
    buttons: [
      {
        label: () => (load().run ? T("cont") : T("play")),
        color: 0x4ade80,
        size: 46,
        onClick: (s) => {
          const sv = load();
          if (sv.run) launch(s, ctx, sv.run.si, true);
          else launch(s, ctx, CAMPAIGN[Math.min(clearedCount(sv), CAMPAIGN.length - 1)], false);
        },
      },
      { label: T("stages"), size: 36, onClick: (s) => s.go("map") },
      { label: T("workshop"), color: 0xfacc15, size: 36, onClick: (s) => s.go("workshop") },
      { label: T("howTo"), color: 0x94a3b8, size: 32, onClick: (s) => s.showHowTo() },
    ],
    lines: () => {
      const sv = load();
      const n = sv.stars.reduce((a, b) => a + b, 0);
      return ["◆ " + sv.cores + " " + T("cores") + "  ·  ★ " + n + "/" + STAGES.length * 3 + " " + T("total"), "Art: Kenney (CC0) · Craftpix citizens"];
    },
    howTo: { title: T("howToTitle"), steps: T("howToSteps"), close: T("close") },
    onBack: () => (titleScene ? showLeave(titleScene, L, ctx.exit) : ctx.exit()),
  });
}
