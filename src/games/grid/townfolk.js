// src/games/grid/townfolk.js
// The people of the Grid: where they stand, what they ask for and their story.
import { hourOf, nowOf } from "./engine";

export const DAY_MS = 86400000; // one delivery per person per real day
export const today = (s) => Math.floor(nowOf(s) / DAY_MS);
export const ICONS = { wood: "🪵", stone: "🪨", fibre: "🌿" };

export const FOLK = [
  { id: "piet", name: "Oom Piet", color: 0xf97316, day: [820, 1180], night: [700, 900], want: [["wood", 6], ["stone", 4], ["wood", 12]],
    story: {
      en: ["Evening. I fix things. Bring me what I ask and we'll get along.", "Good wood. You know, my drill keeps hitting something hollow out past your farm.", "I heard it again. A hum, deep down, like a machine that never switched off.", "There's an old shaft under there. Give me time and I'll help you open it."],
      af: ["Naand. Ek maak goed reg. Bring wat ek vra, dan kom ons oor die weg.", "Goeie hout. Weet jy, my boor tref iets hols daar anderkant jou plaas.", "Ek het dit weer gehoor. 'n Gegons diep onder, soos 'n masjien wat nooit afgeskakel is nie.", "Daar's 'n ou skag daaronder. Gee my kans, dan help ek jou dit oopmaak."],
    } },
  { id: "sarie", name: "Tannie Sarie", color: 0xec4899, day: [620, 720], night: [520, 1010], want: [["fibre", 8], ["wood", 5], ["fibre", 15]],
    story: {
      en: ["Hello, my child! You look thin. Help me out and I'll look after you.", "Bless you. This town used to smell of bread every morning.", "My late husband went digging near your farm. He came back talking about blue light.", "I kept his map. I think you're the one who should have it."],
      af: ["Hallo, my kind! Jy lyk maer. Help my, dan kyk ek na jou.", "Dankie tog. Hierdie dorp het elke oggend na brood geruik.", "My oorlede man het naby jou plaas gaan grawe. Hy het teruggekom en van blou lig gepraat.", "Ek het sy kaart gehou. Ek dink jy is die een wat dit moet hê."],
    } },
  { id: "thandi", name: "Thandi", color: 0x22d3ee, day: [1180, 950], night: [6390, 520], want: [["stone", 6], ["fibre", 10], ["stone", 14]],
    story: {
      en: ["Hey! I'm building a signal scanner. I need parts, sort of. Rocks count.", "Nice. The scanner's picking up a repeating pattern from underground.", "It isn't noise. Something down there is counting.", "Scanner's done. When that shaft opens, I'm coming with you."],
      af: ["Haai! Ek bou 'n seinskandeerder. Ek soek onderdele, soort van. Klippe tel.", "Lekker. Die skandeerder tel 'n herhalende patroon onder die grond op.", "Dis nie geraas nie. Iets daar onder is besig om te tel.", "Die skandeerder is klaar. Wanneer daardie skag oopgaan, kom ek saam."],
    } },
];

const spotAt = (f, s) => {
  const h = hourOf(nowOf(s));
  const [x, y] = h >= 6 && h < 18 ? f.day : f.night;
  return { x, y };
};

export function addTownfolk(scene, store) {
  scene.folk = FOLK.map((f) => {
    const key = `folk_${f.id}`;
    if (!scene.textures.exists(key)) {
      const g = scene.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0x1e1b4b, 1).fillRect(14, 62, 8, 20).fillRect(30, 62, 8, 20);
      g.fillStyle(f.color, 1).fillRoundedRect(8, 30, 36, 36, 10);
      g.fillStyle(0xc68642, 1).fillCircle(26, 18, 15);
      g.generateTexture(key, 52, 84);
      g.destroy();
    }
    const at = spotAt(f, store.s);
    const spot = { id: f.id, label: f.name, kind: "folk", x: at.x, y: at.y + 34, cx: at.x, cy: at.y };
    const body = scene.add.image(at.x, at.y, key).setOrigin(0.5, 1);
    const tag = scene.add.text(at.x, at.y + 4, f.name, { fontSize: "15px", color: "#ffffff", backgroundColor: "#000000aa", padding: { x: 5, y: 1 } }).setOrigin(0.5, 0).setDepth(40);
    const mark = scene.add.text(at.x, at.y - 70, "❗", { fontSize: "28px" }).setOrigin(0.5).setDepth(60);
    const zone = scene.add.zone(at.x, at.y - 24, 70, 70).setInteractive({ useHandCursor: true }).setDepth(45);
    zone.on("pointerdown", () => scene.goTo(spot));
    return { f, spot, body, tag, mark, zone };
  });
}

export function updateTownfolk(scene, store, time) {
  scene.folk.forEach(({ f, spot, body, tag, mark, zone }, i) => {
    const { x, y } = spotAt(f, store.s);
    Object.assign(spot, { x, y: y + 34, cx: x, cy: y });
    body.setPosition(x, y + Math.sin(time / 400 + i * 2) * 2).setDepth(10 + y / 100);
    tag.setPosition(x, y + 4);
    zone.setPosition(x, y - 24);
    mark.setPosition(x, y - 70).setVisible(store.s.friends[f.id]?.day !== today(store.s));
  });
}
