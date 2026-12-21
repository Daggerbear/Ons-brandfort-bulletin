// src/games/grid/GridScene.js
// The town: a walkable top-down world with a farm, shops, a day and night cycle and fireflies.
import { WORLD_W, WORLD_H, SPOTS, COLLIDERS, TREES, LAMPS, PLOT_POS, areaOf, SCENERY, cropOf, PLAYER_SPEED, PLAYER_R } from "./data";
import { plotInfo, fmtTime, nowOf } from "./engine";
import { STR } from "./strings";
import { drawTree, drawLamp, drawPlot, drawPlayer, drawNpc, drawSite } from "./art";
import { loadSprites, crispAll, has, SPR, BUILDING_KEYS, TREE_KEYS, CROP_ROWS } from "./sprites";
import { BUILDINGS, WINDOWS, PLANT_SPOTS } from "./layout";
import { updateLight } from "./lighting";
import { updatePlots } from "./plots";
import { addClearing, updateClearing } from "./clearing";
import { addTownfolk, updateTownfolk } from "./townfolk";
import { drawInteriors } from "./interiors";
import { addShop, updateShop } from "./shop";
import { addBuild, updateBuild } from "./build";
import { drawGround } from "./ground";
import { drawHomestead } from "./homestead";
import { FONT } from "../core/ui";
import { burst, floatText, haptic } from "../core/juice";

const R = PLAYER_R;

