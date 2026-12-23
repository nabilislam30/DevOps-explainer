// WHOOP: how the strap learns Adam's normal and flags a day that doesn't look like him.
// Style: our own take on a "glossy alert swarm" language. Dark charcoal, glossy dark-grey 3D icons (exclamation
// marks, warning triangles, envelopes, map pins, a heart) with thin teal / white / cool-grey / red rims, heavy motion
// blur, swarms that clear to one clean line of type. Blender (Cycles/Metal on the Mac mini): blender/whoop_swarm.py.
// Clean glass overlays carry the explanation; captions word for word from the script, top-left.
//
// Facts (script + sources: docs/whoop-script.md):
// - Recovery is calibrated after a wearer's first 4 Recoveries; it's a 0-100% score; HRV and resting heart rate are
//   measured during sleep: WHOOP support "How is Recovery calculated?" and WHOOP's developer docs (Recovery).
// - Stress Monitor: 0-3 scale (3 = peak); heart rate and HRV in the moment against a personal HRV baseline from the
//   last 14 days and typical resting heart rate; motion data keeps exercise from reading as stress: WHOOP support
//   "Get to Know the Stress Monitor", WHOOP launch press release.
// - Health Monitor: a metric outside the wearer's typical range is marked with an exclamation point, a green check
//   means within or near it: WHOOP The Locker, "Health Monitor feature".
// Charts, dots and the heartbeat trace are illustrations, not Adam's or anyone's real data (labelled on screen).
// No WHOOP logo is used (the name appears in plain type, nominative use); disclaimer on the closing card.
import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CaseClosed } from "../../components/CaseClosed";
import { FollowCard } from "../../components/FollowCard";
import { PaletteContext, PALETTES } from "../../palettes";
import { DISPLAY, MONO } from "../../theme";
import { VO_CHUNKS, VO_END, VO_START, VO_WORDS } from "./vo";
import { TEASER_FRAMES, TerraformTeaser } from "./TerraformTeaser";

const TEAL = "#3FE0CF";
const RED = "#FF3B36";
const COOL = "#9FB3C8";
const INK = "#F2F5F9";
const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const EASE = Easing.bezier(0.22, 1, 0.36, 1);
const r01 = (f: number, a: number, b: number, e = EASE) => interpolate(f, [a, b], [0, 1], { ...CL, easing: e });

// ---- timing ----
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9%']/g, "");
const wf = (sec: string, word: string, nth = 0) => {
  const hits = (VO_WORDS as Record<string, [string, number][]>)[sec].filter(([w]) => norm(w) === norm(word));
  if (!hits[nth]) throw new Error(`no word ${word}#${nth} in ${sec}`);
  return hits[nth][1];
};
const S = VO_START as Record<string, number>;
const OUTRO: [number, number] = [VO_END + 6, VO_END + 78];
// teaser for the next series, then the follow card
const TEASER: [number, number] = [OUTRO[1] - 2, OUTRO[1] - 2 + TEASER_FRAMES];
const FOLLOW: [number, number] = [TEASER[1] - 8, TEASER[1] + 60];
export const WHOOP_FRAMES = FOLLOW[1];

// ---- the edit: 2-3 shots per line, near real speed (each Blender clip's length in frames) ----
const LEN: Record<string, number> = { vessel: 150, ppg: 150, swarm: 165, whip: 120, calm: 180, heart: 165, alert: 150, burst: 100, tunnel: 120, orbit: 120, rain: 100, slam: 90, strap: 120 };
const HIGH = wf("hook", "high");
const THREE = wf("climb", "3");
// [clip, cut-in frame, source start frame]
const SHOTS: [string, number, number][] = [
  ["vessel", 0, 0],
  ["burst", wf("hook", "says") - 2, 0],
  ["swarm", wf("hook", "stress") - 3, 0],
  ["tunnel", wf("hook", "it") - 4, 0],
  ["calm", S.calib - 6, 30],
  ["strap", S.night - 6, 0],
  ["heart", wf("night", "heart") - 4, 0],
  ["ppg", S.light - 6, 0],
  ["vessel", wf("light", "heartbeat") - 4, 20],
  ["ppg", wf("light", "sensors") - 4, 40],
  ["orbit", wf("light", "gaps") - 4, 0],
  ["calm", S.base - 6, 60],
  ["orbit", wf("base", "every") - 4, 30],
  ["heart", wf("base", "scores") - 4, 30],
  ["rain", S.move - 6, 0],
  ["whip", wf("move", "late") - 3, 0],
  ["swarm", S.stress - 6, 0],
  ["tunnel", wf("stress", "hrv", 1) - 4, 10],
  ["calm", wf("stress", "it") - 4, 80],
  ["rain", S.climb - 6, 0],
  ["slam", THREE - 14, 0],
  ["alert", S.red - 6, 40],
  ["whip", wf("red", "health") - 4, 0],
  ["rain", wf("red", "because") - 4, 10],
  ["orbit", S.close - 6, 0],
  ["calm", wf("close", "today") - 4, 0],
];
const SHOT_END = (i: number) => (i + 1 < SHOTS.length ? SHOTS[i + 1][1] : OUTRO[1]);
// the swarm in the hook clears its centre (its frame 112) just before "high"
SHOTS[2][2] = Math.max(0, 112 - (HIGH - 6 - SHOTS[2][1]));
const CUT_IN = (src: string, nth = 0) => SHOTS.filter(([c]) => c === src)[nth][1];

