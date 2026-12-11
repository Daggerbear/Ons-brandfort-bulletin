// src/games/grid/sprites.js
// The v2 pixel art for the Grid. The PNG files sit directly in public/games/grid/.
// 1 sprite pixel = 2 game pixels. A missing file falls back to the shapes in art.js.

export const SPRITE_BASE = "/games/grid/";
export const SPR = 2; // game pixels per sprite pixel

// which sprite belongs to which building in GridScene
export const BUILDING_KEYS = {
  townhall: "g_town_hall",
  arcade: "g_glitch_cafe",
  house: "g_house",
  market: "g_market_stall",
  radio: "g_radio_tower",
};
export const TREE_KEYS = ["g_tree_round", "g_tree_willow", "g_tree_karee", "g_tree_acacia", "g_tree_pine"];
export const CROP_ROWS = ["tomato", "mielie", "pampoen", "neon"]; // row order in crops_4x4.png

// single images: key -> file
export const IMAGES = {
  g_town_hall: "town_hall.png",
  g_town_hall_light: "town_hall_light.png",
  g_glitch_cafe: "glitch_cafe.png",
  g_glitch_cafe_light: "glitch_cafe_light.png",
  g_house: "your_house.png",
  g_house_light: "your_house_light.png",
  g_market_stall: "market_stall.png",
  g_market_stall_light: "market_stall_light.png",
  g_radio_tower: "veldbrand_radio_tower.png",
  g_radio_tower_light: "veldbrand_radio_tower_light.png",
  g_power_grid: "power_grid.png",
  g_power_grid_light: "power_grid_light.png",
  g_water_tower: "water_tower.png",
  g_water_tower_light: "water_tower_light.png",
  g_windmill: "windmill.png",
  g_windmill_light: "windmill_light.png",
  g_radio_light: "veldbrand_beacon.png",
  g_lamp: "street_lamp.png",
  g_soil: "soil_plot_dry.png",
  g_soil_wet: "soil_plot_watered.png",
  g_terrain: "terrain_16x4.png",
  g_tree_round: "tree_round.png",
  g_tree_willow: "tree_willow.png",
  g_tree_karee: "tree_karee.png",
  g_tree_acacia: "tree_acacia.png",
  g_tree_pine: "tree_pine.png",
  g_bush_1: "bush_1.png",
  g_bush_2: "bush_2.png",
  g_bush_3: "bush_3.png",
  g_flower_patch_1: "flower_patch_1.png",
  g_flower_patch_2: "flower_patch_2.png",
  g_flower_patch_3: "flower_patch_3.png",
  g_grass_tuft_1: "grass_tuft_1.png",
  g_grass_tuft_2: "grass_tuft_2.png",
  g_rock_1: "rock_1.png",
  g_rock_2: "rock_2.png",
  g_bench_1: "bench_1.png",
  g_barrel: "barrel.png",
  g_crate: "crate.png",
};

// sprite sheets: key -> [file, frameWidth, frameHeight]
export const SHEETS = {
  g_player: ["player_5x3.png", 32, 48],
  g_lientjie: ["lientjie_8x1.png", 32, 48],
  g_crops: ["crops_4x4.png", 16, 20],
  g_sparkle: ["sparkle_4x1.png", 16, 16],
  g_dust: ["walking_dust_4x1.png", 16, 16],
};

export function loadSprites(scene) {
  Object.entries(IMAGES).forEach(([key, file]) => scene.load.image(key, SPRITE_BASE + file));
  Object.entries(SHEETS).forEach(([key, [file, w, h]]) => scene.load.spritesheet(key, SPRITE_BASE + file, { frameWidth: w, frameHeight: h }));
}

// pixel art must never be smoothed
export function crispAll(Phaser, scene) {
  const mode = (Phaser.Textures && Phaser.Textures.FilterMode && Phaser.Textures.FilterMode.NEAREST) ?? 1;
  [...Object.keys(IMAGES), ...Object.keys(SHEETS)].forEach((key) => {
    if (!scene.textures.exists(key)) return;
    try {
      scene.textures.get(key).setFilter(mode);
    } catch {}
  });
}

export const has = (scene, key) => scene.textures.exists(key);
