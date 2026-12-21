// src/games/grid/Hud.js
// Joystick, icon dock, the mine HUD (energy + food bar) and your inventory.
"use client";
import "./ui.css";
import { useEffect, useRef, useState } from "react";
import { BUILD, spare } from "./build";
import { SEASONS, seasonOf, daysLeft } from "./seasons";
import { hint } from "./discover";
import { sheet, btn } from "./FarmSheets";
import { FOODS, foodStock, eat, MAX_ENERGY } from "./food";

const UI = "/games/grid/ui/";
const G = "/games/grid/";
const R = 44; // how far the knob can travel

// a pixel picture: n = file name without .png, folder = UI (default) or G
export function Ico({ n, size = 20, folder = UI, className = "" }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`${folder}${n}.png`} alt="" draggable={false} className={`pxi ${className}`} style={{ width: size, height: size }} />
  );
}

export function Joystick({ store, raised }) {
  const base = useRef(null);
  const [knob, setKnob] = useState([0, 0]);
  useEffect(() => () => { store.stick = null; }, [store]);

  const move = (e) => {
    const b = base.current.getBoundingClientRect();
    let x = e.clientX - (b.left + b.width / 2);
    let y = e.clientY - (b.top + b.height / 2);
    const d = Math.hypot(x, y);
    if (d > R) [x, y] = [(x / d) * R, (y / d) * R];
    setKnob([x, y]);
    store.stick = { x: x / R, y: y / R };
  };
  const stop = () => {
    setKnob([0, 0]);
    store.stick = null;
  };

  return (
    <div ref={base}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
      onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && move(e)}
      onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}
      onContextMenu={(e) => e.preventDefault()}
      className="absolute left-4 z-40 h-32 w-32 touch-none select-none rounded-full border-4 border-[#e8c77e]/80 bg-[#3b2418]/50"
      style={{ bottom: raised ? 170 : 86 }}>
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-14 w-14 rounded-full border-4 border-[#2e1a10] bg-[#ffd36b]"
        style={{ transform: `translate(calc(-50% + ${knob[0]}px), calc(-50% + ${knob[1]}px))` }} />
    </div>
  );
}

export function BottomNav({ lang, onPick, s }) {
  const af = lang === "af";
  const [, , en, afr] = SEASONS[seasonOf(s)];
  const tabs = [
    ["bag", "bag", af ? "Sak" : "Bag"],
    ["build", "hammer", af ? "Bou" : "Build"],
    ["shop", "shop", af ? "Winkel" : "Shop"],
    ["missions", "target", af ? "Missies" : "Missions"],
    ["collection", "book", af ? "Versameling" : "Collection"],
  ];
  return (
    <nav className="absolute inset-x-0 bottom-0 z-20 pxnav flex pb-[env(safe-area-inset-bottom)]">
      <span className="pointer-events-none absolute -top-8 left-1/2 flex -translate-x-1/2 items-center gap-1.5 pxpill whitespace-nowrap text-[11px] font-bold text-white">
        <Ico n="sun" size={14} /> {af ? afr : en} · {daysLeft(s)} {af ? "dae oor" : "days left"}
      </span>
      {tabs.map(([id, icon, label]) => (
        <button key={id} type="button" onClick={() => onPick(id)} className="flex flex-1 flex-col items-center gap-1 py-2 active:bg-white/10">
          <Ico n={icon} size={28} />
          <span className="text-[10px] font-bold">{label}</span>
        </button>
      ))}
    </nav>
  );
}

