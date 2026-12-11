// src/games/grid/GridScene.js
// The town: a walkable top-down world with a farm, shops, a day and night cycle and fireflies.
import { WORLD_W, WORLD_H, SPOTS, COLLIDERS, TREES, LAMPS, PLOT_POS, SCENERY, cropOf, PLAYER_SPEED, PLAYER_R } from "./data";
import { hourOf, sunlight, plotInfo, fmtTime, nowOf } from "./engine";
import { STR } from "./strings";
import { drawTownHall, drawArcade, drawHouse, drawMarket, drawRadio, drawTree, drawLamp, drawPlot, drawPlayer, drawNpc, drawSite } from "./art";
import { loadSprites, crispAll, has, SPR, BUILDING_KEYS, TREE_KEYS, CROP_ROWS } from "./sprites";
import { FONT } from "../core/ui";
import { burst, floatText, haptic } from "../core/juice";

const BUILDINGS = [
  { id: "townhall", draw: drawTownHall, x: 800, y: 560, scale: 1.8, name: "townhall" },
  { id: "arcade", draw: drawArcade, x: 420, y: 780, scale: 1.7, name: "arcade" },
  { id: "house", draw: drawHouse, x: 380, y: 1190, scale: 1.6, name: "house" },
  { id: "market", draw: drawMarket, x: 1200, y: 1100, scale: 1.6, name: "market" },
  { id: "radio", draw: drawRadio, x: 1180, y: 790, scale: 1.7, name: "radio" },
];
// where the warm window lights are, for the night glow: [x, y, w, h]. Only used for buildings that still use the drawn shapes
// (a building with a custom sprite gets its own light mask instead)
const WINDOWS = {
  townhall: [[715, 520, 22, 18], [745, 520, 22, 18], [840, 520, 22, 18], [870, 520, 22, 18], [790, 535, 24, 34]],
  arcade: [[380, 750, 30, 20], [440, 750, 30, 20]],
  house: [[350, 1170, 22, 18], [405, 1170, 22, 18]],
};
// where the six plants of a farm plot stand, in sprite pixels from the middle of the plot
const PLANT_SPOTS = [[-14, 0], [0, 0], [14, 0], [-14, 19], [0, 19], [14, 19]];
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
      this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
      this.cameras.main.fadeIn(350, 0, 0, 0);

      this.drawGround();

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
      if (this.placeBuilding("g_windmill", 1220, 360, () => {})) this.solid.push([1170, 320, 100, 40]);
      [
        ["bush_1", 580, 560], ["bush_2", 1030, 560], ["bush_3", 250, 800], ["flower_patch_1", 640, 530], ["flower_patch_2", 965, 530],
        ["flower_patch_3", 250, 1200], ["grass_tuft_1", 560, 380], ["grass_tuft_2", 1080, 420], ["grass_tuft_1", 450, 1000],
        ["grass_tuft_2", 1100, 960], ["rock_1", 1350, 780], ["rock_2", 330, 450], ["bench_1", 640, 745], ["barrel", 1325, 1100], ["crate", 1075, 1100],
      ].forEach(([name, x, y]) => {
        if (has(this, `g_${name}`)) this.add.image(x, y, `g_${name}`).setOrigin(0.5, 1).setScale(SPR).setDepth(10 + y / 100);
      });

      // the farm
      this.add.text(820, 1170, "🌱", { fontSize: "26px" }).setOrigin(0.5).setDepth(3);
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

      this.input.on("pointerdown", (p, over) => {
        if (over && over.length) return;
        if (store.dialog) return;
        this.holding = true;
        this.goal = null;
        this.setTargetFrom(p);
      });
      this.input.on("pointerup", () => (this.holding = false));
    }

    // ---------- the ground ----------
    drawGround() {
      const tiled = this.drawTiles();
      const g = this.add.graphics().setDepth(0);
      if (!tiled) {
        g.fillStyle(0x0b1230, 1);
        g.fillRect(0, 0, WORLD_W, WORLD_H);
      }
      // plaza
      g.fillStyle(0x141b48, 1);
      g.fillCircle(800, 800, 250);
      g.lineStyle(4, 0xa855f7, 0.7);
      g.strokeCircle(800, 800, 250);
      g.lineStyle(2, 0x22d3ee, 0.6);
      g.strokeCircle(800, 800, 232);
      g.lineStyle(2, 0xf472b6, 0.5);
      g.strokeCircle(800, 800, 120);
      if (!tiled) {
        // roads
        const road = (x, y, w, h) => {
          g.fillStyle(0x161a3d, 1);
          g.fillRect(x, y, w, h);
          g.fillStyle(0x22d3ee, 0.5);
          if (w > h) {
            g.fillRect(x, y, w, 3);
            g.fillRect(x, y + h - 3, w, 3);
          } else {
            g.fillRect(x, y, 3, h);
            g.fillRect(x + w - 3, y, 3, h);
          }
        };
        road(770, 580, 60, 560);
        road(300, 770, 1000, 60);
        road(770, 1140, 60, 380);
        g.fillStyle(0xf472b6, 0.6);
        for (let y = 600; y < 1500; y += 46) if (y < 760 || y > 840) g.fillRect(797, y, 6, 24);
        for (let x = 320; x < 1280; x += 46) if (x < 760 || x > 840) g.fillRect(x, 797, 24, 6);
      }
      // the farm field and its fence
      g.fillStyle(0x23160f, 1);
      g.fillRoundedRect(620, 1160, 400, 290, 18);
      g.lineStyle(3, 0x8b5a2b, 1);
      g.strokeRoundedRect(620, 1160, 400, 290, 18);
      g.fillStyle(0x8b5a2b, 1);
      for (let x = 620; x <= 1020; x += 40) {
        g.fillRect(x - 3, 1154, 6, 14);
        g.fillRect(x - 3, 1444, 6, 14);
      }
      // the edge of the world glows
      g.lineStyle(4, 0xa855f7, 0.8);
      g.strokeRect(70, 70, WORLD_W - 140, WORLD_H - 140);
      g.lineStyle(2, 0x22d3ee, 0.6);
      g.strokeRect(78, 78, WORLD_W - 156, WORLD_H - 156);
    }

    // floor and roads painted once from the tile sheet (16 columns of 16x16 tiles)
    drawTiles() {
      if (!has(this, "g_terrain")) return false;
      if (this.textures.exists("g_ground")) this.textures.remove("g_ground");
      const tex = this.textures.createCanvas("g_ground", WORLD_W / SPR, WORLD_H / SPR);
      const ctx = tex.getContext();
      ctx.imageSmoothingEnabled = false;
      const src = this.textures.get("g_terrain").getSourceImage();
      const put = (n, x, y, size = 16) => ctx.drawImage(src, (n % 16) * 16, Math.floor(n / 16) * 16, 16, 16, x, y, size, size);
      for (let y = 0; y < 50; y++)
        for (let x = 0; x < 50; x++) {
          const r = (x * 73 + y * 151 + x * y * 7) % 29;
          put(r < 4 ? r : 0, x * 16, y * 16);
        }
      // roads use double-size tiles: 5 = across, 4 = down, 10 = crossing
      for (let x = 160; x <= 608; x += 32) if (x !== 384) put(5, x, 384, 32);
      for (let y = 288; y <= 736; y += 32) put(y === 384 ? 10 : 4, 384, y, 32);
      tex.refresh();
      tex.setFilter(1);
      this.add.image(0, 0, "g_ground").setOrigin(0, 0).setScale(SPR).setDepth(-1);
      return true;
    }

    // ---------- moving ----------
    setTargetFrom(p) {
      const cam = this.cameras.main;
      this.target = { x: Phaser.Math.Clamp(cam.scrollX + p.x / cam.zoom, 90, WORLD_W - 90), y: Phaser.Math.Clamp(cam.scrollY + p.y / cam.zoom, 90, WORLD_H - 90) };
    }

    goTo(spot) {
      if (store.dialog) return;
      this.goal = spot;
      this.target = { x: spot.x, y: spot.y };
      this.holding = false;
      sfx.pop(2);
    }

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

      if (this.holding && !open) {
        const p = this.input.activePointer;
        if (p.isDown) this.setTargetFrom(p);
      }
      if (open) {
        this.target = null;
        this.goal = null;
      }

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
      if (this.goal && Math.hypot(this.goal.x - s.x, this.goal.y - s.y) < 46) {
        const g = this.goal;
        this.goal = null;
        this.target = null;
        store.activate(g, now);
        haptic(8);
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
      this.marker.setVisible(!!this.target && !this.goal);
      if (this.target) this.marker.setPosition(this.target.x, this.target.y).setScale(1 + 0.15 * Math.sin(time / 150));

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
      store.near = near;

      // farm plots
      PLOT_POS.forEach(([px, py], i) => {
        const info = plotInfo(s, i, now);
        const sig = `${info.empty}|${info.stage}|${info.crop}`;
        if (sig !== this.plotSig[i]) {
          this.plotSig[i] = sig;
          if (this.cropsOn) {
            const row = CROP_ROWS.indexOf(info.crop);
            if (has(this, "g_soil_wet")) this.soils[i].setTexture(info.empty ? "g_soil" : "g_soil_wet");
            this.plants[i].forEach((p) => (info.empty || row < 0 ? p.setVisible(false) : p.setVisible(true).setFrame(row * 4 + info.stage)));
          } else {
            drawPlot(this.plotG[i], info.empty ? -1 : info.stage, info.empty ? 0 : cropOf(info.crop).color);
            this.plotG[i].setScale(1);
          }
        }
        this.plotT[i].setText(info.empty ? "" : info.ripe ? "" : fmtTime(info.left));
        this.sparkle[i].setVisible(!!info.ripe).setY(py - 34 + Math.sin(time / 260 + i) * 4);
      });

      // Lientjie waves until you have met her
      this.npcMark.setVisible(!s.met.lientjie);

      // day and night
      const sun = sunlight(hourOf(now));
      const dark = 1 - sun;
      this.dark.setAlpha(0.6 * dark);
      this.warm.setAlpha(0.2 * (1 - Math.abs(2 * sun - 1)) * (sun > 0 && sun < 1 ? 1 : 0));
      this.lamps.forEach((l, i) => {
        const flick = 0.9 + 0.1 * Math.sin(time / 400 + i);
        l.halo.setAlpha(dark * 0.2 * flick);
        l.core.setAlpha(dark * 0.9);
      });
      this.windows.forEach((w) => w.setAlpha(Math.min(1, 0.15 + dark)));
      this.lights.forEach((l) => l.setAlpha(dark * 0.95));
      this.flies.forEach((f, i) => {
        const x = f.x + Math.sin(time / 1300 + f.p) * 60 + Math.sin(time / 700 + i) * 20;
        const y = f.y + Math.cos(time / 1100 + f.p) * 50;
        f.o.setPosition(x, y).setAlpha(Math.max(0, (0.15 + dark) * (0.35 + 0.65 * Math.abs(Math.sin(time / 500 + f.p)))));
      });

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

