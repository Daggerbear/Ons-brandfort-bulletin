// src/games/core/Board.js
// A leaderboard overlay any game can open. load() must return a promise of [{ name, score }].
import { makeButton, FONT } from "./ui";

export function showLeaderboard(scene, o) {
  const { title, loadingText, emptyText, close, load, you = "", accent = 0x22d3ee, hex = "#22d3ee" } = o;
  const W = scene.scale.width;
  const H = scene.scale.height;
  const D = 130;
  let closed = false;
  const objs = [];

  objs.push(scene.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.85).setDepth(D).setInteractive());
  const panel = scene.add.graphics().setDepth(D + 1);
  panel.fillStyle(0x061a2c, 0.98);
  panel.fillRoundedRect(40, 160, 640, 900, 28);
  panel.lineStyle(3, accent, 0.8);
  panel.strokeRoundedRect(40, 160, 640, 900, 28);
  objs.push(panel);
  objs.push(scene.add.text(W / 2, 225, title, { fontFamily: FONT, fontSize: "44px", fontStyle: "bold", color: hex }).setOrigin(0.5).setDepth(D + 2));
  const status = scene.add.text(W / 2, 520, loadingText, { fontFamily: FONT, fontSize: "30px", color: "#94a3b8" }).setOrigin(0.5).setDepth(D + 2);
  objs.push(status);

  const shut = () => {
    closed = true;
    objs.forEach((x) => x.destroy && x.destroy());
  };
  objs.push(makeButton(scene, { x: 140, y: 940, w: 440, h: 90, label: close, size: 34, color: accent, depth: D + 3, onClick: shut }));

  Promise.resolve()
    .then(load)
    .then((rows) => {
      if (closed) return;
      status.setText(rows.length ? "" : emptyText);
      rows.slice(0, 10).forEach((r, i) => {
        const mine = you && r.name && r.name.trim().toLowerCase() === you.trim().toLowerCase();
        const col = mine ? hex : i < 3 ? "#fde047" : "#e0f2fe";
        const y = 300 + i * 62;
        objs.push(scene.add.text(80, y, `${i + 1}.`, { fontFamily: FONT, fontSize: "32px", fontStyle: "bold", color: col }).setDepth(D + 2));
        objs.push(scene.add.text(150, y, String(r.name).slice(0, 16), { fontFamily: FONT, fontSize: "32px", color: col }).setDepth(D + 2));
        objs.push(scene.add.text(640, y, String(r.score), { fontFamily: FONT, fontSize: "32px", fontStyle: "bold", color: col }).setOrigin(1, 0).setDepth(D + 2));
      });
    })
    .catch(() => {
      if (!closed) status.setText(emptyText);
    });

  return { close: shut };
}