// energy bar, loot and the food bar while you are down the mine
export function MineHud({ store, lang, bump }) {
  const run = store.run;
  if (!run) return null;
  const af = lang === "af";
  const pct = Math.max(0, Math.min(100, run.energy));
  const color = pct > 50 ? "#6ccf7a" : pct > 25 ? "#f1c84b" : "#e5544b";
  const foods = foodStock(store.s).slice(0, 5);
  const loot = Object.entries(run.loot || {}).filter(([, n]) => n > 0);
  const tryEat = (f) => {
    if (eat(store, f.id)) store.toasts.push(`+${f.energy} ${af ? "energie" : "energy"}`);
    else store.toasts.push(af ? "Jou energie is vol" : "Your energy is full");
    bump();
  };
  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-[62px] z-20 flex flex-col items-center gap-1.5">
        <div className="pxpill flex h-9 items-center gap-2 px-2 text-sm font-black">
          <Ico n="pickaxe" size={18} /> {run.floor}
          <Ico n="bolt" size={18} />
          <div className="pxbar w-32"><i style={{ width: `${pct}%`, background: color }} /></div>
          <span className="w-7 tabular-nums">{Math.max(0, Math.floor(run.energy))}</span>
        </div>
        {loot.length > 0 && (
          <div className="pxpill flex h-8 items-center gap-3 px-2 text-xs font-black tabular-nums">
            {loot.map(([k, n]) => (
              <span key={k} className="flex items-center gap-1"><Ico n={`icon_${k}`} folder={G} size={16} /> {n}</span>
            ))}
          </div>
        )}
      </div>
      <div className="absolute right-3 top-[150px] z-30 flex flex-col gap-2">
        {foods.map((f) => (
          <button key={f.id} type="button" onClick={() => tryEat(f)} className={`pxslot w-14 active:translate-y-px ${run.energy >= MAX_ENERGY ? "dim" : ""}`}>
            <Ico n={`food_${f.id}`} size={36} />
            <span className="n">{f.n}</span>
            <span className="absolute left-1 top-0 text-[10px] font-black text-[#ffe08a]">+{f.energy}</span>
          </button>
        ))}
        {foods.length === 0 && (
          <div className="pxslot w-14 dim" title={af ? "Geen kos" : "No food"}><Ico n="seeds" size={28} /></div>
        )}
      </div>
    </>
  );
}

const MATS = [
  ["wood", "Wood", "Hout"],
  ["stone", "Stone", "Klip"],
  ["fibre", "Fibre", "Vesel"],
  ["copper", "Copper", "Koper"],
  ["crystal", "Crystal", "Kristal"],
];
const GREEN_ICON = { tomato: "tomato", mielie: "mielie", pampoen: "pampoen", neon: "neon" };

function slotsFor(tab, s, af) {
  if (tab === "food")
    return foodStock(s).map((f) => ({ id: f.id, name: af ? f.af : f.en, n: f.n, img: <Ico n={`food_${f.id}`} size={36} />, food: f, desc: `+${f.energy} ${af ? "energie in die myn" : "energy in the mine"}` }));
  if (tab === "mats")
    return MATS.map(([k, en, afr]) => ({ id: k, name: af ? afr : en, n: s.bag?.[k] || 0, img: <Ico n={`icon_${k}`} folder={G} size={32} />, desc: af ? "Gebruik om te bou" : "Used for building" })).filter((x) => x.n > 0);
  if (tab === "farm")
    return [
      ...Object.entries(s.seeds || {}).map(([k, n]) => ({ id: `s_${k}`, name: `${k} ${af ? "saad" : "seeds"}`, n, img: <Ico n="seeds" size={32} />, desc: af ? "Plant in die kweekhuis" : "Plant in the greenhouse" })),
      ...Object.entries(s.crops || {}).map(([k, n]) => ({ id: `c_${k}`, name: k, n, img: <Ico n={GREEN_ICON[k] || "tomato"} size={32} />, desc: af ? "Verkoop by die mark" : "Sell at the market" })),
    ].filter((x) => x.n > 0);
  return BUILD.map((i) => ({ id: i.id, name: i[af ? "af" : "en"], n: spare(s, i.id), img: <img className="pxi" style={{ width: 36, height: 36, objectFit: "contain" }} src={`${G}bi_${i.id}.png`} alt="" onError={(e) => { e.currentTarget.src = `${UI}sack.png`; }} />, desc: af ? "Plaas met Bou" : "Place it with Build" })).filter((x) => x.n > 0);
}