// hits: punch-zoom + shake + flash on the words that matter
const HITS: [number, number, string][] = [
  [HIGH, 1, RED],
  [wf("calib", "4"), 0.6, TEAL],
  [wf("light", "light"), 0.7, "#3DFF8A"],
  [wf("light", "heartbeat"), 0.9, RED],
  [wf("light", "gaps"), 0.5, TEAL],
  [wf("base", "baseline"), 0.5, TEAL],
  [wf("move", "late"), 0.8, RED],
  [wf("move", "deadline"), 0.8, RED],
  [wf("move", "inbox"), 0.9, RED],
  [wf("stress", "14"), 0.6, TEAL],
  [wf("stress", "movement"), 0.5, COOL],
  [THREE, 1.2, RED],
  [wf("red", "red"), 1, RED],
  [wf("red", "exclamation"), 1, RED],
  [wf("close", "today"), 0.7, RED],
];
const hitAt = (f: number) => {
  let z = 0, x = 0, y = 0, flash = 0, col = "#fff";
  for (const [at, k, c] of HITS) {
    const d = f - at;
    if (d < 0 || d > 24) continue;
    const e = Math.exp(-d / 5) * k;
    z += 0.07 * e;
    x += Math.sin(d * 2.9 + at) * 16 * e;
    y += Math.cos(d * 3.7 + at) * 12 * e;
    if (d < 6 && e > flash) {
      flash = e * (1 - d / 6);
      col = c;
    }
  }
  return { z, x, y, flash, col };
};

// ---- background clip with a slow push and a whip-in ----
const Clip: React.FC<{ src: string; from: number; to: number; start?: number; rate?: number; push?: [number, number]; dim?: number; whip?: boolean; dir?: number }> = ({ src, from, to, start = 0, rate, push = [1.0, 1.08], dim = 0, whip = true, dir = 1 }) => {
  const len = to - from;
  // real speed where the clip is long enough, otherwise slowed just enough to cover the shot
  rate = rate ?? Math.max(0.5, Math.min(1, (LEN[src.replace("whoop_", "")] - start - 2) / (len + 8)));
  return (
    <Sequence from={from} durationInFrames={len + 8} name={src}>
      <ClipInner src={src} len={len} start={start} rate={rate} push={push} dim={dim} whip={whip && from > 0} dir={dir} />
    </Sequence>
  );
};
const ClipInner: React.FC<{ src: string; len: number; start: number; rate: number; push: [number, number]; dim: number; whip: boolean; dir: number }> = ({ src, len, start, rate, push, dim, whip, dir }) => {
  const l = useCurrentFrame();
  const s = interpolate(l, [0, len], push, CL);
  const w = whip ? 1 - r01(l, 0, 12, Easing.out(Easing.cubic)) : 0;
  const o = whip ? interpolate(l, [0, 5], [0, 1], CL) : 1;
  return (
    <AbsoluteFill style={{ opacity: o, transform: `translateY(${w * 220 * dir}px) scale(${s + w * 0.12})`, filter: w > 0.01 ? `blur(${w * 26}px)` : undefined }}>
      <OffthreadVideo src={staticFile(`whoop/${src}.mp4`)} startFrom={start} playbackRate={rate} muted style={{ width: 1080, height: 1920, filter: GRADE[src.replace("whoop_", "")] ?? GRADE.default }} />
      {dim ? <AbsoluteFill style={{ background: `rgba(6,7,9,${dim})` }} /> : null}
    </AbsoluteFill>
  );
};

// ---- colour: a grade on every 3D shot and moving light washes per section (no yellow, gold or pink) ----
const GRADE: Record<string, string> = {
  default: "brightness(1.32) saturate(1.7) contrast(1.08)",
  vessel: "brightness(0.98) saturate(1.55) contrast(1.18)",
  ppg: "brightness(1.05) saturate(1.15)",
};
const BLUE = "#2E6BFF";
// TikTok-style electric cyan and red (its brand pair, as colours only; no logo)
const TT_CYAN = "#25F4EE";
const TT_RED = "#FF2D3A";
const VIOLET = "#7A4DFF";
const CYAN = "#19D3FF";
// [from frame, colour A, colour B] — each section's two light colours
const WASH: [number, string, string][] = [
  [0, RED, BLUE],
  [HIGH - 6, BLUE, CYAN],
  [S.calib - 6, TEAL, BLUE],
  [S.night - 6, VIOLET, CYAN],
  [S.light - 6, "#22FF8A", CYAN],
  [S.base - 6, TEAL, BLUE],
  [S.move - 6, RED, VIOLET],
  [S.stress - 6, BLUE, CYAN],
  [S.climb - 6, RED, BLUE],
  [S.red - 6, RED, BLUE],
  [S.close - 6, TEAL, VIOLET],
];
const ColourWash: React.FC = () => {
  const f = useCurrentFrame();
  let i = 0;
  for (let k = 0; k < WASH.length; k++) if (f >= WASH[k][0]) i = k;
  const [at, a, b] = WASH[i];
  // keep the washes off the artery so its red stays a deep red (never lifted towards pink)
  let si = 0;
  for (let k = 0; k < SHOTS.length; k++) if (f >= SHOTS[k][1]) si = k;
  const onBlood = SHOTS[si][0] === "vessel" ? 0.12 : 1;
  const prev = WASH[Math.max(0, i - 1)];
  const mixIn = i === 0 ? 1 : r01(f, at, at + 14);
  const t = f * 0.012;
  const ax = 30 + 22 * Math.sin(t), ay = 22 + 14 * Math.cos(t * 1.3);
  const bx = 72 + 20 * Math.cos(t * 0.9), by = 78 + 12 * Math.sin(t * 1.1);
  const layer = (ca: string, cb: string, o: number) => (
    <AbsoluteFill style={{ opacity: o, mixBlendMode: "screen", background: `radial-gradient(circle at ${ax}% ${ay}%, ${ca}66 0%, ${ca}22 30%, transparent 58%), radial-gradient(circle at ${bx}% ${by}%, ${cb}5C 0%, ${cb}1E 32%, transparent 60%)` }} />
  );
  return (
    <>
      {mixIn < 1 ? layer(prev[1], prev[2], (1 - mixIn) * onBlood) : null}
      {layer(a, b, mixIn * onBlood)}
      <AbsoluteFill style={{ mixBlendMode: "screen", opacity: 0.18 * onBlood, background: `linear-gradient(${120 + 20 * Math.sin(t)}deg, ${a}00 30%, ${a}55 50%, ${b}00 70%)` }} />
    </>
  );
};

