import { interpolate } from "remotion";
import { Face, Feeling, PoseState, RIG, feel, numbers } from "./solve";

// Directing Adam from frame numbers. Every track is a list of [frame, value]: the move towards a value starts on its frame.

export type Track<T> = [number, T, number?][]; // frame, value, how many frames the move takes (default 10)
type Tracks = { [K in keyof PoseState]?: Track<NonNullable<PoseState[K]>> };
export type Direction = Tracks & {
  mood?: Track<Feeling>;
  blinks?: number[];
  energy?: number; // 1 = normal breathing and sway
  seed?: number;
};

const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
// quick start, soft landing with a slight overshoot, so moves feel alive
const settle = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3) * (1 - 0.9 * t * Math.sin(t * Math.PI)) + 0.05 * Math.sin(t * Math.PI) * t);
const soft = (t: number) => t * t * (3 - 2 * t);

export const at = (k: string, tr: Track<unknown>, f: number): number[] => {
  let v = numbers(k, tr[0][1]);
  for (let i = 1; i < tr.length; i++) {
    const [s, to, d = 10] = tr[i];
    if (f <= s) break;
    const t = (f - s) / d;
    const e = t >= 1 ? 1 : k.startsWith("foot") || k === "pos" || k.startsWith("reach") ? soft(t) : settle(t);
    const b = numbers(k, to);
    v = v.map((x, j) => x + (b[j] - x) * e);
  }
  return v;
};

const moodMix = (tr: Track<Feeling>, f: number) => {
  let m: Partial<Record<Feeling, number>> = { [tr[0][1]]: 1 };
  for (let i = 1; i < tr.length; i++) {
    const [s, to, d = 7] = tr[i];
    if (f <= s) break;
    const t = soft(Math.min(1, (f - s) / d));
    m = Object.fromEntries(Object.entries(m).map(([k, w]) => [k, w! * (1 - t)]));
    m[to] = (m[to] ?? 0) + t;
  }
  return m;
};

// natural blinking: every 2 to 5 seconds, never in step with anything
const autoBlinks = (seed: number) => {
  const out: number[] = [];
  let t = 34 + ((seed * 37) % 40);
  for (let i = 0; i < 80; i++) {
    out.push(t);
    t += i % 5 === 3 ? 9 : 62 + ((i * 53 + seed * 29) % 74);
  }
  return out;
};
const lid = (f: number, list: number[]) => Math.max(0, ...list.map((b) => interpolate(f, [b, b + 2, b + 3, b + 7], [0, 1, 1, 0], CL)));

// what opens or squares the mouth gives way to speech; smiles, frowns, brows and lids stay, so he talks in character
const OPENS = /^(jawOpen|mouth(UpperUp|LowerDown|CornerOpen|Funnel|Pucker|Stretch|Close|Press))/;

const plus = (a: readonly number[] | undefined, b: number[]) => b.map((x, i) => x + (a?.[i] ?? 0));

export const direct = (f: number, d: Direction, extra: PoseState = {}, mouth: Face = {}): { pose: PoseState; face: Face } => {
  const { mood = [[0, "Friendly smile"]], blinks, energy = 1, seed = 1, ...tracks } = d;
  const s: Record<string, number[]> = {};
  for (const [k, tr] of Object.entries(tracks)) s[k] = at(k, tr as Track<unknown>, f);
  for (const [k, v] of Object.entries(extra)) s[k] = k.startsWith("arm") || k.startsWith("hand") || k.startsWith("reach") ? numbers(k, v) : plus(s[k], numbers(k, v));
  const e = feel(moodMix(mood, f));
  const br = Math.sin(f * 0.075 + seed) * energy, sw = Math.sin(f * 0.031 + seed * 2) * energy;
  s.gaze = plus(s.gaze, e.gaze);
  s.head = plus(s.head, [e.head[0] + br * 0.35, e.head[1] + sw * 0.8, e.head[2] + Math.sin(f * 0.023 + seed) * 1.2 * energy]);
  s.shrug = plus(s.shrug, [e.shrug + br * 0.7, e.shrug + br * 0.7]);
  s.chest = plus(s.chest, [e.chest - br * 0.5, -sw * 0.6, 0]);
  for (const k of ["lift", "sink", "sway"] as const) s[k] = plus(s[k], [e[k]]);
  s.cross = plus(s.cross ?? [7], [e.cross]);
  s.spine = plus(s.spine, [0, -sw * 0.9, 0]);
  s.hips = plus(s.hips, [0, sw * 1.1, 0]);
  s.pos = plus(s.pos, [sw * 0.03, 0, -0.01]);
  const face = { ...e.face };
  const talking = Object.entries(mouth);
  if (talking.length) for (const k of Object.keys(face)) if (OPENS.test(k)) face[k] *= 0.35;
  for (const [k, v] of talking) face[k] = (face[k] ?? 0) + v;
  const b = lid(f, blinks ?? autoBlinks(seed));
  for (const q of ["Left", "Right"]) {
    const shut = (face[`eyeBlink${q}`] ?? 0) + (face[`eyeLaugh${q}`] ?? 0) + (face[`eyeSqueeze${q}`] ?? 0); // eyes that are already shut do not blink
    face[`eyeBlink${q}`] = (face[`eyeBlink${q}`] ?? 0) + Math.max(0, 1 - shut) * b;
  }
  return { pose: s as unknown as PoseState, face };
};

