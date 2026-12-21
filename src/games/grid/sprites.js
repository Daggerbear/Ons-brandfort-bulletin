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
  bi_bench: "bi_bench.png",
  bi_cottage: "bi_cottage.png",
  bi_crate: "bi_crate.png",
  bi_fence: "bi_fence.png",
  bi_flowers: "bi_flowers.png",
  bi_fountain: "bi_fountain.png",
  bi_hedge: "bi_hedge.png",
  bi_lantern: "bi_lantern.png",
  bi_path: "bi_path.png",
  bi_pond: "bi_pond.png",
  bi_sapling: "bi_sapling.png",
  bi_scarecrow: "bi_scarecrow.png",
  bi_shed: "bi_shed.png",
  bi_statue: "bi_statue.png",
  bi_well: "bi_well.png",
  g_shop_stall: "shop_stall.png",
  bi_r_bigpumpkin: "bi_r_bigpumpkin.png",
  bi_r_bluecrystal: "bi_r_bluecrystal.png",
  bi_r_cider: "bi_r_cider.png",
  bi_r_core: "bi_r_core.png",
  bi_r_forge: "bi_r_forge.png",
  bi_r_founder: "bi_r_founder.png",
  bi_r_gearman: "bi_r_gearman.png",
  bi_r_geode: "bi_r_geode.png",
  bi_r_goldman: "bi_r_goldman.png",
  bi_r_harvestman: "bi_r_harvestman.png",
  bi_r_heartstone: "bi_r_heartstone.png",
  bi_r_icecart: "bi_r_icecart.png",
  bi_r_icecrystal: "bi_r_icecrystal.png",
  bi_r_mushroom: "bi_r_mushroom.png",
  bi_r_neonsign: "bi_r_neonsign.png",
  bi_r_oreheap: "bi_r_oreheap.png",
  bi_r_oven: "bi_r_oven.png",
  bi_r_owl: "bi_r_owl.png",
  bi_r_palace: "bi_r_palace.png",
  bi_r_robot: "bi_r_robot.png",
  bi_r_rockman: "bi_r_rockman.png",
  bi_r_scale: "bi_r_scale.png",
  bi_r_scanner: "bi_r_scanner.png",
  bi_r_snowman: "bi_r_snowman.png",
  bi_r_stall: "bi_r_stall.png",
  bi_r_tea: "bi_r_tea.png",
  bi_r_toolsign: "bi_r_toolsign.png",
  bi_shelf: "bi_shelf.png",
  bi_sofa: "bi_sofa.png",
  bi_fire: "bi_fire.png",
  bi_art: "bi_art.png",
  g_mine_bug_hit: "mine_bug_hit.png",
  g_ore_stone: "ore_stone.png",
  g_ore_copper: "ore_copper.png",
  g_ore_crystal: "ore_crystal.png",
  g_ladder: "ladder.png",
  // Kenney art for the rooms, the greenhouse, the yard and the people (CC0)
  g_room_cafe: "room_cafe.png",
  g_room_hall: "room_hall.png",
  g_room_green: "room_green.png",
  g_room_cave: "room_cave.png",
  g_greenhouse: "greenhouse.png",
  g_mine_door: "mine_entrance.png",
  g_notice: "notice_board.png",
  g_field_dry: "field_dry.png",
  g_field_wet: "field_wet.png",
  folk_piet: "folk_piet.png",
  folk_sarie: "folk_sarie.png",
  folk_thandi: "folk_thandi.png",
  clear_weed: "clear_weed.png",
  clear_rock: "clear_rock.png",
  clear_stump: "clear_stump.png",
  clear_tree: "clear_tree.png",
  // your house and yard
  h_farmhouse: "home/farmhouse.png",
  h_bed: "home/wooden_bed.png",
  h_chest: "home/chest_closed.png",
  h_table: "home/wooden_table.png",
  h_chair: "home/wooden_chair.png",
  h_stove: "home/kitchen_stove.png",
  h_bench: "home/crafting_workbench.png",
  h_rug: "home/woven_rug.png",
  h_plant: "home/potted_plant.png",
  h_window: "home/night_window.png",
  h_fence: "home/farm_fence.png",
  h_floor: "home/wooden_floor_tile.png",
  h_wall: "home/interior_wall_tile.png",
};

// sprite sheets: key -> [file, frameWidth, frameHeight]
export const SHEETS = {
  g_player: ["player_5x3.png", 16, 24],
  g_lientjie: ["lientjie_8x1.png", 16, 24],
  g_crops: ["crops_4x4.png", 16, 20],
  g_sparkle: ["fx_sparkle_4x1.png", 16, 16],
  g_dust: ["fx_dust_4x1.png", 16, 16],
  g_field_crops: ["field_crops.png", 32, 48],
  g_mine_bug: ["mine_bug_4x1.png", 16, 16],
  g_blades: ["windmill_blades_4x1.png", 64, 96],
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
