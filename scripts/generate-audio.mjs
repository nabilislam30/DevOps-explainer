// Synthesizes the soundtrack + SFX for the series with plain Node.js (no deps).
// Output: public/audio/*.wav
//
//   node scripts/generate-audio.mjs
//
// Everything is generated from math, so there are no licensing questions.
// Swap any file in public/audio/ for your own music / SFX later.

import fs from "node:fs";
import path from "node:path";

const SR = 44100;
const OUT = path.join(process.cwd(), "public", "audio");
fs.mkdirSync(OUT, { recursive: true });

// ---------- helpers ----------
const TAU = Math.PI * 2;
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

// Deterministic noise so every build sounds identical
let seed = 1337;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const noise = () => rand() * 2 - 1;

function writeWav(name, left, right = left) {
  const n = left.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // stereo
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n * 4, 40);
  // normalise to -1 dBFS peak
  let peak = 0;
  for (let i = 0; i < n; i++)
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  const g = peak > 0 ? 0.89 / peak : 1;
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, left[i] * g)) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, right[i] * g)) * 32767), 46 + i * 4);
  }
  fs.writeFileSync(path.join(OUT, name), buf);
  console.log(`  ✓ public/audio/${name}  (${(n / SR).toFixed(2)}s)`);
}

const make = (seconds) => new Float32Array(Math.round(seconds * SR));

// one-pole low-pass, in place
function lowpass(arr, cutoffHz) {
  const a = Math.exp((-TAU * cutoffHz) / SR);
  let y = 0;
  for (let i = 0; i < arr.length; i++) {
    y = (1 - a) * arr[i] + a * y;
    arr[i] = y;
  }
  return arr;
}
function highpass(arr, cutoffHz) {
  const lp = lowpass(Float32Array.from(arr), cutoffHz);
  for (let i = 0; i < arr.length; i++) arr[i] -= lp[i];
  return arr;
}

// ---------- SFX ----------
function whoosh() {
  const d = 0.7;
  const out = make(d);
  // band-passed noise whose centre sweeps up then down
  let lp1 = 0, lp2 = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    const p = t / d;
    const env = Math.sin(Math.PI * Math.pow(p, 0.7)) ** 2;
    const fc = 300 + 3200 * Math.sin(Math.PI * p);
    const a = Math.exp((-TAU * fc) / SR);
    lp1 = (1 - a) * noise() + a * lp1;
    lp2 = (1 - a) * lp1 + a * lp2;
    out[i] = (lp1 - lp2) * env * 3;
  }
  writeWav("whoosh.wav", out);
}

function boom() {
  const d = 1.6;
  const out = make(d);
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    const f = 42 + 90 * Math.exp(-t * 18);
    const body = Math.sin(TAU * f * t) * Math.exp(-t * 2.6);
    const click = noise() * Math.exp(-t * 60) * 0.5;
    out[i] = Math.tanh((body + click) * 1.8);
  }
  writeWav("boom.wav", out);
}

function stamp() {
  const d = 0.6;
  const out = make(d);
  const n = make(d);
  for (let i = 0; i < n.length; i++) n[i] = noise();
  lowpass(n, 1800);
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    const thud = Math.sin(TAU * (70 + 120 * Math.exp(-t * 40)) * t) * Math.exp(-t * 14);
    out[i] = Math.tanh(thud * 1.6 + n[i] * Math.exp(-t * 28) * 1.4);
  }
  writeWav("stamp.wav", out);
}

function tick() {
  const d = 0.12;
  const out = make(d);
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    out[i] = Math.sin(TAU * 1900 * t) * Math.exp(-t * 70) + Math.sin(TAU * 3800 * t) * Math.exp(-t * 110) * 0.3;
  }
  writeWav("tick.wav", out);
}

function ding() {
  const d = 1.4;
  const out = make(d);
  const f = midi(88); // E6
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    out[i] =
      Math.sin(TAU * f * t) * Math.exp(-t * 4) +
      Math.sin(TAU * f * 2.01 * t) * Math.exp(-t * 7) * 0.35 +
      Math.sin(TAU * f * 3.02 * t) * Math.exp(-t * 11) * 0.15;
  }
  writeWav("ding.wav", out);
}