// ---- glass panel ----
const Glass: React.FC<{ x: number; y: number; w: number; h?: number; t: number; color?: string; children: React.ReactNode }> = ({ x, y, w, h, t, color = TEAL, children }) =>
  t <= 0.001 ? null : (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: Math.min(1, t * 1.3), transform: `translateY(${(1 - t) * 40}px) scale(${0.96 + 0.04 * t})`, borderRadius: 34, background: "linear-gradient(160deg, rgba(26,40,78,.74), rgba(8,12,26,.86))", border: `1.5px solid ${color}55`, boxShadow: `0 30px 80px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.08), 0 0 40px ${color}18`, backdropFilter: "blur(18px)", padding: "34px 38px", boxSizing: "border-box" }}>
      {children}
    </div>
  );
const Label: React.FC<{ children: React.ReactNode; color?: string; size?: number }> = ({ children, color = COOL, size = 24 }) => (
  <div style={{ fontFamily: MONO, fontSize: size, fontWeight: 600, letterSpacing: 5, color, textTransform: "uppercase" }}>{children}</div>
);

// ---- the one clean centred line the swarm clears to ----
const CenterLine: React.FC<{ at: number; out: number; children: React.ReactNode; color?: string; sub?: string }> = ({ at, out, children, color = INK, sub }) => {
  const f = useCurrentFrame();
  const t = r01(f, at, at + 14) * (1 - r01(f, out - 8, out));
  if (t <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 900, left: 0, right: 0, textAlign: "center", opacity: t, transform: `scale(${0.92 + 0.08 * t})`, filter: `blur(${(1 - t) * 10}px)` }}>
      <div style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: 92, letterSpacing: -1, color }}>{children}</div>
      {sub ? <div style={{ marginTop: 18 }}><Label>{sub}</Label></div> : null}
    </div>
  );
};

// ---- a big word that slams in on its beat ----
const BigWord: React.FC<{ at: number; out: number; children: React.ReactNode; color?: string; top?: number; size?: number }> = ({ at, out, children, color = INK, top = 820, size = 150 }) => {
  const f = useCurrentFrame();
  if (f < at - 2 || f > out) return null;
  const k = r01(f, at - 2, at + 5, Easing.out(Easing.cubic));
  const o = 1 - r01(f, out - 6, out);
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, textAlign: "center", opacity: k * o, transform: `scale(${1.7 - 0.7 * k + 0.03 * Math.max(0, f - at - 5) / 30})`, filter: `blur(${(1 - k) * 14}px)` }}>
      <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: size, letterSpacing: -3, color, textShadow: `-5px 0 0 ${TT_CYAN}, 5px 0 0 ${TT_RED}, 0 0 50px ${color}77, 0 10px 40px rgba(0,0,0,.8)` }}>{children}</span>
    </div>
  );
};

// ---- show children only between two timeline frames, fading out at the end ----
const Win: React.FC<{ a: number; b: number; children: React.ReactNode }> = ({ a, b, children }) => {
  const f = useCurrentFrame();
  if (f < a || f > b) return null;
  return <AbsoluteFill style={{ opacity: 1 - r01(f, b - 8, b) }}>{children}</AbsoluteFill>;
};