export function InventorySheet({ lang, s, dlg, close, store, bump }) {
  const af = lang === "af";
  const [tab, setTab] = useState("food");
  const [sel, setSel] = useState(null);

  if (dlg.kind === "found") {
    const item = BUILD.find((i) => i.id === dlg.id);
    return (
      <div className={`${sheet} text-center`}>
        <p className="flex justify-center"><Ico n="heart" size={40} /></p>
        <p className="text-sm font-bold text-fuchsia-300">{af ? "Jy het iets ontdek!" : "You discovered something!"}</p>
        <p className="my-1 text-2xl font-black text-white">{item[af ? "af" : "en"]}</p>
        <p className="text-xs text-neutral-400">{af ? "Een is in jou sak. Plaas dit met Bou." : "One is in your bag. Place it with Build."}</p>
        <button type="button" onClick={close} className={`${btn()} mt-3 w-full`}>{af ? "Lekker!" : "Nice!"}</button>
      </div>
    );
  }

  if (dlg.kind === "collection") {
    const found = BUILD.filter((i) => s.inv?.[i.id] > 0).length;
    return (
      <div className={sheet}>
        <p className="mb-2 flex items-center gap-2 text-base font-black text-cyan-300"><Ico n="book" size={22} /> {af ? "Versameling" : "Collection"} {found}/{BUILD.length}</p>
        <div className="grid grid-cols-4 gap-2">
          {BUILD.map((i) => (
            <div key={i.id} className={`pxslot flex-col text-center ${s.inv?.[i.id] ? "" : "dim"}`}>
              {s.inv?.[i.id] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="pxi" style={{ width: 36, height: 36, objectFit: "contain" }} src={`${G}bi_${i.id}.png`} alt="" onError={(e) => { e.currentTarget.style.display = "none"; }} />
              ) : (
                <span className="text-lg font-black text-[#7a4a2a]">?</span>
              )}
              <span className="px-0.5 text-[9px] font-bold leading-tight">{s.inv?.[i.id] ? i[af ? "af" : "en"] : i.rare ? hint(s, i, af) : af ? "Koop dit" : "Buy it"}</span>
            </div>
          ))}
        </div>
        <button type="button" onClick={close} className={`${btn()} mt-3 w-full`}>{af ? "Klaar" : "Done"}</button>
      </div>
    );
  }

  const tabs = [["food", af ? "Kos" : "Food"], ["mats", af ? "Goed" : "Materials"], ["farm", af ? "Plaas" : "Farm"], ["items", af ? "Bou" : "Items"]];
  const slots = slotsFor(tab, s, af);
  const cells = Math.max(12, Math.ceil(slots.length / 4) * 4);
  const picked = slots.find((x) => x.id === sel) || null;
  const inMine = !!store?.run;
  const full = inMine && store.run.energy >= MAX_ENERGY;

  return (
    <div className={sheet}>
      <div className="mb-2 flex items-center justify-between">
        <p className="flex items-center gap-2 text-base font-black text-cyan-300"><Ico n="bag" size={24} /> {af ? "Jou sak" : "Your bag"}</p>
        <button type="button" onClick={close} className="pxtab"><Ico n="close" size={12} /></button>
      </div>
      <div className="mb-2 flex gap-1.5">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" onClick={() => { setTab(id); setSel(null); }} className={`pxtab ${tab === id ? "on" : ""}`}>{label}</button>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {Array.from({ length: cells }).map((_, i) => {
          const sl = slots[i];
          return sl ? (
            <button key={sl.id} type="button" onClick={() => setSel(sl.id)} className={`pxslot ${sel === sl.id ? "sel" : ""}`}>
              {sl.img}
              <span className="n">{sl.n}</span>
            </button>
          ) : (
            <div key={`e${i}`} className="pxslot dim" />
          );
        })}
      </div>
      <div className="mt-2 min-h-[64px] rounded-none border-[3px] border-[#1c0f08] bg-[#2c1a10] p-2">
        {picked ? (
          <div className="flex items-center gap-3">
            <div className="pxslot w-14 flex-none">{picked.img}</div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-black capitalize text-[#fff6dc]">{picked.name} <span className="text-[#ffe08a]">×{picked.n}</span></p>
              <p className="text-xs text-[#d9bd8e]">{picked.desc}</p>
            </div>
            {picked.food && (
              <button type="button" disabled={!inMine || full} onClick={() => { if (eat(store, picked.food.id)) { store.toasts.push(`+${picked.food.energy} ${af ? "energie" : "energy"}`); bump?.(); } }} className={`${btn(inMine && !full)} flex-none`}>
                {!inMine ? (af ? "In die myn" : "In the mine") : full ? (af ? "Vol" : "Full") : af ? "Eet" : "Eat"}
              </button>
            )}
          </div>
        ) : (
          <p className="py-3 text-center text-xs text-[#d9bd8e]">
            {tab === "food" && slots.length === 0 ? (af ? "Geen kos nie. Oes jou plaas om kos te kry. Eet dit in die myn vir energie." : "No food yet. Harvest your farm to keep some. Eat it in the mine for energy.") : af ? "Tik op 'n item." : "Tap an item."}
          </p>
        )}
      </div>
      <button type="button" onClick={close} className={`${btn()} mt-3 w-full`}>{af ? "Klaar" : "Done"}</button>
    </div>
  );
}