function denied() {
  // two short low "nope" buzzes
  const d = 0.5;
  const out = make(d);
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    const gate = (t < 0.16 ? 1 : 0) + (t > 0.22 && t < 0.42 ? 1 : 0);
    const sq = Math.sign(Math.sin(TAU * 140 * t)) * 0.5 + Math.sin(TAU * 280 * t) * 0.3;
    out[i] = sq * gate;
  }
  lowpass(out, 1400);
  writeWav("denied.wav", out);
}

function lockSnap() {
  const d = 0.25;
  const out = make(d);
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    const c1 = noise() * Math.exp(-t * 220);
    const t2 = Math.max(0, t - 0.06);
    const c2 = t > 0.06 ? (noise() * 0.6 + Math.sin(TAU * 2600 * t2)) * Math.exp(-t2 * 160) : 0;
    out[i] = c1 + c2;
  }
  highpass(out, 900);
  writeWav("lock.wav", out);
}

function glitch() {
  const d = 0.45;
  const out = make(d);
  let hold = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    if (i % 900 === 0) hold = noise();
    const bit = Math.sign(Math.sin(TAU * (300 + 900 * Math.abs(hold)) * t));
    out[i] = (bit * 0.5 + noise() * 0.25) * (1 - t / d);
  }
  lowpass(out, 5000);
  writeWav("glitch.wav", out);
}


function powerDown() {
  // descending "power off" sweep with a soft thump at the end
  const d = 1.3;
  const out = make(d);
  let ph = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    const f = 520 * Math.exp(-t * 2.6) + 40;
    ph += (TAU * f) / SR;
    const env = Math.min(1, t * 40) * Math.exp(-t * 1.4);
    out[i] = (Math.sin(ph) + 0.4 * Math.sign(Math.sin(ph * 0.5))) * env * 0.6;
  }
  lowpass(out, 2200);
  writeWav("powerdown.wav", out);
}

function notify() {
  // two-tone phone notification
  const d = 0.6;
  const out = make(d);
  const tones = [
    [0, midi(84)],
    [0.13, midi(91)],
  ];
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    let s = 0;
    for (const [t0, f] of tones) {
      if (t >= t0) {
        const tt = t - t0;
        s += (Math.sin(TAU * f * tt) + 0.25 * Math.sin(TAU * f * 2 * tt)) * Math.exp(-tt * 9);
      }
    }
    out[i] = s;
  }
  writeWav("notify.wav", out);
}


function click() {
  // mouse click: press + release
  const d = 0.16;
  const out = make(d);
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    const a = (noise() * 0.6 + Math.sin(TAU * 3200 * t)) * Math.exp(-t * 400);
    const t2 = Math.max(0, t - 0.07);
    const b = t > 0.07 ? (noise() * 0.5 + Math.sin(TAU * 2600 * t2)) * Math.exp(-t2 * 450) * 0.6 : 0;
    out[i] = a + b;
  }
  highpass(out, 1200);
  writeWav("click.wav", out);
}