// ---- the hit layer: punch-zoom and shake around everything but the captions ----
const Hit: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const f = useCurrentFrame();
  const h = hitAt(f);
  return (
    <AbsoluteFill style={{ transform: `translate(${h.x}px, ${h.y}px) scale(${1 + h.z})`, filter: h.flash > 0.04 ? `url(#ttsplit${Math.round(h.flash * 10)})` : undefined }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        {h.flash > 0.04 ? (
          <filter id={`ttsplit${Math.round(h.flash * 10)}`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
            <feOffset in="r" dx={Math.round(h.flash * 10) * 2.4} dy="0" result="ro" />
            <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="gb" />
            <feOffset in="gb" dx={-Math.round(h.flash * 10) * 2.4} dy="0" result="gbo" />
            <feBlend in="ro" in2="gbo" mode="screen" />
          </filter>
        ) : null}
      </svg>
      {children}
      {h.flash > 0.01 ? <AbsoluteFill style={{ background: h.col, opacity: 0.18 * h.flash, mixBlendMode: "screen" }} /> : null}
    </AbsoluteFill>
  );
};

// ---- illustrated data ----
// nightly readings: a calm band (his normal) with small night-to-night wobble; the bad day sits outside it
const NIGHTS = [0.53, 0.44, 0.57, 0.49, 0.42, 0.55, 0.47, 0.58, 0.5, 0.43, 0.56, 0.51, 0.45, 0.54];
const BandChart: React.FC<{ from: number; x: number; y: number; w: number; h: number; n?: number; band?: number; today?: number | null; todayAt?: number; title: string; color?: string; note?: string }> = ({ from, x, y, w, h, n = NIGHTS.length, band = 0, today = null, todayAt = 0, title, color = TEAL, note }) => {
  const f = useCurrentFrame();
  const t = r01(f, from, from + 16);
  const step = w / (NIGHTS.length + 1);
  const py = (v: number) => h * (1 - v);
  const bt = r01(f, band, band + 24);
  const tt = today === null ? 0 : r01(f, todayAt, todayAt + 14, Easing.out(Easing.back(2)));
  return (
    <Glass x={x} y={y} w={w + 76} t={t} color={today !== null && tt > 0 ? RED : color}>
      <Label>{title}</Label>
      <svg width={w} height={h + 20} style={{ marginTop: 18, overflow: "visible" }}>
        {[0.25, 0.5, 0.75].map((g) => <line key={g} x1={0} x2={w} y1={py(g)} y2={py(g)} stroke="#ffffff10" strokeWidth={1.5} />)}
        {band ? (
          <rect x={0} y={py(0.6)} width={w * bt} height={py(0.4) - py(0.6)} rx={14} fill={`${color}1E`} stroke={`${color}66`} strokeWidth={1.5} strokeDasharray="6 8" />
        ) : null}
        {band && bt > 0.5 ? <text x={12} y={py(0.6) - 12} fill={color} opacity={(bt - 0.5) * 2} style={{ fontFamily: MONO, fontSize: 20, letterSpacing: 3 }}>HIS NORMAL</text> : null}
        {NIGHTS.slice(0, n).map((v, i) => {
          const a = r01(f, from + 8 + i * 4, from + 18 + i * 4, Easing.out(Easing.back(2.5)));
          return a > 0 ? <circle key={i} cx={step * (i + 1)} cy={py(v)} r={9 * a} fill={INK} style={{ filter: `drop-shadow(0 0 8px ${color})` }} /> : null;
        })}
        {today !== null && tt > 0 ? (
          <g>
            <circle cx={w - 4} cy={py(today)} r={13 * tt} fill={RED} style={{ filter: `drop-shadow(0 0 14px ${RED})` }} />
            <circle cx={w - 4} cy={py(today)} r={13 + 26 * ((f - todayAt) % 30) / 30} fill="none" stroke={RED} strokeWidth={2} opacity={1 - ((f - todayAt) % 30) / 30} />
            <text x={w - 34} y={py(today) + 8} textAnchor="end" fill={RED} style={{ fontFamily: MONO, fontSize: 22, fontWeight: 700, letterSpacing: 3 }}>TODAY</text>
          </g>
        ) : null}
      </svg>
      {note ? <div style={{ marginTop: 10, fontFamily: MONO, fontSize: 17, letterSpacing: 2, color: "#6F7C8C" }}>{note}</div> : null}
    </Glass>
  );
};

// four calibration nights
const Calib: React.FC<{ from: number; at: number }> = ({ from, at }) => {
  const f = useCurrentFrame();
  const t = r01(f, from, from + 14);
  return (
    <Glass x={110} y={1180} w={860} t={t}>
      <Label>Calibrating · first 4 Recoveries</Label>
      <div style={{ display: "flex", gap: 22, marginTop: 26 }}>
        {[0, 1, 2, 3].map((i) => {
          const a = r01(f, at + i * 9, at + i * 9 + 10);
          return (
            <div key={i} style={{ flex: 1, height: 120, borderRadius: 22, border: `2px solid ${a > 0.5 ? TEAL : "#ffffff22"}`, background: `rgba(63,224,207,${0.16 * a})`, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 8, boxShadow: a > 0.5 ? `0 0 26px ${TEAL}40` : undefined }}>
              <svg width={34} height={34} viewBox="0 0 24 24" style={{ opacity: 0.35 + 0.65 * a }}><path d="M20 15.5A8.5 8.5 0 0 1 8.5 4a8.5 8.5 0 1 0 11.5 11.5z" fill={a > 0.5 ? TEAL : COOL} /></svg>
              <div style={{ fontFamily: MONO, fontSize: 20, color: a > 0.5 ? INK : "#6F7C8C", letterSpacing: 3 }}>NIGHT {i + 1}</div>
            </div>
          );
        })}
      </div>
    </Glass>
  );
};

// a pulse trace drawn live across the panel (illustration)
const pulse = (x: number) => {
  const p = x % 1;
  return Math.exp(-((p - 0.18) ** 2) / 0.0016) * 1.0 + Math.exp(-((p - 0.34) ** 2) / 0.004) * 0.32 - 0.06;
};
const Trace: React.FC<{ from: number; color?: string; y?: number }> = ({ from, color = TEAL, y = 1180 }) => {
  const f = useCurrentFrame();
  const t = r01(f, from, from + 14);
  const W = 860;
  const l = f - from;
  const head = Math.min(1, l / 70);
  const pts: string[] = [];
  for (let i = 0; i <= 200 * head; i++) {
    const x = i / 200;
    const beat = x * 3.4 + l * 0.012;
    pts.push(`${(x * W).toFixed(1)},${(110 - pulse(beat) * 80 + Math.sin(beat * 0.7) * 4).toFixed(1)}`);
  }
  const last = pts[pts.length - 1]?.split(",").map(Number) ?? [0, 110];
  const hrv = r01(f, from + 30, from + 44);
  const rhr = r01(f, from + 50, from + 64);
  return (
    <Glass x={110 - 38} y={y} w={W + 76} t={t}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Label>Optical sensor · each peak = a beat</Label>
        <svg width={30} height={30} viewBox="0 0 24 24"><path d="M20 15.5A8.5 8.5 0 0 1 8.5 4a8.5 8.5 0 1 0 11.5 11.5z" fill={COOL} /></svg>
      </div>
      <svg width={W} height={170} style={{ marginTop: 14, overflow: "visible" }}>
        <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth={4} strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 10px ${color})` }} />
        <circle cx={last[0]} cy={last[1]} r={8} fill={INK} style={{ filter: `drop-shadow(0 0 10px ${color})` }} />
      </svg>
      <div style={{ display: "flex", gap: 22, marginTop: 8 }}>
        {[["Heart rate variability", "HRV", hrv], ["Resting heart rate", "RHR", rhr]].map(([a, b, k]) => (
          <div key={b as string} style={{ flex: 1, opacity: k as number, transform: `translateY(${(1 - (k as number)) * 16}px)`, padding: "18px 22px", borderRadius: 20, background: "rgba(255,255,255,.04)", border: "1.5px solid #ffffff18" }}>
            <div style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: 40, color: INK }}>{b}</div>
            <div style={{ fontFamily: MONO, fontSize: 17, letterSpacing: 2, color: COOL, marginTop: 4 }}>{a as string}</div>
          </div>
        ))}
      </div>
    </Glass>
  );
};

// the Recovery ring sweeping its 0-100% scale
const Ring: React.FC<{ from: number; color?: string; fill?: number; label?: string; y?: number }> = ({ from, color = TEAL, fill = 1, label = "Recovery", y = 980 }) => {
  const f = useCurrentFrame();
  const t = r01(f, from, from + 14);
  if (t <= 0) return null;
  const R = 190;
  const C = 2 * Math.PI * R;
  // sweep the whole 0-100% scale, then settle on an example reading
  const sweep = r01(f, from + 8, from + 56, Easing.inOut(Easing.cubic));
  const k = fill < 1 ? sweep * fill : sweep - (sweep - 0.74) * r01(f, from + 62, from + 90, Easing.inOut(Easing.cubic));
  return (
    <div style={{ position: "absolute", left: 540 - 260, top: y, width: 520, height: 520, opacity: t, transform: `scale(${0.9 + 0.1 * t})` }}>
      <svg width={520} height={520} style={{ overflow: "visible" }}>
        <circle cx={260} cy={260} r={R + 48} fill="rgba(10,11,13,.82)" stroke="#ffffff14" strokeWidth={1.5} />
        <circle cx={260} cy={260} r={R} fill="none" stroke="#ffffff14" strokeWidth={26} />
        <circle cx={260} cy={260} r={R} fill="none" stroke={color} strokeWidth={26} strokeLinecap="round" strokeDasharray={`${C * k} ${C}`} transform="rotate(-90 260 260)" style={{ filter: `drop-shadow(0 0 16px ${color})` }} />
        {[0, 25, 50, 75].map((p) => {
          const a = (p / 100) * 2 * Math.PI - Math.PI / 2;
          return <line key={p} x1={260 + Math.cos(a) * (R - 24)} y1={260 + Math.sin(a) * (R - 24)} x2={260 + Math.cos(a) * (R - 34)} y2={260 + Math.sin(a) * (R - 34)} stroke="#ffffff40" strokeWidth={3} />;
        })}
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: 104, color: INK, lineHeight: 1 }}>{Math.round(k * 100)}<span style={{ fontSize: 54, color: COOL }}>%</span></div>
        <div style={{ marginTop: 10 }}><Label color={color}>{label}</Label></div>
      </div>
    </div>
  );
};

// Stress Monitor's 0-3 scale, with the reading climbing
const Gauge: React.FC<{ from: number; climb: number; to3: number }> = ({ from, climb, to3 }) => {
  const f = useCurrentFrame();
  const t = r01(f, from, from + 14);
  const v = 0.6 + 2.4 * r01(f, climb, to3, Easing.inOut(Easing.cubic)) + 0.04 * Math.sin(f * 0.4);
  const W = 860;
  const col = v > 2 ? RED : v > 1.2 ? COOL : TEAL;
  return (
    <Glass x={72} y={1250} w={W + 76} t={t} color={col}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <Label>Stress Monitor</Label>
        <div style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: 76, color: col, lineHeight: 1 }}>{v.toFixed(1)}</div>
      </div>
      <div style={{ position: "relative", height: 34, marginTop: 26, borderRadius: 17, background: "linear-gradient(90deg, #3FE0CF33, #9FB3C833 45%, #FF3B3644)", border: "1.5px solid #ffffff1c" }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${(Math.min(3, v) / 3) * 100}%`, borderRadius: 17, background: `linear-gradient(90deg, ${TEAL}, ${COOL} 55%, ${RED})`, boxShadow: `0 0 26px ${col}88` }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14, fontFamily: MONO, fontSize: 22, color: COOL, letterSpacing: 2 }}>
        <span>0 · LOW</span><span>1</span><span>2</span><span style={{ color: RED }}>3 · PEAK</span>
      </div>
      <div style={{ display: "flex", gap: 28, marginTop: 24, fontFamily: MONO, fontSize: 24, letterSpacing: 2 }}>
        <span style={{ color: INK, opacity: r01(f, climb, climb + 10) }}>HEART RATE <span style={{ color: RED }}>▲</span></span>
        <span style={{ color: INK, opacity: r01(f, climb + 14, climb + 24) }}>HRV <span style={{ color: RED }}>▼</span></span>
      </div>
    </Glass>
  );
};

