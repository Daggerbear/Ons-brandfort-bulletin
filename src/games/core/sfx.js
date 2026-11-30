// src/games/core/sfx.js
// Tiny sounds made in code, so no audio files are needed. Silent unless turned on.

// the on/off choice is remembered on the phone, one key per game
export function readSoundPref(key = "sound") {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}
export function saveSoundPref(key, on) {
  try {
    localStorage.setItem(key, on ? "1" : "0");
  } catch {}
}

export function makeSfx(startOn = false) {
  let on = startOn;
  let ctx = null;

  const audio = () => {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) ctx = new AC();
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    } catch {
      return null;
    }
  };

  // one tone, optionally sliding to another pitch
  const tone = (freq, dur, type = "sine", vol = 0.05, when = 0, toFreq) => {
    if (!on) return;
    const c = audio();
    if (!c) return;
    try {
      const o = c.createOscillator();
      const g = c.createGain();
      const t0 = c.currentTime + when;
      o.type = type;
      o.frequency.setValueAtTime(freq, t0);
      if (toFreq) o.frequency.exponentialRampToValueAtTime(toFreq, t0 + dur);
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(c.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    } catch {}
  };

  // a burst of filtered noise, good for explosions and splashes
  const noise = (dur, vol = 0.08, when = 0, cutoff = 900) => {
    if (!on) return;
    const c = audio();
    if (!c) return;
    try {
      const len = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      const filter = c.createBiquadFilter();
      const g = c.createGain();
      const t0 = c.currentTime + when;
      filter.type = "lowpass";
      filter.frequency.value = cutoff;
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.buffer = buf;
      src.connect(filter);
      filter.connect(g);
      g.connect(c.destination);
      src.start(t0);
    } catch {}
  };

  return {
    setEnabled(v) {
      on = !!v;
    },
    isOn: () => on,
    tap: () => tone(880, 0.05, "square", 0.025),
    fire: () => {
      tone(220, 0.25, "sawtooth", 0.04, 0, 70);
      noise(0.18, 0.05, 0, 1800);
    },
    hit: () => {
      noise(0.45, 0.11, 0.05, 700);
      tone(120, 0.35, "sine", 0.08, 0.05, 45);
    },
    miss: () => {
      noise(0.22, 0.05, 0.03, 2500);
      tone(520, 0.18, "sine", 0.03, 0.03, 220);
    },
    sunk: () => {
      noise(0.9, 0.14, 0.1, 500);
      tone(90, 0.8, "sine", 0.09, 0.1, 35);
    },
    pop: (n = 0) => tone(420 + Math.min(n, 12) * 55, 0.07, "triangle", 0.05),
    bounce: () => tone(200, 0.05, "sine", 0.04),
    power: () => [660, 880].forEach((f, i) => tone(f, 0.1, "triangle", 0.05, i * 0.07)),
    life: () => {
      noise(0.3, 0.08, 0, 600);
      tone(150, 0.4, "sawtooth", 0.05, 0, 50);
    },
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, "triangle", 0.06, i * 0.1)),
    lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, "sawtooth", 0.04, i * 0.18)),
  };
}