// ---------- Music bed ----------
// 60s, 120 BPM, A minor, tense "investigation" vibe.
function music() {
  const d = 140;
  const L = make(d);
  const R = make(d);
  const bpm = 120;
  const beat = 60 / bpm;
  const bar = beat * 4;
  // Am – F – C – E  (2 bars each)
  const chords = [
    [57, 60, 64], // A C E
    [53, 57, 60], // F A C
    [48, 52, 55], // C E G
    [52, 56, 59], // E G# B
  ];
  const bassNotes = [45, 41, 36, 40];
  const chordAt = (t) => Math.floor(t / (bar * 2)) % chords.length;

  // Pad: detuned saw-ish stack, slow swell, low-passed later
  const pad = make(d);
  for (let i = 0; i < pad.length; i++) {
    const t = i / SR;
    const c = chords[chordAt(t)];
    let s = 0;
    for (const n of c) {
      const f = midi(n - 12);
      for (const det of [-0.12, 0.12]) {
        const ff = f * Math.pow(2, det / 12);
        // 4-harmonic saw approximation
        for (let h = 1; h <= 4; h++) s += Math.sin(TAU * ff * h * t) / h;
      }
    }
    pad[i] = s * 0.05;
  }
  lowpass(pad, 900);

  // Arp: 16th-note plucks over the chord tones
  const arp = make(d);
  const step = beat / 4;
  const pattern = [0, 1, 2, 1, 0, 2, 1, 2];
  for (let k = 0; k * step < d; k++) {
    const t0 = k * step;
    const c = chords[chordAt(t0)];
    const note = c[pattern[k % pattern.length]] + (k % 16 >= 8 ? 12 : 0);
    const f = midi(note);
    const start = Math.round(t0 * SR);
    const len = Math.round(0.22 * SR);
    const accent = k % 4 === 0 ? 1 : 0.6;
    for (let j = 0; j < len && start + j < arp.length; j++) {
      const t = j / SR;
      arp[start + j] += Math.sin(TAU * f * t + Math.sin(TAU * f * 2 * t) * 0.8 * Math.exp(-t * 20)) * Math.exp(-t * 14) * 0.12 * accent;
    }
  }

  // Bass: root on 8ths, short
  const bass = make(d);
  for (let k = 0; k * (beat / 2) < d; k++) {
    const t0 = k * (beat / 2);
    const f = midi(bassNotes[chordAt(t0)]);
    const start = Math.round(t0 * SR);
    const len = Math.round(0.24 * SR);
    for (let j = 0; j < len && start + j < bass.length; j++) {
      const t = j / SR;
      bass[start + j] += Math.tanh(Math.sin(TAU * f * t) * 2) * Math.exp(-t * 9) * 0.22;
    }
  }

  // Kick on every beat, hats on off-beats
  const drums = make(d);
  const kickEnv = new Float32Array(pad.length); // for side-chain ducking
  for (let k = 0; k * beat < d; k++) {
    const t0 = k * beat;
    const start = Math.round(t0 * SR);
    const len = Math.round(0.4 * SR);
    for (let j = 0; j < len && start + j < drums.length; j++) {
      const t = j / SR;
      const f = 48 + 110 * Math.exp(-t * 35);
      drums[start + j] += Math.sin(TAU * f * t) * Math.exp(-t * 9) * 0.55;
      kickEnv[start + j] = Math.max(kickEnv[start + j], Math.exp(-t * 7));
    }
    // off-beat hat
    const hs = Math.round((t0 + beat / 2) * SR);
    const hl = Math.round(0.05 * SR);
    for (let j = 0; j < hl && hs + j < drums.length; j++) {
      const t = j / SR;
      drums[hs + j] += noise() * Math.exp(-t * 90) * 0.12;
    }
  }
  const hats = Float32Array.from(drums);
  highpass(hats, 6000);

  // Arrangement: intro (0-6s) pad+arp only, drums from 6s, breakdown 50-54s, outro fade
  for (let i = 0; i < L.length; i++) {
    const t = i / SR;
    const drumGain = t < 6 ? 0 : t > 50 && t < 53.5 ? 0.25 : 1;
    const duck = 1 - 0.45 * kickEnv[i] * drumGain;
    const fadeIn = Math.min(1, t / 1.5);
    const fadeOut = Math.min(1, Math.max(0, (d - 1 - t) / 3));
    const master = fadeIn * fadeOut;
    const pan = Math.sin(TAU * 0.07 * t) * 0.35;
    const dryDrums = drums[i] * drumGain;
    const common = (pad[i] * duck + bass[i] * duck * (t < 6 ? 0.4 : 1) + dryDrums) * master;
    L[i] = common + arp[i] * (1 - pan) * duck * master;
    R[i] = common + arp[i] * (1 + pan) * duck * master;
  }
  writeWav("music.wav", L, R);
}

console.log("Generating audio →", OUT);
whoosh();
boom();
stamp();
tick();
ding();
denied();
lockSnap();
glitch();
powerDown();
notify();
music();
click();
console.log("Done.");