// what Stress Monitor checks against: a 14-day HRV baseline, typical RHR, and motion
const StressInputs: React.FC<{ from: number; base14: number; rhr: number; move: number }> = ({ from, base14, rhr, move }) => {
  const f = useCurrentFrame();
  const t = r01(f, from, from + 14);
  const rows: [string, string, number, string][] = [
    ["Heart rate + HRV", "right now", r01(f, from + 6, from + 18), INK],
    ["HRV baseline", "last 14 days", r01(f, base14, base14 + 12), TEAL],
    ["Resting heart rate", "his usual", r01(f, rhr, rhr + 12), TEAL],
    ["Movement", "a run isn't stress", r01(f, move, move + 12), COOL],
  ];
  return (
    <Glass x={110} y={1120} w={860} t={t}>
      <Label>Stress Monitor · through the day</Label>
      <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 14 }}>
        {rows.map(([a, b, k, c], i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 24px", borderRadius: 18, background: "rgba(255,255,255,.035)", border: `1.5px solid ${k > 0.5 ? c + "55" : "#ffffff12"}`, opacity: 0.25 + 0.75 * k, transform: `translateX(${(1 - k) * -30}px)` }}>
            <span style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: 36, color: INK }}>{i === 0 ? a : <><span style={{ color: COOL, marginRight: 14 }}>vs</span>{a}</>}</span>
            <span style={{ fontFamily: MONO, fontSize: 20, letterSpacing: 2, color: c }}>{b.toUpperCase()}</span>
          </div>
        ))}
      </div>
    </Glass>
  );
};

