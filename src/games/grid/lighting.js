// src/games/grid/lighting.js
// Day and night: the sky tint, lamps, windows and fireflies.
import { hourOf, sunlight } from "./engine";

export function updateLight(scene, time, now) {
    // day and night
    const sun = sunlight(hourOf(now));
    const dark = 1 - sun;
    scene.dark.setAlpha((scene.area.zoom ? 0.25 : 0.6) * dark);
    scene.warm.setAlpha(0.2 * (1 - Math.abs(2 * sun - 1)) * (sun > 0 && sun < 1 ? 1 : 0));
    scene.lamps.forEach((l, i) => {
      const flick = 0.9 + 0.1 * Math.sin(time / 400 + i);
      l.halo.setAlpha(dark * 0.2 * flick);
      l.core.setAlpha(dark * 0.9);
    });
    scene.windows.forEach((w) => w.setAlpha(Math.min(1, 0.15 + dark)));
    scene.lights.forEach((l) => l.setAlpha(dark * 0.95));
    scene.flies.forEach((f, i) => {
      const x = f.x + Math.sin(time / 1300 + f.p) * 60 + Math.sin(time / 700 + i) * 20;
      const y = f.y + Math.cos(time / 1100 + f.p) * 50;
      f.o.setPosition(x, y).setAlpha(Math.max(0, (0.15 + dark) * (0.35 + 0.65 * Math.abs(Math.sin(time / 500 + f.p)))));
    });
}
