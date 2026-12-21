// src/games/grid/plots.js
// Redraws the farm plots, their timers and the ripe sparkle.
import { PLOT_POS, cropOf } from "./data";
import { plotInfo, fmtTime } from "./engine";
import { drawPlot } from "./art";
import { has, CROP_ROWS } from "./sprites";

export function updatePlots(scene, s, time, now) {
  // farm plots
  PLOT_POS.forEach(([px, py], i) => {
    const info = plotInfo(s, i, now);
    const sig = `${info.empty}|${info.stage}|${info.crop}`;
    if (sig !== scene.plotSig[i]) {
      scene.plotSig[i] = sig;
      if (scene.cropsOn) {
        const row = CROP_ROWS.indexOf(info.crop);
        if (has(scene, "g_soil_wet")) scene.soils[i].setTexture(info.empty ? "g_soil" : "g_soil_wet");
        scene.plants[i].forEach((p) => (info.empty || row < 0 ? p.setVisible(false) : p.setVisible(true).setFrame(row * 4 + info.stage)));
      } else {
        drawPlot(scene.plotG[i], info.empty ? -1 : info.stage, info.empty ? 0 : cropOf(info.crop).color);
        scene.plotG[i].setScale(1);
      }
    }
    scene.plotT[i].setText(info.empty ? "" : info.ripe ? "" : fmtTime(info.left));
    scene.sparkle[i].setVisible(!!info.ripe).setY(py - 34 + Math.sin(time / 260 + i) * 4);
  });
}
