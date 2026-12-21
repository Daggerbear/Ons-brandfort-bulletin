// src/games/grid/layout.js
// Where the town buildings, their windows and the farm plants are drawn.
import { drawTownHall, drawArcade, drawHouse, drawMarket, drawRadio } from "./art";

export const BUILDINGS = [
  { id: "townhall", draw: drawTownHall, x: 800, y: 560, scale: 1.8, name: "townhall" },
  { id: "arcade", draw: drawArcade, x: 420, y: 780, scale: 1.7, name: "arcade" },
  { id: "house", draw: drawHouse, x: 380, y: 1190, scale: 1.6, name: "house" },
  { id: "market", draw: drawMarket, x: 1200, y: 1100, scale: 1.6, name: "market" },
  { id: "radio", draw: drawRadio, x: 1180, y: 790, scale: 1.7, name: "radio" },
];
// where the warm window lights are, for the night glow: [x, y, w, h]. Only used for buildings that still use the drawn shapes
// (a building with a custom sprite gets its own light mask instead)
export const WINDOWS = {
  townhall: [[715, 520, 22, 18], [745, 520, 22, 18], [840, 520, 22, 18], [870, 520, 22, 18], [790, 535, 24, 34]],
  arcade: [[380, 750, 30, 20], [440, 750, 30, 20]],
  house: [[350, 1170, 22, 18], [405, 1170, 22, 18]],
};
// where the six plants of a farm plot stand, in sprite pixels from the middle of the plot
export const PLANT_SPOTS = [[-14, 0], [0, 0], [14, 0], [-14, 19], [0, 19], [14, 19]];