// ---------------- walking ----------------

const TAU = Math.PI * 2;
const ramp = (a: number, b: number, x: number) => soft(Math.min(1, Math.max(0, (x - a) / (b - a))));
export const WALK_FRAMES = RIG.walk.frames;
export const WALK_SPEED = (RIG.walk.stride / RIG.walk.frames) * RIG.scale; // metres per frame at scale 1
// travelled: distance in metres (at his scale) since the walk began; w fades the walk in and out
export const walk = (travelled: number, w = 1): PoseState => {
  const ph = (((travelled / (RIG.walk.stride * RIG.scale)) % 1) + 1) % 1, st = RIG.walk.stride / 4;
  const foot = (o: number, sx: number) => {
    const q = (ph + o) % 1;
    let y, z, roll;
    if (q < 0.5) {
      const u = q / 0.5;
      roll = 30 * ramp(0.68, 1, u) - 16 * (1 - ramp(0, 0.16, u));
      y = -st + 2 * st * u;
      z = 0.15 * ramp(0.68, 1, u);
    } else {
      const u = (q - 0.5) / 0.5;
      y = st - 2 * st * soft(u);
      roll = 30 * (1 - ramp(0, 0.45, u)) - 16 * ramp(0.55, 1, u);
      z = 0.15 * (1 - u) + 0.3 * Math.sin(Math.PI * u);
    }
    return [sx * w, y * w, z * w, roll * w, 0];
  };
  const mix = (a: number[], b: number[]) => a.map((x, i) => b[i] + (x - b[i]) * w);
  const arm = (o: number) => {
    const c = Math.cos(TAU * (ph + o));
    return mix([0.22, 0.05 - 0.36 * c, -0.95, 0.02, -0.3 - 0.28 * c, -0.92], RIG.arms.rest);
  };
  const c = Math.cos(TAU * ph) * w, hand = mix([28, 32, 36, 40, 2, 8, 20, 2, 0, -24], RIG.hands.rest);
  return {
    footL: foot(0, -0.1), footR: foot(0.5, 0.1), armL: arm(0), armR: arm(0.5), handL: hand, handR: hand,
    pos: [-0.035 * Math.sin(TAU * ph) * w, -0.02 * w, (-0.075 - 0.03 * Math.cos(2 * TAU * ph)) * w], hips: [2 * w, 0, -6 * c], chest: [w, 0, 7 * c], spine: [2 * w, 0, 0],
  };
};

// fast typing fingers, added on top of the "type" hands
export const typing = (f: number): Pick<PoseState, "handL" | "handR"> => ({
  handL: RIG.hands.type.map((v, i) => v + (i < 4 ? 11 * Math.sin(f * 1.05 + i * 1.9) : 0)),
  handR: RIG.hands.type.map((v, i) => v + (i < 4 ? 11 * Math.sin(f * 0.83 + i * 2.3 + 1) : 0)),
});

// ---------------- speech ----------------

const LETTERS: [RegExp, string][] = [
  [/^(th)/, "TH"], [/^(ch|sh|j)/, "CH"], [/^(oo|ou|ow|u|w)/, "U"], [/^(ee|ea|i|y)/, "I"], [/^(a)/, "aa"], [/^(e)/, "E"], [/^(o)/, "O"], [/^(p|b|m)/, "PP"], [/^(f|v|ph)/, "FF"],
  [/^(s|z|c(?=[eiy]))/, "SS"], [/^(k|c|g|q|x)/, "kk"], [/^(n|l)/, "nn"], [/^(r)/, "RR"], [/^(t|d)/, "DD"],
];
const shapes = (word: string) => {
  let w = word.toLowerCase().replace(/[^a-z]/g, "");
  const out: string[] = [];
  while (w) {
    const hit = LETTERS.find(([r]) => r.test(w));
    if (hit) {
      out.push(hit[1]);
      w = w.slice(w.match(hit[0])![0].length);
    } else w = w.slice(1);
  }
  return out.length ? out : ["aa"];
};
// mouth shapes for a spoken line, from the same word timings as the captions
export const speak = (f: number, words: { w: string; s: number; e: number }[]): Face => {
  const face: Face = {};
  for (const w of words) {
    if (f < w.s - 2 || f > w.e + 2) continue;
    const sh = shapes(w.w), step = (w.e - w.s) / sh.length;
    sh.forEach((v, i) => {
      const k = Math.max(0, 1 - Math.abs(f - (w.s + step * (i + 0.5))) / Math.max(step * 1.1, 2));
      if (k) face[`viseme_${v}`] = Math.min(0.85, (face[`viseme_${v}`] ?? 0) + k * 0.8);
    });
  }
  return face;
};