// opts: { store, sfx, lang }
export function makeGridScene(Phaser, opts) {
  const { store, sfx } = opts;
  const L = opts.lang === "af" ? "af" : "en";
  const T = STR[L];
  const font = (size, color = "#ffffff") => ({ fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: "bold" });

  class GridScene extends Phaser.Scene {
    constructor() {
      super("grid");
    }

    preload() {
      loadSprites(this);
    }

    // small animations for the sprites that have more than one frame
    makeAnims() {
      const mk = (key, tex, end, rate, repeat) => {
        if (this.anims.exists(key) || !has(this, tex)) return;
        this.anims.create({ key, frames: this.anims.generateFrameNumbers(tex, { start: 0, end }), frameRate: rate, repeat });
      };
      mk("g_lientjie_anim", "g_lientjie", 7, 6, -1);
      mk("g_sparkle_anim", "g_sparkle", 3, 6, -1);
      mk("g_blades_anim", "g_blades", 3, 6, -1);
      mk("g_dust_anim", "g_dust", 3, 10, 0);
    }

    // puts a custom sprite (and its night light) in the world, or runs the old drawing when there is no sprite
    placeBuilding(key, x, y, fallback) {
      if (!has(this, key)) {
        fallback();
        return false;
      }
      this.add.image(x, y, key).setOrigin(0.5, 1).setScale(SPR).setDepth(10 + y / 100);
      if (has(this, `${key}_light`)) {
        this.lights.push(this.add.image(x, y, `${key}_light`).setOrigin(0.5, 1).setScale(SPR).setDepth(92).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0));
      }
      return true;
    }

    create() {
      const s = store.s;
      crispAll(Phaser, this);
      this.makeAnims();
      this.lights = [];
      this.cameras.main.roundPixels = true;
      this.target = null;
      this.goal = null;
      this.holding = false;
      this.stepT = 0;
      this.frame = 0;
      this.plotSig = PLOT_POS.map(() => "");
      this.area = areaOf(s.x);
      this.cameras.main.setBounds(...this.area.cam).setZoom(this.area.zoom || 1);
      this.cameras.main.fadeIn(350, 0, 0, 0);
      drawGround(this);
      // trees, lamps and glows
      this.trees = TREES.map(([x, y], i) => {
        const key = TREE_KEYS[i % TREE_KEYS.length];
        if (has(this, key)) this.add.image(x, y, key).setOrigin(0.5, 1).setScale(SPR).setDepth(10 + y / 100);
        else {
          const g = this.add.graphics({ x, y }).setDepth(10 + y / 100);
          drawTree(g, i);
          g.setScale(1.5);
        }
        return { x, y };
      });
      this.lamps = LAMPS.map(([x, y]) => {
        if (has(this, "g_lamp")) this.add.image(x, y, "g_lamp").setOrigin(0.5, 1).setScale(SPR).setDepth(10 + y / 100);
        else {
          const g = this.add.graphics({ x, y }).setDepth(10 + y / 100);
          drawLamp(g);
          g.setScale(1.5);
        }
        const halo = this.add.circle(x, y - 24, 100, 0xfde68a, 0).setDepth(70);
        const core = this.add.circle(x, y - 24, 12, 0xfffbe0, 0).setDepth(71);
        return { halo, core };
      });
      // buildings with name plates
      BUILDINGS.forEach((b) => {
        this.placeBuilding(BUILDING_KEYS[b.id], b.x, b.y, () => {
          const g = this.add.graphics({ x: b.x, y: b.y }).setDepth(10 + b.y / 100);
          b.draw(g);
          g.setScale(b.scale);
        });
        this.add
          .text(b.x, b.y + 12, T.names[b.name], { ...font(17), backgroundColor: "#000000aa", padding: { x: 6, y: 2 } })
          .setOrigin(0.5, 0)
          .setDepth(40);
      });
      this.windows = BUILDINGS.filter((b) => !has(this, BUILDING_KEYS[b.id])).flatMap((b) =>
        (WINDOWS[b.id] || []).map(([x, y, w, h]) => this.add.rectangle(x, y, w, h, 0xfde68a, 0).setDepth(12 + y / 100))
      );
      // the blinking light on top of the radio tower: its sprite sits at x=7, y=0 of the tower image
      if (has(this, "g_radio_tower") && has(this, "g_radio_light")) {
        this.radioLight = this.add.image(1180 - 3 * SPR, 790 - 141 * SPR, "g_radio_light").setOrigin(0, 0).setScale(SPR).setDepth(50);
      } else {
        this.radioLight = this.add.circle(1180, 722, 7, 0xef4444, 1).setDepth(50);
      }
      this.tweens.add({ targets: this.radioLight, alpha: 0.1, duration: 700, yoyo: true, repeat: -1 });
      // two finished buildings at the top of town
      SCENERY.forEach((sc) => {
        this.placeBuilding(sc.type === "power" ? "g_power_grid" : "g_water_tower", sc.x, sc.y, () => {
          const g = this.add.graphics({ x: sc.x, y: sc.y }).setDepth(10 + sc.y / 100);
          drawSite(g, sc.type, "done", 1);
        });
        this.add.text(sc.x, sc.y + 8, T.names[sc.type], { ...font(15), backgroundColor: "#000000b3", padding: { x: 5, y: 2 } }).setOrigin(0.5, 0).setDepth(40);
      });
      // windmill and small props
      this.solid = [];
      if (this.placeBuilding("g_windmill", 1220, 360, () => {})) {
        this.solid.push([1170, 320, 100, 40]);
        if (has(this, "g_blades")) this.add.sprite(1220, 360, "g_blades", 0).setOrigin(0.5, 1).setScale(SPR).setDepth(10 + 3.62).play("g_blades_anim");
      }
      [
        ["bush_1", 580, 560], ["bush_2", 1030, 560], ["bush_3", 250, 800], ["flower_patch_1", 640, 530], ["flower_patch_2", 965, 530],
        ["flower_patch_3", 250, 1200], ["grass_tuft_1", 560, 380], ["grass_tuft_2", 1080, 420], ["grass_tuft_1", 450, 1000],
        ["grass_tuft_2", 1100, 960], ["rock_1", 1350, 780], ["rock_2", 330, 450], ["bench_1", 560, 910], ["barrel", 1325, 1100], ["crate", 1075, 1100],
      ].forEach(([name, x, y]) => {
        if (has(this, `g_${name}`)) this.add.image(x, y, `g_${name}`).setOrigin(0.5, 1).setScale(SPR).setDepth(10 + y / 100);
      });

      // your yard and house
      drawHomestead(this);

      addClearing(this, store);

      drawInteriors(this);
      addBuild(this);
      addShop(this);
      addTownfolk(this, store);

      // the farm
      this.plotG = PLOT_POS.map(([x, y]) => {
        const g = this.add.graphics({ x, y }).setDepth(2);
        g.setScale(1);
        return g;
      });
      // custom soil and crops (four plants per plot) when the sprites are there
      this.cropsOn = has(this, "g_soil") && has(this, "g_crops");
      if (this.cropsOn) {
        PLOT_POS.forEach(([x, y]) => this.add.image(x, y, "g_soil").setScale(SPR).setDepth(2));
        this.soils = this.children.list.filter((o) => o.texture && o.texture.key === "g_soil");
        this.plants = PLOT_POS.map(([x, y]) =>
          PLANT_SPOTS.map(([px, py]) =>
            this.add.image(x + px * SPR, y + py * SPR, "g_crops", 0).setOrigin(0.5, 1).setScale(SPR).setDepth(10 + (y + py * SPR) / 100).setVisible(false)
          )
        );
      }
      this.plotT = PLOT_POS.map(([x, y]) => this.add.text(x, y + 56, "", { ...font(16, "#fde68a"), backgroundColor: "#000000aa", padding: { x: 5, y: 1 } }).setOrigin(0.5).setDepth(4));
      this.sparkle = PLOT_POS.map(([x, y]) => {
        if (has(this, "g_sparkle")) {
          const sp = this.add.sprite(x, y - 30, "g_sparkle", 0).setScale(SPR).setDepth(60).setVisible(false);
          sp.play("g_sparkle_anim");
          return sp;
        }
        return this.add.text(x, y - 30, "✨", { fontSize: "26px" }).setOrigin(0.5).setDepth(60).setVisible(false);
      });

      // Lientjie
      if (has(this, "g_lientjie")) {
        this.npc = this.add.sprite(900, 640, "g_lientjie", 0).setOrigin(0.5, 1).setScale(SPR).setDepth(10 + 6.4);
        this.npc.play("g_lientjie_anim");
      } else {
        this.npc = this.add.graphics({ x: 900, y: 640 }).setDepth(10 + 6.4);
        drawNpc(this.npc);
        this.npc.setScale(1.5);
      }
      this.npcMark = this.add.text(900, 525, "❗", { fontSize: "30px" }).setOrigin(0.5).setDepth(60);
      this.tweens.add({ targets: this.npcMark, y: 513, duration: 500, yoyo: true, repeat: -1 });
      this.add.text(900, 650, T.names.lientjie, { ...font(15), backgroundColor: "#6d28d9cc", padding: { x: 5, y: 1 } }).setOrigin(0.5, 0).setDepth(40);

      // you
      this.shadow = this.add.ellipse(s.x, s.y + 2, 34, 12, 0x000000, 0.35).setDepth(9);
      this.spritePlayer = has(this, "g_player");
      this.facing = "down";
      this.walkT = 0;
      this.dustT = 0;
      if (this.spritePlayer) {
        this.me = this.add.sprite(s.x, s.y, "g_player", 0).setOrigin(0.5, 1).setScale(SPR).setDepth(10 + s.y / 100);
      } else {
        this.me = this.add.graphics({ x: s.x, y: s.y }).setDepth(10 + s.y / 100);
        drawPlayer(this.me, 0);
        this.me.setScale(1.5);
      }
      this.cameras.main.startFollow(this.me, true, 0.12, 0.12);
      this.cameras.main.scrollX = s.x - 360;
      this.cameras.main.scrollY = s.y - 640;

      // fireflies
      this.flies = Array.from({ length: 18 }, (_, i) => ({
        o: this.add.circle(0, 0, 3, 0xbef264, 0).setDepth(75),
        x: 150 + ((i * 197) % 1300),
        y: 150 + ((i * 331) % 1300),
        p: i * 1.7,
      }));

      // walk marker
      this.marker = this.add.circle(0, 0, 16, 0x22d3ee, 0).setStrokeStyle(3, 0x22d3ee, 0.9).setDepth(8).setVisible(false);

      // night overlays follow the screen
      this.warm = this.add.rectangle(360, 640, 720, 1280, 0xff7a30, 0).setScrollFactor(0).setDepth(90);
      this.dark = this.add.rectangle(360, 640, 720, 1280, 0x0b0a2e, 0).setScrollFactor(0).setDepth(91);

      // things you can tap
      SPOTS.forEach((sp) => {
        const z = this.add.zone(sp.cx, sp.cy, sp.w, sp.h).setInteractive({ useHandCursor: true }).setDepth(45);
        z.on("pointerdown", () => this.goTo(sp));
      });


    }

    // ---------- moving ----------
    // tapping no longer moves you: the joystick does, and the action button does the rest
    goTo() {}

    blocked(x, y) {
      for (const c of [...COLLIDERS, ...this.solid]) {
        if (x + R > c[0] && x - R < c[0] + c[2] && y + R * 0.5 > c[1] && y - R * 0.5 < c[1] + c[3]) return true;
      }
      for (const t of this.trees) if (Math.abs(x - t.x) < R + 12 && Math.abs(y - t.y) < R * 0.5 + 10) return true;
      return false;
    }

    // ---------- every frame ----------
    update(time, delta) {
      const s = store.s;
      const dt = Math.min(delta, 50) / 1000;
      const now = nowOf(s);
      const open = !!store.dialog;

      if (store.teleported) {
        this.target = null;
        this.holding = false;
        store.teleported = false;
      }
      // you went through a door: move the camera to the new place
      const area = areaOf(s.x);
      if (area !== this.area) {
        this.area = area;
        this.target = null;
        this.holding = false;
        const cam = this.cameras.main;
        cam.setBounds(...area.cam).setZoom(area.zoom || 1);
        cam.centerOn(s.x, s.y);
        cam.fadeIn(300, 0, 0, 0);
      }

      const stick = store.stick;
      this.target = !open && stick && Math.hypot(stick.x, stick.y) > 0.2 ? { x: s.x + stick.x * 60, y: s.y + stick.y * 60 } : null;

      // walk toward the target, sliding along walls
      let moving = false;
      if (this.target) {
        const dx = this.target.x - s.x;
        const dy = this.target.y - s.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 6) this.target = null;
        else {
          const step = Math.min(dist, PLAYER_SPEED * dt);
          const nx = s.x + (dx / dist) * step;
          const ny = s.y + (dy / dist) * step;
          const before = s.x + s.y;
          if (!this.blocked(nx, s.y)) s.x = nx;
          if (!this.blocked(s.x, ny)) s.y = ny;
          if (Math.abs(s.x + s.y - before) < 0.05) this.target = null; // stuck on a wall
          else moving = true;
          if (this.spritePlayer) this.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down";
          else if (dx !== 0 && Math.abs(dx) > 4) this.me.scaleX = (dx < 0 ? -1 : 1) * Math.abs(this.me.scaleX);
        }
      }
      // animate you
      if (this.spritePlayer) {
        // sheet rows: down, up, left (right is left flipped). columns: idle, walk 1 to 4
        const row = { down: 0, up: 1, left: 2, right: 2 }[this.facing];
        let col = 0;
        if (moving) {
          this.walkT += dt;
          col = 1 + (Math.floor(this.walkT / 0.11) % 4);
        } else this.walkT = 0;
        this.me.setFrame(row * 5 + col);
        this.me.setFlipX(this.facing === "right");
        // little dust puffs behind your feet
        if (moving && has(this, "g_dust")) {
          this.dustT += dt;
          if (this.dustT > 0.22) {
            this.dustT = 0;
            const puff = this.add.sprite(s.x, s.y - 2, "g_dust", 0).setOrigin(0.5, 1).setScale(SPR).setDepth(9).setAlpha(0.85);
            puff.play("g_dust_anim");
            puff.once("animationcomplete", () => puff.destroy());
          }
        }
      } else {
        this.stepT += dt;
        if (moving && this.stepT > 0.16) {
          this.stepT = 0;
          this.frame = 1 - this.frame;
          drawPlayer(this.me, this.frame);
        } else if (!moving && this.frame) {
          this.frame = 0;
          drawPlayer(this.me, 0);
        }
      }
      this.me.setPosition(s.x, s.y + (moving ? Math.sin(time / 70) * 1.6 : 0));
      this.me.setDepth(10 + s.y / 100);
      this.shadow.setPosition(s.x, s.y + 3);
      this.marker.setVisible(false);

      // what are you standing next to?
      let near = null;
      let best = 96;
      SPOTS.forEach((sp) => {
        const d = Math.hypot(sp.x - s.x, sp.y - s.y);
        if (d < best) {
          best = d;
          near = sp;
        }
      });
      this.objects.forEach(({ spot }) => {
        const d = Math.hypot(spot.cx - s.x, spot.cy - s.y);
        if (d < Math.min(best, 75)) [best, near] = [d, spot];
      });
      this.folk.forEach(({ spot }) => {
        const d = Math.hypot(spot.x - s.x, spot.y - s.y);
        if (d < Math.min(best, 75)) [best, near] = [d, spot];
      });
      this.mineSpots?.forEach((spot) => {
        const d = Math.hypot(spot.cx - s.x, spot.cy - s.y);
        if (d < Math.min(best, 80)) [best, near] = [d, spot];
      });
      store.near = near;

      updatePlots(this, s, time, now);
      updateClearing(this, store);
      updateShop(this, store);
      updateBuild(this, store, time);
      updateTownfolk(this, store, time);

      // Lientjie waves until you have met her
      this.npcMark.setVisible(!s.met.lientjie);

      updateLight(this, time, now);

      // pops and sounds that came from the rules
      store.flash.splice(0).forEach((f) => {
        floatText(this, f.x, f.y, f.text, f.color, 34);
        burst(this, f.x, f.y + 20, 0x4ade80, 8);
      });
      store.sfx.splice(0).forEach((name) => sfx[name] && sfx[name](4));
    }
  }

  return GridScene;
}