// Health Monitor style card: four metrics, resting heart rate outside his range
const HealthCard: React.FC<{ from: number; flag: number }> = ({ from, flag }) => {
  const f = useCurrentFrame();
  const t = r01(f, from, from + 14);
  const k = r01(f, flag, flag + 12, Easing.out(Easing.back(2.2)));
  const rows = ["Resting heart rate", "Heart rate variability", "Respiratory rate", "Skin temperature"];
  return (
    <Glass x={110} y={1080} w={860} t={t} color={k > 0.3 ? RED : TEAL}>
      <Label>Health Monitor · this morning</Label>
      <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 12 }}>
        {rows.map((r, i) => {
          const bad = i === 0;
          const a = r01(f, from + 6 + i * 5, from + 16 + i * 5);
          return (
            <div key={r} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 22px", borderRadius: 18, opacity: a, background: bad && k > 0 ? `rgba(255,59,54,${0.12 * k})` : "rgba(255,255,255,.035)", border: `1.5px solid ${bad && k > 0.3 ? RED + "88" : "#ffffff14"}` }}>
              <span style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: 34, color: INK }}>{r}</span>
              {bad && k > 0 ? (
                <span style={{ width: 52, height: 52, borderRadius: 26, background: RED, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${k})`, boxShadow: `0 0 24px ${RED}` }}>
                  <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 36, color: "#fff" }}>!</span>
                </span>
              ) : (
                <svg width={44} height={44} viewBox="0 0 24 24"><circle cx={12} cy={12} r={11} fill="none" stroke={TEAL} strokeWidth={1.6} /><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke={TEAL} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" /></svg>
              )}
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 16, fontFamily: MONO, fontSize: 19, letterSpacing: 2, color: k > 0.3 ? RED : COOL, opacity: k }}>OUTSIDE HIS TYPICAL RANGE</div>
    </Glass>
  );
};

// ---- captions: word for word, top-left; key words framed ----
const FLAT = Object.values(VO_WORDS as Record<string, [string, number][]>).flat().map(([w, at]) => ({ w, at }));
const KEYS: [string, string, number][] = [
  ["hook", "stress", 0], ["hook", "high", 0], ["hook", "normal", 0],
  ["calib", "4", 0], ["calib", "recoveries", 0],
  ["night", "heart", 0], ["night", "rate", 0], ["night", "variability", 0], ["night", "resting", 0], ["night", "heart", 1], ["night", "rate", 1],
  ["base", "baseline", 0], ["base", "recovery", 0], ["base", "scores", 0],
  ["stress", "stress", 0], ["stress", "monitor", 0], ["stress", "14", 0], ["stress", "days", 0], ["stress", "movement", 0],
  ["climb", "3", 0],
  ["red", "red", 0], ["red", "exclamation", 0], ["red", "mark", 0], ["red", "typical", 0], ["red", "range", 0],
  ["close", "learned", 0], ["close", "him", 0], ["close", "first", 0],
];
const KEY_AT = new Set(KEYS.map(([s, w, n]) => wf(s, w, n)));
const RED_AT = new Set([wf("red", "red"), wf("red", "exclamation"), wf("red", "mark"), wf("hook", "high"), wf("climb", "3")]);

const Captions: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= OUTRO[0] - 2) return null;
  let ci = -1;
  for (let i = 0; i < VO_CHUNKS.length; i++) if (VO_CHUNKS[i].from - 3 <= f) ci = i;
  if (ci < 0) return null;
  const ch = VO_CHUNKS[ci];
  const next = VO_CHUNKS[ci + 1];
  if (f > ch.to + 26 && (!next || f < next.from - 3)) return null;
  const start = FLAT.findIndex((x) => x.at >= ch.from - 1);
  const words = ch.words.map((w, i) => FLAT[start + i] ?? { w, at: ch.from });
  const groups: { ws: typeof words; key: boolean }[] = [];
  for (const w of words) {
    const key = KEY_AT.has(w.at);
    const g = groups[groups.length - 1];
    if (g && g.key === key && key) g.ws.push(w);
    else groups.push({ ws: [w], key });
  }
  return (
    <div style={{ position: "absolute", top: 170, left: 64, right: 56, fontFamily: DISPLAY, fontWeight: 700, fontSize: 72, lineHeight: 1.14, letterSpacing: -1.5, color: "#fff", textShadow: "0 4px 26px rgba(0,0,0,.8)" }}>
      {groups.map((g, gi) => {
        const col = g.ws.some((w) => RED_AT.has(w.at)) ? RED : TT_CYAN;
        const b = r01(f, g.ws[0].at + 2, g.ws[0].at + 10);
        return (
          <span key={gi} style={{ position: "relative", display: "inline", padding: g.key ? "0 8px" : 0, marginRight: g.key ? 6 : 0 }}>
            {g.key ? (
              <>
                <span style={{ position: "absolute", left: -4, top: 4, width: 18, height: 18, borderLeft: `5px solid ${col}`, borderTop: `5px solid ${col}`, opacity: b }} />
                <span style={{ position: "absolute", right: -4, bottom: -2, width: 18, height: 18, borderRight: `5px solid ${col}`, borderBottom: `5px solid ${col}`, opacity: b }} />
              </>
            ) : null}
            {g.ws.map((w, i) => {
              const t = r01(f, w.at - 2, w.at + 5);
              return (
                <span key={i} style={{ display: "inline-block", marginRight: i < g.ws.length - 1 || !g.key ? 17 : 0, opacity: t, transform: `translateY(${(1 - t) * 22}px) scale(${0.94 + 0.06 * t})`, color: g.key ? col : "#fff" }}>
                  {w.w}
                </span>
              );
            })}
          </span>
        );
      })}
    </div>
  );
};

// ---- finish: grain + vignette ----
const Finish: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,.55) 100%)", pointerEvents: "none" }} />
      <AbsoluteFill style={{ opacity: 0.06, mixBlendMode: "overlay", backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' seed='" + (f % 9) + "'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")" }} />
    </>
  );
};

// the last calm shot keeps drifting under the closing card and dims away behind it
const OutroBg: React.FC = () => {
  const l = useCurrentFrame();
  return <AbsoluteFill style={{ background: "#0B0C0E", opacity: interpolate(l, [0, 40], [0.35, 0.92], CL) }} />;
};

const SFX: [string, number, number][] = [
  ...SHOTS.slice(1).map(([, at], i) => ["whoosh", at - 4, i % 2 ? 0.28 : 0.38] as [string, number, number]),
  ...HITS.map(([at, k]) => ["boom", at - 1, 0.16 * k] as [string, number, number]),
  ["notify", wf("red", "exclamation") - 2, 0.35],
  ["tick", wf("calib", "4"), 0.3],
];

const DIM: Record<string, number> = { calm: 0.08, tunnel: 0.1, orbit: 0.05, whip: 0.08, swarm: 0.1 };

export const WhoopEpisode: React.FC<{ handle: string }> = ({ handle }) => (
  <AbsoluteFill style={{ background: "#0B0C0E" }}>
    <Hit>
      {SHOTS.map(([src, from, start], i) => (
        <Clip key={i} src={`whoop_${src}`} from={from} to={SHOT_END(i)} start={start} push={i % 2 ? [1.12, 1.0] : [1.0, 1.12]} dir={i % 2 ? -1 : 1} whip={i > 0} dim={i === 1 || i === 0 ? 0 : DIM[src] ?? 0.1} />
      ))}
      <ColourWash />
      {/* hook */}
      <CenterLine at={HIGH - 4} out={CUT_IN("tunnel") + 4} color={INK} sub="Adam · today">Stress: high</CenterLine>
      <Sequence from={CUT_IN("tunnel")} durationInFrames={S.calib - CUT_IN("tunnel")}>
        <BandChart from={6} x={72} y={1120} w={860} h={300} band={30} title="Learning his normal" note="EACH DOT = ONE NIGHT · ILLUSTRATION" />
      </Sequence>
      <Win a={S.calib - 4} b={S.night - 2}><Calib from={S.calib - 4} at={wf("calib", "first")} /></Win>
      {/* nights */}
      <BigWord at={wf("night", "sleeps")} out={wf("night", "heart") - 4} top={860} size={120} color={COOL}>Asleep</BigWord>
      <BigWord at={wf("night", "variability")} out={wf("night", "resting") - 1} color={TEAL} size={140}>HRV</BigWord>
      <BigWord at={wf("night", "resting")} out={S.light - 6} color={TEAL} size={140}>RHR</BigWord>
      {/* how the strap sees a heartbeat: light in, blood absorbs some, the sensors read what comes back */}
      <BigWord at={wf("light", "light")} out={wf("light", "3") - 2} color="#3DFF8A" size={150}>Light</BigWord>
      <BigWord at={wf("light", "3")} out={wf("light", "heartbeat") - 4} color="#3DFF8A" size={96} top={1380}>3 green LEDs</BigWord>
      <BigWord at={wf("light", "heartbeat")} out={wf("light", "soaks") - 2} color={RED} size={110} top={1380}>Pulse of blood</BigWord>
      <BigWord at={wf("light", "soaks")} out={wf("light", "sensors") - 4} color={INK} size={84} top={1380}>Blood absorbs light</BigWord>
      <Win a={wf("light", "sensors") - 6} b={S.base - 2}><Trace from={wf("light", "sensors") - 6} y={1180} /></Win>
      <BigWord at={wf("light", "gaps")} out={S.base - 6} color={TEAL} size={76} top={880}>Gaps between beats = HRV</BigWord>
      {/* baseline + Recovery */}
      <Sequence from={S.base - 6} durationInFrames={wf("base", "every") - S.base + 4}>
        <BandChart from={6} x={72} y={1120} w={860} h={300} band={14} title="His baseline" note="ILLUSTRATION" />
      </Sequence>
      <Sequence from={wf("base", "every") - 2} durationInFrames={S.move - wf("base", "every") + 2}>
        <Ring from={0} y={1040} label="Recovery · example" />
      </Sequence>
      {/* the move */}
      <BigWord at={wf("move", "moves") - 2} out={wf("move", "late") - 2} color={INK}>Moving week</BigWord>
      <BigWord at={wf("move", "late")} out={wf("move", "deadline") - 1} color={RED} size={130}>Late nights</BigWord>
      <BigWord at={wf("move", "deadline")} out={wf("move", "inbox") - 1} color={RED} size={130}>Deadline</BigWord>
      <BigWord at={wf("move", "inbox")} out={S.stress - 4} color={RED} size={130}>Inbox</BigWord>
      {/* Stress Monitor */}
      <Win a={S.stress - 2} b={S.climb - 2}><StressInputs from={S.stress - 2} base14={wf("stress", "14") - 8} rhr={wf("stress", "usual") - 4} move={wf("stress", "movement") - 4} /></Win>
      {/* the climb */}
      <Win a={S.climb - 2} b={S.red - 2}><Gauge from={S.climb - 2} climb={wf("climb", "creeps") - 4} to3={THREE} /></Win>
      {/* next morning */}
      <Sequence from={S.red - 6} durationInFrames={wf("red", "health") - S.red + 2}>
        <Ring from={2} color={RED} fill={0.22} label="Recovery · red" y={1040} />
      </Sequence>
      <Sequence from={wf("red", "health") - 4} durationInFrames={S.close - wf("red", "health") + 6}>
        <HealthCard from={0} flag={wf("red", "exclamation") - wf("red", "health")} />
      </Sequence>
      {/* close */}
      <Sequence from={S.close - 6} durationInFrames={OUTRO[0] - S.close + 12}>
        <BandChart from={4} x={72} y={1120} w={860} h={300} band={8} today={0.86} todayAt={wf("close", "today") - S.close + 6} title="Resting heart rate vs his normal" note="ILLUSTRATION" />
      </Sequence>
    </Hit>
    <Sequence from={OUTRO[0]} durationInFrames={OUTRO[1] - OUTRO[0]} name="outro">
      <OutroBg />
      <AbsoluteFill>
        <PaletteContext.Provider value={{ ...PALETTES.midnight, danger: TEAL }}>
          <CaseClosed
            accent={TEAL}
            label="THE FINAL CASE FILE"
            next={<>Thanks for following <span style={{ color: TEAL }}>Case Files</span></>}
            disclaimer="Not affiliated with or endorsed by WHOOP, Inc. WHOOP, Recovery, Stress Monitor and Health Monitor are WHOOP's names, used only to describe its features. 3D objects, charts and readings are original illustrations, not real data. Not medical advice."
          />
        </PaletteContext.Provider>
      </AbsoluteFill>
    </Sequence>
    <Sequence from={TEASER[0]} durationInFrames={TEASER_FRAMES} name="next series: Terraform Deep Dive">
      <TerraformTeaser />
      <Sequence from={0} durationInFrames={40}><Audio src={staticFile("audio/glitch.wav")} volume={0.4} /></Sequence>
      <Sequence from={34} durationInFrames={20}><Audio src={staticFile("audio/glitch.wav")} volume={0.22} /></Sequence>
    </Sequence>
    <Sequence from={FOLLOW[0]} durationInFrames={FOLLOW[1] - FOLLOW[0]} name="follow">
      <FollowCard handle={handle} />
    </Sequence>
    <Finish />
    <Captions />
    {SFX.map(([name, at, vol], i) => (
      <Sequence key={i} from={Math.max(0, Math.round(at))} durationInFrames={60}>
        <Audio src={staticFile(`audio/${name}.wav`)} volume={vol} />
      </Sequence>
    ))}
    <Audio name="Music bed" src={staticFile("audio/music.wav")} loop volume={(fr) => interpolate(fr, [0, 8, VO_END, VO_END + 20, WHOOP_FRAMES - 40, WHOOP_FRAMES], [0, 0.32, 0.32, 0.38, 0.38, 0], CL)} />
  </AbsoluteFill>
);
