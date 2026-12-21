// WhatsApp ticks: what one grey tick, two grey ticks and two blue ticks actually mean.
// Style: first-person phone shots (photoreal plates, live WhatsApp-style screens warped onto the glass, handheld
// drift) cut with a moving 3D server hall (Blender EEVEE, ~/Downloads/ticks-preview/wa_hall.py on the Mac) carrying
// diagram overlays that track the hero rack. Captions: bold, top-left, word by word, key words boxed.
//
// Facts (script: docs/whatsapp-ticks-script.md):
// - Tick meanings (1 grey = sent to WhatsApp's server, 2 grey = delivered to the phone, 2 blue = read): WhatsApp Help
//   Center, "About check marks".
// - Undelivered messages kept encrypted on WhatsApp's servers for up to 30 days, deleted once delivered: WhatsApp
//   Privacy Policy, "Undelivered Messages" (quoted on screen).
// - End-to-end encryption by default since April 2016, built on the Signal Protocol: WhatsApp blog (5 April 2016) and
//   WhatsApp Encryption Overview (technical white paper).
// - Message IDs and dropping repeats: standard idempotent-delivery practice, shown as an illustration; the ID on screen
//   is an example, not a real WhatsApp ID format.
// - Groups: the 2nd grey tick appears once every member has the message, blue once every member has read it; Message
//   info lists who has it and who has read it: WhatsApp Help Center, "About check marks".
// Logo: official WhatsApp logo (Wikimedia Commons), nominative use; disclaimer on the closing card.
// Car pictures (BMW M4, G82): one original cel-shaded illustration made for this episode with vidIQ image generation
//   (not traced from any reference artwork), cropped into the full car, grille and wheel. The BMW roundel appears only
//   as it is on the real car. Not affiliated with BMW (closing card).
// Landing map: OpenStreetMap tiles (© OpenStreetMap contributors, ODbL), credited on screen; Heathrow runway 27L
//   position measured from that map data.
// Phone plates: vidIQ image generation (green screens, the showroom plate has no logos); server and phones: Blender.
import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CaseClosed } from "../../components/CaseClosed";
import { FollowCard } from "../../components/FollowCard";
import { BRAND } from "../../brand";
import { PaletteContext, PALETTES } from "../../palettes";
import { ChatScreen, ControlCentre, InfoScreen, LockScreen, Note, PhotoViewer, Rich, StatusBar, TickGlyph, matrix3d, Pt, Quad, quadAspect, UI_SANS, Warp, Bubble, CAR, CAR_PHOTOS, KB_H } from "./waui";
import { BigTick, Burst, CodeRain, DrawTick, LensStreak, LightLeak, Ripples, rnd, Tunnel } from "./fx";
import { VO_CHUNKS, VO_END, VO_START, VO_WORDS } from "./vo";
import HALL_APPROACH from "./hall_approach.json";
import HALL_ORBIT from "./hall_orbit.json";
import HALL_TOP from "./hall_top.json";
import HALL_BAYS from "./hall_bays.json";
import MAP from "./map.json";

const GREEN = "#3DDC84";
const BLUE = "#53BDEB";
const GREY = "#A9B4BC";
const SANS = UI_SANS;
const MONO = "PlexMono, 'JetBrains Mono', monospace";
const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const EASE = Easing.bezier(0.22, 1, 0.36, 1);
const INOUT = Easing.inOut(Easing.cubic);
const r01 = (f: number, a: number, b: number, e = EASE) => interpolate(f, [a, b], [0, 1], { ...CL, easing: e });

// ---- timing ----
type Sec = keyof typeof VO_WORDS;
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9:'-]/g, "").replace(/:$/, "");
const wf = (sec: Sec | string, word: string, nth = 0) => {
  const hits = (VO_WORDS as Record<string, [string, number][]>)[sec].filter(([w]) => norm(w) === norm(word));
  if (!hits[nth]) throw new Error(`no word ${word}#${nth} in ${sec}`);
  return hits[nth][1];
};
const S = VO_START as Record<string, number>;
const OUTRO: [number, number] = [VO_END, VO_END + 125];
const FOLLOW: [number, number] = [OUTRO[1] - 10, OUTRO[1] + 95];
export const WA_FRAMES = FOLLOW[1];

// ---- geometry ----
const Q = {
  night: [[326.3, 579.6], [753.6, 572.0], [762.2, 1485.7], [328.2, 1490.4]] as Quad,
  bed: [[373.4, 704.8], [691.5, 697.2], [701.1, 1375.6], [370.5, 1377.5]] as Quad,
  morning: [[338.8, 693.4], [732.6, 685.8], [738.3, 1550.1], [347.4, 1558.6]] as Quad,
  dealer: [[325, 496], [758.5, 496], [764.5, 1404.5], [325, 1404.5]] as Quad,
};
const PHONE = {
  adam: { img: "whatsapp/phone_adam_clean.png", w: 615, h: 1215, q: [[32.7, 12.7], [556.4, 29.8], [605.2, 1160.7], [73.0, 1203.9]] as Quad },
  sis: { img: "whatsapp/phone_sis.png", w: 611, h: 1215, q: [[58.6, 29.8], [582.3, 12.7], [542.0, 1203.9], [9.8, 1160.7]] as Quad },
};
// map a point on the 1080-wide screen into the frame
const homog = (w: number, h: number, q: Quad) => {
  const m = matrix3d(w, h, q).replace("matrix3d(", "").replace(")", "").split(",").map(Number);
  return (x: number, y: number): Pt => {
    const X = m[0] * x + m[4] * y + m[12];
    const Y = m[1] * x + m[5] * y + m[13];
    const W = m[3] * x + m[7] * y + m[15];
    return [X / W, Y / W];
  };
};
const screenH = (q: Quad) => Math.round(1080 * quadAspect(q));

// ---- hall shots ----
type Hall = Record<string, Pt[]>;
const HALLS: Record<string, { src: string; a: Hall }> = {
  approach: { src: "whatsapp/hall_approach.mp4", a: HALL_APPROACH as unknown as Hall },
  orbit: { src: "whatsapp/hall_orbit.mp4", a: HALL_ORBIT as unknown as Hall },
  top: { src: "whatsapp/hall_top.mp4", a: HALL_TOP as unknown as Hall },
  bays: { src: "whatsapp/hall_bays.mp4", a: HALL_BAYS as unknown as Hall },
};
const anchor = (hall: string, key: string, srcFrame: number): Pt => {
  const arr = HALLS[hall].a[key];
  const i = Math.max(0, Math.min(arr.length - 1, Math.floor(srcFrame)));
  const j = Math.min(arr.length - 1, i + 1);
  const t = srcFrame - Math.floor(srcFrame);
  return [arr[i][0] * (1 - t) + arr[j][0] * t, arr[i][1] * (1 - t) + arr[j][1] * t];
};

// ---- camera: handheld drift + keyed zooms that keep a chosen point centred ----
type Z = [number, number, number, number]; // frame, scale, focus x, focus y
const camAt = (f: number, keys: Z[]) => {
  if (f <= keys[0][0]) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    if (f <= keys[i][0]) {
      const a = keys[i - 1];
      const b = keys[i];
      const t = INOUT((f - a[0]) / (b[0] - a[0]));
      return [f, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t] as Z;
    }
  }
  return keys[keys.length - 1];
};
const shake = (f: number, amp = 1) => ({
  x: amp * (5 * Math.sin(f * 0.071 + 1) + 3 * Math.sin(f * 0.163 + 2.3) + 1.4 * Math.sin(f * 0.37 + 0.4)),
  y: amp * (4 * Math.sin(f * 0.083 + 0.2) + 2.6 * Math.sin(f * 0.191 + 1.1) + 1.2 * Math.sin(f * 0.41 + 2.9)),
  r: amp * (0.22 * Math.sin(f * 0.053 + 0.7) + 0.1 * Math.sin(f * 0.23)),
});
type Map = (p: Pt) => Pt;
const Camera: React.FC<{ keys: Z[]; amp?: number; children: React.ReactNode; blur?: number; over?: (m: Map) => React.ReactNode; buzz?: number }> = ({ keys, amp = 1, children, blur = 0, over, buzz = -999 }) => {
  const f = useCurrentFrame();
  const z = camAt(f, keys);
  const s = Math.max(z[1], 1.035);
  const mg = 18 / s;
  const cx = Math.max(540 / s + mg, Math.min(1080 - 540 / s - mg, z[2]));
  const cy = Math.max(960 / s + mg, Math.min(1920 - 960 / s - mg, z[3]));
  const k = { ...shake(f, amp) };
  const bz = f - buzz;
  if (bz >= 0 && bz < 14) {
    const d = 1 - bz / 14;
    k.x += Math.sin(f * 2.9) * 9 * d;
    k.y += Math.cos(f * 3.7) * 5 * d;
    k.r += Math.sin(f * 3.3) * 0.6 * d;
  }
  const a = (k.r * Math.PI) / 180;
  const m: Map = (p) => {
    const dx = (p[0] - cx) * s;
    const dy = (p[1] - cy) * s;
    return [540 + k.x + dx * Math.cos(a) - dy * Math.sin(a), 960 + k.y + dx * Math.sin(a) + dy * Math.cos(a)];
  };
  return (
    <>
      <AbsoluteFill style={{ transformOrigin: "0 0", transform: `translate(${540 + k.x}px, ${960 + k.y}px) rotate(${k.r}deg) scale(${s}) translate(${-cx}px, ${-cy}px)`, filter: blur ? `blur(${blur}px)` : undefined }}>
        {children}
      </AbsoluteFill>
      {over ? over(m) : null}
    </>
  );
};

// ---- small pieces ----
const Fonts: React.FC = () => (
  <style>{`
    @font-face { font-family: PlexMono; font-weight: 700; src: url(${staticFile("fonts/PlexMono-Bold.woff2")}) format("woff2"); }
    @font-face { font-family: PlexMono; font-weight: 500; src: url(${staticFile("fonts/PlexMono-Medium.woff2")}) format("woff2"); }
  `}</style>
);

const Chip: React.FC<{ x: number; y: number; t: number; title: React.ReactNode; sub?: string; color?: string; logo?: boolean; anchorRight?: boolean; big?: boolean }> = ({ x, y, t, title, sub, color = GREEN, logo, anchorRight, big }) =>
  t <= 0 ? null : (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(${anchorRight ? "-100%" : "0"}, -50%) scale(${0.82 + 0.18 * t})`, transformOrigin: anchorRight ? "right center" : "left center", opacity: Math.min(1, t * 1.4), display: "flex", alignItems: "center", gap: 14, padding: logo ? "10px 20px 10px 12px" : "12px 18px", borderRadius: 14, background: "rgba(8,13,18,.88)", border: `1.5px solid ${color}A0`, boxShadow: `0 0 28px ${color}38`, fontFamily: MONO, whiteSpace: "nowrap" }}>
      {logo ? <Img src={staticFile("whatsapp/whatsapp.svg")} style={{ width: 50, height: 50 }} /> : null}
      <div>
        <div style={{ color: "#fff", fontSize: big ? 30 : 26, fontWeight: 700, letterSpacing: 2 }}>{title}</div>
        {sub ? <div style={{ color: "#9FB3C4", fontSize: 21, fontWeight: 500, letterSpacing: 1, marginTop: 3 }}>{sub}</div> : null}
      </div>
    </div>
  );

const Ring: React.FC<{ p: Pt; t: number; color?: string }> = ({ p, t, color = GREEN }) =>
  t <= 0 || t >= 1.6 ? null : (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <circle cx={p[0]} cy={p[1]} r={16 + Math.min(t, 1) * 0 + (1 - Math.min(t, 1)) * 40} fill="none" stroke={color} strokeWidth={3.5} opacity={Math.min(1, t * 2) * (t > 1 ? 1.6 - t : 1)} style={{ filter: `drop-shadow(0 0 8px ${color})` }} />
    </svg>
  );

// A leader line from a point out to a chip.
const Callout: React.FC<{ p: Pt; c: Pt; t: number; title: string; sub?: string; color?: string }> = ({ p, c, t, title, sub, color = GREEN }) => {
  if (t <= 0) return null;
  const right = c[0] > p[0];
  const mx = (p[0] + c[0]) / 2;
  const len = Math.hypot(mx - p[0], c[1] - p[1]) + Math.abs(c[0] - mx);
  const d = Math.min(1, t * 1.6);
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <circle cx={p[0]} cy={p[1]} r={13} fill="none" stroke={color} strokeWidth={3} opacity={d} style={{ filter: `drop-shadow(0 0 6px ${color})` }} />
        <polyline points={`${p[0]},${p[1]} ${mx},${c[1]} ${c[0]},${c[1]}`} fill="none" stroke={color} strokeWidth={3} strokeDasharray={len} strokeDashoffset={len * (1 - d)} style={{ filter: `drop-shadow(0 0 6px ${color})` }} />
      </svg>
      <Chip x={c[0] + (right ? 6 : -6)} y={c[1]} t={r01(t, 0.55, 1)} title={title} sub={sub} color={color} anchorRight={!right} />
    </>
  );
};

// A token riding a curve: the message (green, padlocked) or a receipt (grey / blue tick).
type Tok = "msg" | "receipt" | "blue" | "dup";
const bez = (p0: Pt, p3: Pt, bend: number, t: number): Pt => {
  const mx = (p0[0] + p3[0]) / 2;
  const my = (p0[1] + p3[1]) / 2;
  const nx = -(p3[1] - p0[1]);
  const ny = p3[0] - p0[0];
  const n = Math.hypot(nx, ny) || 1;
  const c: Pt = [mx + (nx / n) * bend, my + (ny / n) * bend];
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * c[0] + t * t * p3[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p3[1]];
};
const Path: React.FC<{ a: Pt; b: Pt; bend?: number; t: number; color?: string; dashed?: boolean; o?: number }> = ({ a, b, bend = 60, t, color = GREEN, dashed, o = 1 }) => {
  if (t <= 0) return null;
  const pts: string[] = [];
  for (let i = 0; i <= 40 * t; i++) {
    const p = bez(a, b, bend, i / 40);
    pts.push(`${p[0].toFixed(1)},${p[1].toFixed(1)}`);
  }
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, overflow: "visible", opacity: o }}>
      <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth={dashed ? 3.5 : 4.5} strokeDasharray={dashed ? "12 12" : undefined} strokeLinecap="round" style={{ filter: dashed ? undefined : `drop-shadow(0 0 10px ${color})` }} opacity={dashed ? 0.7 : 0.9} />
    </svg>
  );
};
const Token: React.FC<{ kind: Tok; p: Pt; o?: number; scale?: number; label?: string; id?: string; idGlow?: number; grey?: number }> = ({ kind, p, o = 1, scale = 1, label, id, idGlow = 0, grey = 0 }) => {
  if (o <= 0) return null;
  const c = kind === "msg" || kind === "dup" ? GREEN : kind === "blue" ? BLUE : GREY;
  return (
    <div style={{ position: "absolute", left: p[0], top: p[1], transform: `translate(-50%, -50%) scale(${scale})`, opacity: o, filter: grey ? `grayscale(${grey}) brightness(${1 - grey * 0.35})` : undefined }}>
      <div style={{ position: "absolute", left: "50%", top: "50%", width: 160, height: 160, transform: "translate(-50%,-50%)", background: `radial-gradient(closest-side, ${c}55, transparent)` }} />
      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 12, padding: kind === "msg" || kind === "dup" ? "12px 20px 12px 14px" : "10px 18px", borderRadius: 18, background: kind === "msg" || kind === "dup" ? "#0F3B2A" : "#1C2A33", border: `2px solid ${c}`, color: "#EAF6EE", fontFamily: SANS, fontWeight: 600, fontSize: 30, whiteSpace: "nowrap", boxShadow: `0 0 24px ${c}66` }}>
        {kind === "msg" || kind === "dup" ? (
          <svg width={24} height={28} viewBox="0 0 26 30"><rect x={2} y={13} width={22} height={15} rx={4} fill={GREEN} /><path d="M7 13V9a6 6 0 0 1 12 0v4" fill="none" stroke={GREEN} strokeWidth={3.2} /></svg>
        ) : (
          <TickGlyph n={kind === "blue" ? 3 : 1} s={0.9} />
        )}
        <span>{label ?? (kind === "msg" || kind === "dup" ? TYPED : "receipt")}</span>
      </div>
      {id ? (
        <div style={{ position: "relative", marginTop: 8, textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: idGlow ? "#fff" : "#8FA3B3", textShadow: idGlow ? `0 0 ${14 * idGlow}px ${GREEN}` : undefined }}>
          ID {id}
        </div>
      ) : null}
    </div>
  );
};

// A phone cut-out (Blender render) floating in the hall, with a live screen.
const FloatPhone: React.FC<{ which: "adam" | "sis"; x: number; y: number; h: number; screen: React.ReactNode; t: number; seed?: number; label?: string; sub?: string }> = ({ which, x, y, h, screen, t, seed = 0, label, sub }) => {
  const f = useCurrentFrame();
  const P = PHONE[which];
  const k = h / P.h;
  const bob = Math.sin(f * 0.05 + seed) * 8;
  // the display sits inside a black bezel: inset the glass outline by about 4% across and 2% down
  const g = P.q.map(([a, b]) => [a * k, b * k]) as Quad;
  const bil = (u: number, v: number): Pt => [
    (1 - u) * (1 - v) * g[0][0] + u * (1 - v) * g[1][0] + u * v * g[2][0] + (1 - u) * v * g[3][0],
    (1 - u) * (1 - v) * g[0][1] + u * (1 - v) * g[1][1] + u * v * g[2][1] + (1 - u) * v * g[3][1],
  ];
  const ix = 0.045;
  const iy = 0.022;
  const q: Quad = [bil(ix, iy), bil(1 - ix, iy), bil(1 - ix, 1 - iy), bil(ix, 1 - iy)];
  if (t <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y + bob + (1 - t) * 80, width: P.w * k, height: h, opacity: t, transform: `rotate(${Math.sin(f * 0.031 + seed) * 1.2}deg)` }}>
      <div style={{ position: "absolute", left: -0.25 * P.w * k, top: -0.12 * h, width: 1.5 * P.w * k, height: 1.24 * h, background: "radial-gradient(closest-side, rgba(150,190,240,.16), transparent)" }} />
      <Img src={staticFile(P.img)} style={{ position: "absolute", inset: 0, width: P.w * k, height: h, filter: "drop-shadow(0 26px 30px rgba(0,0,0,.75))" }} />
      <Warp quad={q} glass={1} radius={150}>{screen}</Warp>
      {/* the phone's own glass reflection, back on top of the display */}
      <Img src={staticFile(P.img)} style={{ position: "absolute", inset: 0, width: P.w * k, height: h, mixBlendMode: "screen", opacity: 0.45 }} />
      {label ? (
        <div style={{ position: "absolute", top: h + 14, left: -60, right: -60, textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 25, letterSpacing: 2, color: "#D3DEE7", textShadow: "0 2px 10px #000" }}>
          {label}
          {sub ? <div style={{ color: "#8FA3B3", fontWeight: 500, fontSize: 21, marginTop: 3 }}>{sub}</div> : null}
        </div>
      ) : null}
    </div>
  );
};
const phoneTop = (which: "adam" | "sis", x: number, y: number, h: number): Pt => {
  const P = PHONE[which];
  return [x + (P.w * h) / P.h / 2, y + h * 0.06];
};

// ---- captions: bold, top-left, word by word; key words boxed ----
const FLAT: { w: string; at: number }[] = [];
const SEC_ORDER = Object.keys(VO_START).filter((k) => k in VO_WORDS);
for (const k of SEC_ORDER) for (const [w, at] of (VO_WORDS as Record<string, [string, number][]>)[k]) FLAT.push({ w, at });
const KEYS: [string, string, number][] = [
  ["hook", "first", 0], ["hook", "car", 0], ["hook", "bmw", 0], ["hook", "m4", 0], ["hook", "one", 0], ["hook", "grey", 0], ["hook", "tick", 0],
  ["send", "3", 0], ["send", "photos", 0], ["send", "just", 0], ["send", "got", 0], ["send", "my", 0], ["send", "first", 0], ["send", "car", 0], ["send", "1", 0], ["send", "grey", 0], ["send", "tick", 0],
  ["server", "server", 0], ["server", "got", 0], ["server", "it", 0],
  ["info", "plane", 0], ["info", "flight", 0], ["info", "mode", 0],
  ["queue", "encrypted", 0], ["queue", "queue", 0], ["queue", "30", 0], ["queue", "days", 0],
  ["wake", "lands", 0], ["wake", "reconnects", 0], ["receipt", "receipt", 0],
  ["tick2", "everyone", 0], ["tick2", "2nd", 0], ["tick2", "grey", 0], ["tick2", "tick", 0], ["tick2", "deletes", 0],
  ["blue", "blue", 0], ["dup", "wi-fi", 0], ["dup", "dropped", 0], ["dup", "twice", 0], ["dup", "once", 0], ["dup", "id", 0], ["dup", "id", 1], ["dup", "thrown", 0], ["dup", "away", 0],
  ["crypto", "never", 0], ["crypto", "saw", 0], ["crypto", "the", 1], ["crypto", "car", 0], ["crypto", "signal", 0], ["crypto", "protocol", 0], ["crypto", "who", 0],
  ["recap", "receipt", 0],
];
const KEY_AT = new Set(KEYS.map(([s, w, n]) => wf(s, w, n)));
const BLUE_AT = new Set([wf("blue", "blue")]);

const Captions: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= OUTRO[0] - 4) return null;
  let ci = -1;
  for (let i = 0; i < VO_CHUNKS.length; i++) if (VO_CHUNKS[i].from - 3 <= f) ci = i;
  if (ci < 0) return null;
  const ch = VO_CHUNKS[ci];
  const next = VO_CHUNKS[ci + 1];
  if (f > ch.to + 26 && (!next || f < next.from - 3)) return null;
  const start = FLAT.findIndex((x) => x.at >= ch.from - 1);
  const words = ch.words.map((w, i) => FLAT[start + i] ?? { w, at: ch.from });
  // group runs of key words into one boxed span
  const groups: { ws: typeof words; key: boolean }[] = [];
  for (const w of words) {
    const key = KEY_AT.has(w.at);
    const g = groups[groups.length - 1];
    if (g && g.key === key && key) g.ws.push(w);
    else groups.push({ ws: [w], key });
  }
  return (
    <div style={{ position: "absolute", top: 168, left: 64, right: 56, fontFamily: SANS, fontWeight: 800, fontSize: 74, lineHeight: 1.14, letterSpacing: -1.5, color: "#fff", textShadow: "0 4px 26px rgba(0,0,0,.75)" }}>
      {groups.map((g, gi) => {
        const col = g.ws.some((w) => BLUE_AT.has(w.at)) ? BLUE : GREEN;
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
                  {w.w.replace(/"/g, "")}
                </span>
              );
            })}
          </span>
        );
      })}
    </div>
  );
};

// ---- shot wrappers ----
const Shot: React.FC<{ from: number; to: number; children: React.ReactNode; name?: string; xin?: number; fx?: "whip" | "fade" | "none"; seed?: number }> = ({ from, to, children, name, xin = 8, fx = "whip", seed = 0 }) => {
  const f = useCurrentFrame();
  const l = f - from;
  const o = from === 0 ? 1 : interpolate(l, [0, xin], [0, 1], CL);
  const w = fx === "whip" && from > 0 ? 1 - r01(l, 0, xin + 3, Easing.out(Easing.cubic)) : 0;
  return (
    <Sequence name={name} from={from} durationInFrames={to - from + xin}>
      <AbsoluteFill style={{ opacity: fx === "none" ? 1 : o, transform: w ? `translateX(${w * -160}px) scale(${1 + w * 0.07})` : undefined, filter: w ? `blur(${w * 24}px)` : undefined }}>{children}</AbsoluteFill>
      {fx !== "none" && from > 0 ? <LightLeak l={l} seed={seed} /> : null}
    </Sequence>
  );
};

const Plate: React.FC<{ src: string; filter?: string; dof?: [number, number, number, number]; blur?: number }> = ({ src, filter, dof, blur = 8 }) => {
  const fl = filter ?? "contrast(1.06) saturate(.92) brightness(.97)";
  const st = { position: "absolute", inset: 0, width: 1080, height: 1920, objectFit: "cover" } as const;
  if (!dof) return <Img src={staticFile(src)} style={{ ...st, filter: fl }} />;
  const mask = `radial-gradient(ellipse ${dof[2]}px ${dof[3]}px at ${dof[0]}px ${dof[1]}px, #000 58%, transparent 100%)`;
  return (
    <>
      <Img src={staticFile(src)} style={{ ...st, filter: `${fl} blur(${blur}px)`, transform: "scale(1.03)" }} />
      <Img src={staticFile(src)} style={{ ...st, filter: fl, WebkitMaskImage: mask, maskImage: mask }} />
    </>
  );
};
const DOF = { dealer: [545, 950, 450, 760] as [number, number, number, number], night: [545, 1030, 440, 780] as [number, number, number, number], bed: [537, 1040, 400, 720] as [number, number, number, number], morning: [543, 1120, 430, 800] as [number, number, number, number] };
const TopShade: React.FC<{ a?: number }> = ({ a = 0.55 }) => (
  <AbsoluteFill style={{ background: `linear-gradient(rgba(3,6,10,${a}) 0px, rgba(3,6,10,0) 720px)`, pointerEvents: "none" }} />
);
const Grain: React.FC = () => {
  const f = useCurrentFrame();
  const n = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' seed='${f % 9}' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`;
  return (
    <>
      <AbsoluteFill style={{ opacity: 0.07, mixBlendMode: "overlay", backgroundImage: n }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 65% at 50% 50%, transparent 55%, rgba(0,0,0,.55) 100%)" }} />
    </>
  );
};
// City lights shimmering behind Adam's phone at night.
const BOKEH: [number, number, number, string][] = [
  [860, 420, 38, "#7FD3FF"], [960, 520, 30, "#DCEBFF"], [1010, 700, 44, "#7FD3FF"], [905, 860, 34, "#DCEBFF"], [980, 1010, 40, "#9FE0FF"],
  [870, 1150, 28, "#DCEBFF"], [1040, 1220, 36, "#7FD3FF"], [120, 520, 30, "#DCEBFF"], [60, 760, 40, "#7FD3FF"], [200, 900, 26, "#DCEBFF"],
  [90, 1080, 34, "#9FE0FF"], [820, 640, 22, "#FFFFFF"], [945, 330, 26, "#9FE0FF"], [240, 640, 20, "#FFFFFF"],
];
const Bokeh: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen" }}>
      {BOKEH.map(([x, y, r, c], i) => {
        const tw = 0.35 + 0.35 * Math.sin(f * (0.04 + i * 0.006) + i * 1.7) + 0.2 * Math.sin(f * 0.13 + i);
        return <div key={i} style={{ position: "absolute", left: x - r + Math.sin(f * 0.01 + i) * 6, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", background: `radial-gradient(circle, ${c}AA 0%, ${c}33 55%, transparent 72%)`, opacity: Math.max(0, tw) * 0.55 }} />;
      })}
    </AbsoluteFill>
  );
};
const PhoneGlow: React.FC<{ q: Quad; a: number; color?: string }> = ({ q, a, color = "#9FD8FF" }) => {
  const cx = (q[0][0] + q[2][0]) / 2;
  const cy = (q[0][1] + q[2][1]) / 2;
  return <div style={{ position: "absolute", left: cx - 520, top: cy - 700, width: 1040, height: 1400, background: `radial-gradient(closest-side, ${color}, transparent)`, opacity: a * 0.16, mixBlendMode: "screen" }} />;
};

// Hall footage: plays from `start` at `rate`; children get the hero rack's anchors for this frame.
const HallShot: React.FC<{ hall: string; start: number; rate: number; blur?: number; children?: (an: (k: string) => Pt, f: number) => React.ReactNode }> = ({ hall, start, rate, blur = 0, children }) => {
  const f = useCurrentFrame();
  const src = start + f * rate;
  const an = (k: string) => anchor(hall, k, src);
  return (
    <AbsoluteFill style={{ background: "#04070C" }}>
      <AbsoluteFill style={{ filter: blur ? `blur(${blur}px) brightness(.7)` : undefined }}>
        <OffthreadVideo src={staticFile(HALLS[hall].src)} startFrom={start} playbackRate={rate} muted style={{ width: 1080, height: 1920 }} />
      </AbsoluteFill>
      {children ? children(an, f) : null}
    </AbsoluteFill>
  );
};

// ---- screens (as functions of absolute frame) ----
const TYPED = "Just got my first car!!";
const SENT = "14:32";
const DATE = "Saturday 19 December";

// Typing on the keyboard. Keys: a character, "SUG:word" (tap a suggestion), "123" (symbols), "SEND".
type KEv = [number, string];
const spread = (a: number, b: number, keys: [number, string][]): KEv[] => keys.map(([u, k]) => [Math.round(a + u * (b - a)), k]);
const CAR_KEYS: [number, string][] = [[0, "J"], [0.06, "u"], [0.12, "s"], [0.18, "t"], [0.24, " "], [0.31, "g"], [0.38, "SUG:got"], [0.47, "SUG:my"], [0.55, "f"], [0.62, "SUG:first"], [0.7, "c"], [0.75, "a"], [0.8, "r"], [0.86, "123"], [0.91, "!"], [0.95, "!"], [1, "SEND"]];
const NEXT: Record<string, string[]> = { just: ["got", "bought", "finished"], got: ["my", "a", "it"], my: ["first", "new", "car"], first: ["car", "time", "day"], car: ["today", "and", "is"] };
const DONE: Record<string, string> = { j: "Just", ju: "Just", jus: "Just", just: "Just", g: "got", f: "first", c: "car", ca: "car", car: "car" };
const typeState = (F: number, evs: KEv[]) => {
  let typed = "";
  let layer: "abc" | "123" = "abc";
  let pressed: string | undefined;
  let sugPressed: number | undefined;
  let sugWord = "";
  let sent = false;
  for (const [at, k] of evs) {
    if (at > F) break;
    const down = F < at + 5;
    pressed = undefined;
    sugPressed = undefined;
    if (k === "SEND") {
      sent = true;
      typed = "";
      layer = "abc";
    } else if (k === "123") {
      layer = "123";
      if (down) pressed = "123";
    } else if (k.startsWith("SUG:")) {
      sugWord = k.slice(4);
      typed = typed.replace(/\S*$/, "") + sugWord + " ";
      if (down) sugPressed = 1;
    } else {
      if (/[!?.,]/.test(k) && typed.endsWith(" ")) typed = typed.slice(0, -1);
      typed += k;
      if (down) pressed = k === " " ? " " : k.toLowerCase();
    }
  }
  const word = typed.split(" ").pop() ?? "";
  const last = (typed.trim().split(" ").pop() ?? "").toLowerCase().replace(/[^a-z]/g, "");
  let sug = typed === "" ? ["I", "The", "I'm"] : typed.endsWith("!") ? ["I", "So", "Can't"] : word === "" ? NEXT[last] ?? ["the", "a", "I"] : [`"${word}"`, DONE[word.toLowerCase()] ?? word, "the"];
  if (sugPressed !== undefined) sug = [`"${sugWord[0]}"`, sugWord, "a"];
  const shift = typed === "" || (typed.length === 1 && F < evs[0][0] + 5);
  const sendAt = evs[evs.length - 1][0];
  return { typed, layer, pressed, sugPressed, sug, shift, sent, sendPress: Math.max(0, 1 - Math.abs(F - sendAt - 2) / 4) };
};

// ---- Adam's family thread: the 3 photos, his text, then the family's replies ----
const MUM_C = "#53BDEB";
const DAD_C = "#3DDC84";
const SIS_C = "#B49CFF";
const GROUP = { name: "Family 🏡", sub: "Mum, Dad, Sis, You" };
type ThreadT = { album: number; upload: number; text: number; typing?: number; mum?: number; dad?: number; react?: number; sisTyping?: number; sis1?: number; sis2?: number };
const TEXT_H = 118;
const IN_H = 176;
const TYPING_H = 114;
const thread = (F: number, t: ThreadT, ticks: 0 | 1 | 2 | 3, pulse = 0) => {
  const on = (x?: number) => (x === undefined ? 0 : r01(F, x, x + 10));
  const albumA = on(t.album);
  const upload = interpolate(F, [t.upload, t.upload + 60], [0, 1.4], CL);
  const albumTicks: 0 | 1 | 2 | 3 = F < t.upload + 50 ? 0 : ticks === 0 ? 1 : ticks;
  const textA = on(t.text);
  const mum = on(t.mum);
  const dad = on(t.dad);
  const sis1 = on(t.sis1);
  const sis2 = on(t.sis2);
  const react = t.react === undefined ? 0 : r01(F, t.react, t.react + 10);
  const typing = t.typing !== undefined && F >= t.typing && (t.mum === undefined || F < t.mum);
  const sisTyping = t.sisTyping !== undefined && F >= t.sisTyping && (t.sis1 === undefined || F < t.sis1);
  const b: Bubble[] = [];
  if (albumA > 0) b.push({ text: "", out: true, time: SENT, images: CAR_PHOTOS, upload, ticks: albumTicks, appear: albumA, pulse, react: react ? "❤️" : undefined, reactPop: react, shine: interpolate(F, [t.upload + 48, t.upload + 78], [0, 1], CL) });
  if (textA > 0) b.push({ text: TYPED, out: true, time: SENT, ticks, appear: textA, pulse });
  if (typing) b.push({ text: "", out: false, time: "", typing: F, appear: r01(F, t.typing!, t.typing! + 8) });
  if (mum > 0) b.push({ text: "So proud of you!! ❤️❤️", out: false, time: SENT, from: "Mum", color: MUM_C, appear: mum });
  if (dad > 0) b.push({ text: "Proper car 👏🏽 Drive safe", out: false, time: "14:33", from: "Dad", color: DAD_C, appear: dad });
  if (sisTyping) b.push({ text: "", out: false, time: "", typing: F, appear: r01(F, t.sisTyping!, t.sisTyping! + 8) });
  if (sis1 > 0) b.push({ text: "Just landed!! 🚗💙", out: false, time: "18:41", from: "Sis", color: SIS_C, appear: sis1 });
  if (sis2 > 0) b.push({ text: "Shotgun front seat 🙌🏽", out: false, time: "18:41", from: "Sis", color: SIS_C, appear: sis2 });
  // height of everything below Adam's text bubble, so the tick can be found on screen
  const shift = (typing ? TYPING_H * r01(F, t.typing!, t.typing! + 8) : 0) + IN_H * (mum + dad + sis1 + sis2) + (sisTyping ? TYPING_H : 0);
  const sub = typing ? "Mum is typing…" : sisTyping ? "Sis is typing…" : GROUP.sub;
  return { b, shift, react, sub, hot: typing || sisTyping };
};
// screen points (1080-wide screen space) for the tick on Adam's text bubble and the big photo of the album
const tickPt = (sh: number, shift: number, lift = 0): Pt => [975, sh - 296 - shift - lift];
const photoPt = (sh: number, shift: number, react: number, lift = 0): Pt => [676, sh - 250 - shift - lift - TEXT_H - 16 - 40 * react - 8 - 527];

// Emoji floating up off a phone.
const EmojiRain: React.FC<{ F: number; at: number; o: Pt; set: string[]; n?: number }> = ({ F, at, o, set, n = 16 }) => {
  const l = F - at;
  if (l < 0 || l > 60) return null;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const d = (i * 2.3) % 12;
        const t = (l - d) / 48;
        if (t <= 0 || t >= 1) return null;
        const x = o[0] + Math.sin(i * 1.7) * 220 * t + Math.sin(t * 8 + i) * 30;
        const y = o[1] - 900 * t * (0.6 + ((i * 37) % 10) / 25);
        const sz = 60 + ((i * 53) % 50);
        return <div key={i} style={{ position: "absolute", left: x - sz / 2, top: y - sz / 2, width: sz, height: sz, fontSize: sz * 0.85, opacity: t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85, transform: `scale(${t < 0.12 ? 0.4 + (t / 0.12) * 0.8 : 1.2 - t * 0.3}) rotate(${Math.sin(t * 6 + i) * 18}deg)` }}><Rich text={set[i % set.length]} /></div>;
      })}
    </>
  );
};

// ---- key moments (absolute frames) ----
const T_HOOK_CUT = wf("hook", "here's");
const PICK = [wf("send", "still") + 4, wf("send", "dealership"), wf("send", "when") + 2];
const T_PHOTOS = wf("send", "group") + 2; // photos sent
const EVS_SEND = spread(T_PHOTOS + 12, wf("send", "car") + 2, CAR_KEYS);
const T_SEND = EVS_SEND[EVS_SEND.length - 1][0];
const T_TICK1 = T_SEND + 9;
const T_PUNCH = wf("send", "stays");
const T_TICK2 = wf("tick2", "2nd") - 4;
const T_BLUE = wf("blue", "turn");
const ADAM_T: ThreadT = { album: T_PHOTOS + 2, upload: T_PHOTOS + 4, text: T_SEND + 1, typing: wf("send", "mum") - 8, mum: wf("send", "reply"), dad: wf("send", "seconds"), react: wf("send", "reply") + 12 };
const adamTicks = (F: number): 0 | 1 | 2 | 3 => (F < T_TICK1 ? 0 : F < T_TICK2 ? 1 : F < T_BLUE ? 2 : 3);

// The car photo, full frame, that flies into the chat.
const HeroPhoto: React.FC<{ F: number; to: [Pt, number] | null; fly: number; o: number }> = ({ F, to, fly, o }) => {
  if (o <= 0) return null;
  const w0 = 1000;
  const c0: Pt = [540, 1010];
  const [c1, w1] = to ?? [c0, w0];
  const w = w0 + (w1 - w0) * fly;
  const c: Pt = [c0[0] + (c1[0] - c0[0]) * fly, c0[1] + (c1[1] - c0[1]) * fly - Math.sin(fly * Math.PI) * 120];
  const kb = 1.12 - 0.1 * r01(F, 0, 110, INOUT);
  const shine = interpolate(F, [wf("hook", "bmw") - 6, wf("hook", "bmw") + 18], [0, 1], CL);
  return (
    <div style={{ position: "absolute", left: c[0] - w / 2, top: c[1] - (w * 0.75) / 2, width: w, height: w * 0.75, borderRadius: 30 + 10 * fly, overflow: "hidden", opacity: o, boxShadow: `0 ${50 - 40 * fly}px ${90 - 60 * fly}px rgba(0,0,0,.7)`, transform: `rotate(${(1 - fly) * -1.5}deg)` }}>
      <Img src={staticFile(CAR.front)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${kb})` }} />
      {shine > 0 && shine < 1 ? <div style={{ position: "absolute", inset: 0, background: `linear-gradient(115deg, transparent ${shine * 140 - 40}%, rgba(255,255,255,.35) ${shine * 140 - 22}%, transparent ${shine * 140 - 6}%)` }} /> : null}
    </div>
  );
};

const HookPov: React.FC = () => {
  const f = useCurrentFrame();
  const sh = screenH(Q.dealer);
  const H = homog(1080, sh, Q.dealer);
  const th = thread(9999, { album: -99, upload: -200, text: -60, mum: -40, dad: -30, react: -20 }, 1);
  const tk = H(...tickPt(sh, th.shift));
  const pp = photoPt(sh, th.shift, 1);
  const ph = H(...pp);
  const phL = H(pp[0] - 352, pp[1]);
  const phR = H(pp[0] + 352, pp[1]);
  const flyA = wf("hook", "m4") + 4;
  const fly = r01(f, flyA, flyA + 22, INOUT);
  const land = wf("hook", "tick") + 4;
  const reveal = r01(f, flyA - 6, flyA + 14);
  return (
    <AbsoluteFill>
      <Camera keys={[[0, 1.16, 545, 960], [flyA + 22, 1.2, 545, 980], [land - 28, 1.24, 560, 1000], [land - 4, 2.7, tk[0] - 60, tk[1] - 20], [T_HOOK_CUT - 10, 2.85, tk[0] - 70, tk[1] - 30], [T_HOOK_CUT, 1.6, 560, 1000]]} amp={0.6} over={(m) => (
        <>
          <AbsoluteFill style={{ background: "#03060A", opacity: 0.88 * (1 - reveal) }} />
          <HeroPhoto F={f} to={[m(ph), Math.hypot(m(phR)[0] - m(phL)[0], m(phR)[1] - m(phL)[1])]} fly={fly} o={1 - r01(f, flyA + 20, flyA + 26)} />
          <Burst p={m(ph)} t={interpolate(f, [flyA + 20, flyA + 44], [0, 1], CL)} n={30} seed={3} colors={["#FFFFFF", "#9FD8FF", "#3DDC84"]} spread={300} />
          <BigTick f={f} at={land - 52} n={1} to={m(tk)} hold={22} size={1.1} />
          <Ring p={m(tk)} t={r01(f, land, land + 14) * 1.5} color={GREY} />
          <Callout p={m(tk)} c={[Math.max(440, m(tk)[0] - 220), m(tk)[1] - 260]} t={r01(f, land + 2, land + 16)} title="STUCK ON 1 TICK" sub="since 14:32" color={GREY} />
        </>
      )}>
        <Plate src="whatsapp/glass_dealer.jpg" dof={DOF.dealer} blur={11} />
        <PhoneGlow q={Q.dealer} a={0.5} color="#DDEBFF" />
        <Warp quad={Q.dealer} sweep={interpolate(f, [flyA + 14, flyA + 50], [0, 1], CL)}>
          <ChatScreen time={SENT} {...GROUP} bubbles={th.b.map((b) => (b.images ? { ...b, appear: fly >= 1 ? 1 : 0.001 } : b))} />
        </Warp>
      </Camera>
      <TopShade a={0.55} />
      <AbsoluteFill style={{ background: "#E8FFF2", opacity: interpolate(f, [T_HOOK_CUT - 5, T_HOOK_CUT], [0, 0.7], CL) }} />
    </AbsoluteFill>
  );
};

const SendPov: React.FC<{ from: number }> = ({ from }) => {
  const l = useCurrentFrame();
  const F = l + from;
  const st = typeState(F, EVS_SEND);
  const pickShow = r01(F, from + 2, from + 16) * (1 - r01(F, T_PHOTOS, T_PHOTOS + 12, INOUT));
  const sel = PICK.filter((x) => F >= x).map((_, i) => i);
  const pressed = PICK.findIndex((x) => F >= x && F < x + 6);
  const kbShow = r01(F, T_PHOTOS + 4, T_PHOTOS + 14, INOUT) * (1 - r01(F, T_TICK1 + 4, T_TICK1 + 20, INOUT));
  const sh = screenH(Q.dealer);
  const H = homog(1080, sh, Q.dealer);
  const th = thread(F, ADAM_T, adamTicks(F), F >= T_TICK1 ? Math.max(0, 1 - (F - T_TICK1) / 10) * 0.5 : 0);
  const lift = KB_H * kbShow - 40 * kbShow;
  const tk = H(...tickPt(sh, th.shift, lift));
  const kf = H(540, sh - 600);
  const pk = H(540, sh - 900);
  const zEnd = S.server - from;
  const bigAt = wf("send", "grey") - 44;
  return (
    <AbsoluteFill>
      <Camera
        keys={[[0, 1.25, 545, 960], [14, 1.6, pk[0], pk[1]], [T_PHOTOS - from - 2, 1.66, pk[0] + 10, pk[1] - 20], [T_PHOTOS - from + 14, 1.8, kf[0], kf[1] - 30], [T_SEND - from - 4, 1.9, kf[0] + 14, kf[1] - 60], [T_SEND - from + 16, 1.14, 550, 960], [T_PUNCH - from - 6, 1.16, 550, 980], [T_PUNCH - from + 20, 2.0, tk[0] - 40, tk[1] - 60], [zEnd - 14, 2.1, tk[0] - 60, tk[1] - 50], [zEnd, 5.2, tk[0] - 150, tk[1] - 10]]}
        amp={1}
        over={(m) => (
          <>
            {PICK.map((x, i) => <Ring key={i} p={m(H(182 + i * 357, sh - 1176))} t={r01(F, x, x + 12) * 1.5} color="#25D366" />)}
            <Ring p={m(tk)} t={r01(F, T_TICK1, T_TICK1 + 14) * 1.5} color={GREY} />
            <EmojiRain F={F} at={ADAM_T.mum!} o={m([560, 1000])} set={["❤️", "💙", "❤️"]} />
            <EmojiRain F={F} at={ADAM_T.dad!} o={m([520, 1050])} set={["👏🏽", "🚗", "🏁"]} n={12} />
            <BigTick f={F} at={bigAt} n={1} to={m(tk)} hold={14} />
            <Callout p={m(tk)} c={[Math.max(440, m(tk)[0] - 220), m(tk)[1] - 250]} t={r01(F, bigAt + 46, bigAt + 62) * (1 - r01(F, S.server - 16, S.server - 8))} title="STILL 1 GREY TICK" sub="not everyone has it" color={GREY} />
          </>
        )}
      >
        <Plate src="whatsapp/glass_dealer.jpg" dof={DOF.dealer} blur={11} />
        <PhoneGlow q={Q.dealer} a={0.5} color="#DDEBFF" />
        <Warp quad={Q.dealer} sweep={interpolate(F, [T_SEND + 4, T_SEND + 40], [0, 1], CL)}>
          <ChatScreen
            time={SENT}
            {...GROUP}
            sub={th.sub}
            subHot={th.hot}
            typed={st.typed}
            caret={kbShow > 0.5 && !st.sent && Math.floor(F / 8) % 2 === 0}
            sendPress={st.sendPress}
            kb={{ show: kbShow, layer: st.layer, shift: st.shift, pressed: st.pressed, sug: st.sug, sugPressed: st.sugPressed }}
            picker={{ show: pickShow, sel, pressed: pressed >= 0 ? pressed : undefined, send: Math.max(0, 1 - Math.abs(F - T_PHOTOS + 2) / 4) }}
            bubbles={th.b}
          />
        </Warp>
      </Camera>
      <div style={{ position: "absolute", left: 56, top: 1600, fontFamily: MONO, opacity: r01(F, from + 4, from + 14) * (1 - r01(F, T_PHOTOS, T_PHOTOS + 10)) }}>
        <div style={{ color: "#C9D6E0", fontSize: 22, letterSpacing: 3, fontWeight: 700, textShadow: "0 2px 10px #000" }}>THE DEALERSHIP</div>
        <div style={{ color: "#fff", fontSize: 72, fontWeight: 700, textShadow: "0 2px 14px #000" }}>{SENT}</div>
      </div>
      <TopShade a={0.55} />
      <AbsoluteFill style={{ background: "#E8FFF2", opacity: interpolate(F, [S.server - 7, S.server], [0, 0.9], CL) }} />
    </AbsoluteFill>
  );
};

const InfoPov: React.FC<{ from: number }> = ({ from }) => {
  const l = useCurrentFrame();
  const F = l + from;
  const plane = wf("info", "plane");
  const sh = screenH(Q.dealer);
  const sisRow = homog(1080, sh, Q.dealer)(540, 580 + 10 + 2 * 164 + 82);
  return (
    <AbsoluteFill>
      <Camera keys={[[0, 1.35, 545, 900], [plane - from - 16, 1.22, 545, 940], [plane - from + 6, 1.8, sisRow[0], sisRow[1]]]} amp={1} over={(m) => {
        const p = m(sisRow);
        const fl = r01(F, plane - 2, plane + 40, INOUT);
        return (
          <>
            <Ring p={p} t={r01(F, plane - 4, plane + 10) * 1.5} color={SIS_C} />
            <Callout p={p} c={[Math.min(640, p[0] + 60), p[1] - 300]} t={r01(F, plane, plane + 16)} title="SIS · FLIGHT MODE" sub="the 2nd tick waits for her" color={SIS_C} />
            {fl > 0 && fl < 1 ? <div style={{ position: "absolute", left: -120 + fl * 1320, top: p[1] - 520 - Math.sin(fl * Math.PI) * 120, width: 120, height: 120, fontSize: 120, transform: `rotate(${-20 + fl * 30}deg)`, filter: "drop-shadow(0 10px 20px rgba(0,0,0,.6))" }}><Rich text="✈️" size={1} /></div> : null}
          </>
        );
      }}>
        <Plate src="whatsapp/glass_dealer.jpg" dof={DOF.dealer} blur={11} />
        <PhoneGlow q={Q.dealer} a={0.5} color="#DDEBFF" />
        <Warp quad={Q.dealer} sweep={interpolate(l, [0, 30], [0, 1], CL)}>
          <div style={{ position: "absolute", inset: 0, transform: `translateX(${(1 - r01(l, 0, 10)) * 1080}px)` }}>
            <InfoScreen time="14:34" text={TYPED} ticks={1} sent={SENT} rows={[
              { name: "Mum", status: "read", time: "14:32", appear: r01(F, wf("info", "mum") - 4, wf("info", "mum") + 6) },
              { name: "Dad", status: "read", time: "14:33", appear: r01(F, wf("info", "dad") - 4, wf("info", "dad") + 6) },
              { name: "Sis", status: "waiting", time: "—", appear: r01(F, wf("info", "sister") - 4, wf("info", "sister") + 6) },
            ]} />
          </div>
        </Warp>
      </Camera>
      <TopShade a={0.55} />
    </AbsoluteFill>
  );
};

const ADAM_XY = { x: 70, y: 1090, h: 470 };
const SIS_XY = { x: 1080 - 70 - 236, y: 1090, h: 470 };
// Adam's phone in the hall: his album and text with the current ticks (the 1080-px screen shows the bottom of the chat).
const adamMini = (F: number, time = SENT, extra?: Partial<ThreadT>) => {
  const th = thread(F, { ...ADAM_T, album: -99, upload: -200, text: -60, typing: undefined, mum: -40, dad: -30, react: -20, ...extra }, adamTicks(F), F >= T_TICK2 && F < T_TICK2 + 12 ? 1 - (F - T_TICK2) / 12 : 0);
  return <ChatScreen time={time} {...GROUP} sub={th.sub} subHot={th.hot} bubbles={th.b} />;
};
const FlightScreen: React.FC = () => (
  <div style={{ position: "absolute", inset: 0, background: "#020306" }}>
    <StatusBar time="" plane={1} />
    <div style={{ position: "absolute", top: "40%", width: "100%", textAlign: "center", opacity: 0.2, fontSize: 260 }}><Rich text="✈️" size={1} /></div>
  </div>
);
const SIS_NOTES = (t: number[]): Note[] => [
  { title: "Family 🏡", text: "Adam: 📷 Photo", t: t[0], img: CAR.front },
  { title: "Family 🏡", text: "Adam: 📷 Photo", t: t[1], img: CAR.rear },
  { title: "Family 🏡", text: "Adam: 📷 Photo", t: t[2], img: CAR.interior },
  { title: "Family 🏡", text: `Adam: ${TYPED}`, t: t[3] },
  { title: "Family 🏡", text: "Mum: So proud of you!! ❤️❤️", t: t[4] },
  { title: "Family 🏡", text: "Dad: Proper car 👏🏽 Drive safe", t: t[5] },
];

const QITEMS = ["📷 Photo", "📷 Photo", "📷 Photo", TYPED, "Mum: So proud of you!! ❤️❤️", "Dad: Proper car 👏🏽 Drive safe"];
const QueueCard: React.FC<{ p: Pt; t: number; shown: number; gone?: number; del: number; hl: number; lock: number }> = ({ p, t, shown, gone = 0, del, hl, lock }) => {
  if (t <= 0) return null;
  const x = Math.min(1080 - 40 - 500, Math.max(40, p[0] + 40));
  const n = Math.max(0, Math.round(shown) - Math.round(gone));
  return (
    <div style={{ position: "absolute", left: x, top: Math.min(p[1] - 40, 1090 - 470), width: 500, borderRadius: 22, background: "rgba(10,17,24,.93)", border: `1.5px solid ${hl > 0 ? GREEN : "#2C3D4A"}`, boxShadow: `0 20px 50px rgba(0,0,0,.6), 0 0 ${30 * hl}px ${GREEN}66`, fontFamily: MONO, overflow: "hidden", opacity: t, transform: `translateX(${(1 - t) * -60}px) scale(${0.9 + t * 0.1})`, transformOrigin: "left center" }}>
      <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 22px", background: "#13202A", color: "#9FB3C4", fontSize: 23, letterSpacing: 3 }}>
        <span>QUEUE · <b style={{ color: SIS_C }}>SIS</b></span>
        <span style={{ color: n ? "#fff" : "#6E8495" }}>{n} WAITING</span>
      </div>
      <div style={{ padding: "8px 0", opacity: 1 - del }}>
        {QITEMS.map((q, i) => {
          const a = Math.min(1, Math.max(0, shown - i));
          const g = Math.min(1, Math.max(0, gone - i));
          if (a <= 0) return null;
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, height: 54 * (1 - g * g), overflow: "hidden", padding: "0 22px", opacity: a * (1 - g), transform: `translateX(${(1 - a) * 40 + g * 120}px)`, color: "#EAF0F4" }}>
              <span style={{ width: 36, height: 36, borderRadius: 9, background: "#0E3B28", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transform: `scale(${1 + lock * 0.25})`, boxShadow: lock ? `0 0 ${16 * lock}px ${GREEN}` : undefined }}>
                <svg width={17} height={20} viewBox="0 0 26 30" style={{ overflow: "visible" }}><rect x={2} y={13} width={22} height={15} rx={4} fill={GREEN} /><path d="M7 13V9a6 6 0 0 1 12 0v4" fill="none" stroke={GREEN} strokeWidth={3.2} transform={`translate(0 ${-6 * Math.max(0, Math.min(1, lock * 3 - 1.2))})`} /></svg>
              </span>
              <span style={{ fontFamily: SANS, fontWeight: 600, fontSize: 27, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}><Rich text={q} /></span>
            </div>
          );
        })}
      </div>
      <div style={{ padding: "6px 22px 16px", color: del > 0 ? "#C9D3DA" : "#7F93A3", fontSize: 20, letterSpacing: 1.5 }}>{del > 0.3 ? "DELIVERED · COPIES DELETED" : "ENCRYPTED · KEPT UP TO 30 DAYS"}</div>
    </div>
  );
};

// ---- the diagram shots ----
const ServerDiagram: React.FC<{ from: number }> = ({ from }) => (
  <HallShot hall="approach" start={78} rate={0.62}>
    {(an, l) => {
      const F = l + from;
      const rack = an("mid");
      const top = an("top");
      const ph = phoneTop("adam", ADAM_XY.x, ADAM_XY.y, ADAM_XY.h);
      const go = r01(F, from + 2, wf("server", "whatsapp's") + 4, INOUT);
      const back = r01(F, wf("server", "telling") - 2, wf("server", "phone") + 8, INOUT);
      return (
        <>
          <LensStreak p={[top[0], top[1] + 2]} o={0.9} />
          <Path a={ph} b={rack} t={r01(F, from + 10, from + 26)} bend={-80} />
          <Tunnel t={l / 26} o={1 - r01(l, 4, 20)} />
          <Token kind="msg" p={[540 + (rack[0] - 540) * go, 960 + (rack[1] - 960) * go]} o={go < 1 ? 1 : 0} scale={2.1 - 1.1 * go} />
          <Token kind="receipt" p={bez(rack, ph, 80, back)} o={back > 0 && back < 1 ? 1 : 0} label='"got it"' />
          <Ring p={rack} t={r01(F, wf("server", "whatsapp's"), wf("server", "whatsapp's") + 16) * 1.5} />
          <Chip x={top[0] - 20} y={top[1] - 70} t={r01(F, wf("server", "whatsapp's") - 4, wf("server", "whatsapp's") + 8)} title="WhatsApp server" logo big anchorRight={false} />
          <FloatPhone which="adam" {...ADAM_XY} t={r01(l, 0, 10)} label="ADAM'S PHONE" sub={back >= 1 ? "1 grey tick" : "sending…"} screen={adamMini(back >= 1 ? T_TICK1 + 20 : T_TICK1 - 1)} />
          <Chip x={ADAM_XY.x + 250} y={ADAM_XY.y - 60} t={r01(F, wf("server", "got") - 4, wf("server", "got") + 6)} title="✓ GOT IT" color={GREY} big />
        </>
      );
    }}
  </HallShot>
);

const QueueDiagram: React.FC<{ from: number }> = ({ from }) => (
  <HallShot hall="orbit" start={0} rate={0.5}>
    {(an, l) => {
      const F = l + from;
      const rack = an("mid");
      const side = an("right");
      const pa = phoneTop("adam", ADAM_XY.x, ADAM_XY.y, ADAM_XY.h);
      const ps = phoneTop("sis", SIS_XY.x, SIS_XY.y, SIS_XY.h);
      const holds = wf("queue", "holds");
      const shown = interpolate(F, [holds - 6, wf("queue", "queue") + 6], [0, 6], CL);
      const blocked = r01(F, from + 6, from + 20);
      return (
        <>
          <Path a={pa} b={rack} t={1} bend={-80} o={0.55} />
          <Path a={rack} b={ps} t={blocked} bend={-70} dashed color="#7D90A0" />
          {blocked >= 1 ? <div style={{ position: "absolute", left: (rack[0] + ps[0]) / 2 + 30 - 34, top: (rack[1] + ps[1]) / 2 - 34, width: 68, height: 68, borderRadius: 34, background: "#1C2A33", border: "3px solid #7D90A0", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 44, transform: `scale(${pop01(F - from - 20)})` }}><Rich text="✈️" size={0.9} /></div> : null}
          <LensStreak p={[an("top")[0], an("top")[1] + 2]} o={0.8} />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const into = r01(F, holds - 6 + i * 4, holds + 8 + i * 4, INOUT);
            const qx = Math.min(1080 - 40 - 500, Math.max(40, side[0] + 40)) + 50;
            const qy = Math.min(side[1] - 40, 1090 - 470) + 80 + i * 54;
            const tp: Pt = [rack[0] + (qx - rack[0]) * into, rack[1] + (qy - rack[1]) * into - Math.sin(into * Math.PI) * 90];
            return into > 0 && into < 1 ? <div key={i} style={{ position: "absolute", left: tp[0] - 14, top: tp[1] - 14, width: 28, height: 28, borderRadius: 14, background: GREEN, boxShadow: `0 0 20px ${GREEN}` }} /> : null;
          })}
          <QueueCard p={side} t={r01(F, holds - 8, holds + 6)} shown={shown} del={0} hl={Math.max(0, 1 - Math.abs(F - wf("queue", "queue") - 6) / 14)} lock={Math.max(0, 1 - Math.abs(F - wf("queue", "encrypted") - 6) / 14)} />
          <Chip x={540} y={540} t={r01(F, wf("queue", "just") - 4, wf("queue", "her", 1) + 6)} title="ONLY FOR HER" sub="Mum and Dad already have theirs" color={SIS_C} anchorRight={false} />
          <FloatPhone which="adam" {...ADAM_XY} t={1} label="ADAM'S PHONE" sub="1 grey tick" screen={adamMini(T_TICK1 + 20)} />
          <FloatPhone which="sis" {...SIS_XY} seed={2} t={r01(l, 0, 12)} label="HER PHONE" sub="flight mode" screen={<FlightScreen />} />
        </>
      );
    }}
  </HallShot>
);
const pop01 = (l: number) => (l <= 0 ? 0 : l >= 12 ? 1 : 0.4 + 0.6 * (l / 12) + Math.sin((l / 12) * Math.PI) * 0.25);

const POLICY = "If a message cannot be delivered immediately (for example, if the recipient is offline), we keep it in encrypted form on our servers for up to 30 days as we try to deliver it.";
const PolicyCard: React.FC<{ from: number }> = ({ from }) => (
  <HallShot hall="top" start={20} rate={0.4} blur={14}>
    {(_, l) => {
      const F = l + from;
      const shown = Math.round(interpolate(F, [from + 4, wf("queue", "30") - 4], [0, POLICY.length], CL));
      const hl = r01(F, wf("queue", "30") - 6, wf("queue", "days") + 4);
      const i30 = POLICY.indexOf("up to 30 days");
      const end = S.wake - 6;
      const day = Math.round(interpolate(F, [wf("queue", "30"), end], [1, 30], CL));
      const ring = interpolate(F, [wf("queue", "30"), end], [0, 1], CL);
      const txt = POLICY.slice(0, shown);
      return (
        <>
          <div style={{ position: "absolute", left: 70, right: 70, top: 640, padding: "44px 46px", borderRadius: 26, background: "rgba(236,240,244,.96)", boxShadow: "0 40px 80px rgba(0,0,0,.6)", transform: `perspective(1500px) rotateX(${(1 - r01(l, 0, 18)) * 75}deg) translateY(${(1 - r01(l, 0, 12)) * 60}px) rotate(-1.2deg)`, transformOrigin: "center bottom", opacity: r01(l, 0, 8) }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 2, color: "#3B4A56" }}>
              <Img src={staticFile("whatsapp/whatsapp.svg")} style={{ width: 46, height: 46 }} />
              WHATSAPP PRIVACY POLICY
            </div>
            <div style={{ marginTop: 22, fontFamily: SANS, fontWeight: 700, fontSize: 34, color: "#101820" }}>Undelivered Messages.</div>
            <div style={{ marginTop: 12, fontFamily: SANS, fontWeight: 500, fontSize: 36, lineHeight: 1.42, color: "#1E2A33" }}>
              {i30 >= 0 && shown > i30 ? (
                <>
                  {txt.slice(0, i30)}
                  <span style={{ background: `linear-gradient(90deg, ${GREEN}88 ${hl * 100}%, transparent ${hl * 100}%)`, borderRadius: 6, padding: "0 4px" }}>{txt.slice(i30, i30 + 13)}</span>
                  {txt.slice(i30 + 13)}
                </>
              ) : (
                txt
              )}
            </div>
          </div>
          <div style={{ position: "absolute", left: 540 - 120, top: 1260, width: 240, height: 240, opacity: r01(F, wf("queue", "30") - 4, wf("queue", "30") + 6) }}>
            <svg width={240} height={240}>
              <circle cx={120} cy={120} r={100} fill="rgba(8,13,18,.85)" stroke="#2C3D4A" strokeWidth={10} />
              <circle cx={120} cy={120} r={100} fill="none" stroke={GREEN} strokeWidth={10} strokeDasharray={628} strokeDashoffset={628 * (1 - ring)} transform="rotate(-90 120 120)" style={{ filter: `drop-shadow(0 0 8px ${GREEN})` }} />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: MONO, color: "#fff" }}>
              <div style={{ fontSize: 22, letterSpacing: 3, color: "#8FA3B3", fontWeight: 700 }}>DAY</div>
              <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1 }}>{day}</div>
            </div>
          </div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 1560, textAlign: "center", fontFamily: MONO, fontSize: 21, color: "#6E8495", letterSpacing: 1 }}>Source: WhatsApp Privacy Policy, "Undelivered Messages"</div>
        </>
      );
    }}
  </HallShot>
);

// 4 hours later: her flight lands at London Heathrow, on a real map (OpenStreetMap, credited on screen).
type MapLayer = { z: number; x0: number; y0: number; w: number; h: number };
const MAPL = MAP as unknown as Record<string, MapLayer>;
const merc = (lat: number, lon: number, z: number): Pt => {
  const n = 256 * 2 ** z;
  const s = Math.sin((lat * Math.PI) / 180);
  return [((lon + 180) / 360) * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n];
};
// Runway 09R/27L, measured from the OSM map: centreline 51.46476 N, from 0.48752 W to 0.43413 W (about 3.7 km).
const RWY = { lat: 51.46476, west: -0.48752, east: -0.43413 };
const TOUCH = -0.4405; // about 450 m past the 27L threshold
const STOP = -0.457;
// The approach: in from the north-east over south-west London, a gentle turn onto the final approach for 27L.
const chaikin = (p: [number, number][], n: number): [number, number][] => {
  let q = p;
  for (let k = 0; k < n; k++) {
    const r: [number, number][] = [q[0]];
    for (let i = 0; i < q.length - 1; i++) {
      const [a, b] = [q[i], q[i + 1]];
      r.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    r.push(q[q.length - 1]);
    q = r;
  }
  return q;
};
const APP = chaikin([[51.512, -0.312], [51.497, -0.336], [51.478, -0.356], [RWY.lat, -0.372], [RWY.lat, -0.405], [RWY.lat, TOUCH]], 4);
// cumulative length in metres-ish (mercator units at z 20) so the plane moves at a steady speed
const APP_W = APP.map(([la, lo]) => merc(la, lo, 20));
const APP_L = APP_W.reduce<number[]>((acc, p, i) => [...acc, i ? acc[i - 1] + Math.hypot(p[0] - APP_W[i - 1][0], p[1] - APP_W[i - 1][1]) : 0], []);
const along = (u: number): { ll: [number, number]; i: number } => {
  const d = Math.max(0, Math.min(1, u)) * APP_L[APP_L.length - 1];
  let i = 1;
  while (i < APP_L.length - 1 && APP_L[i] < d) i++;
  const t = (d - APP_L[i - 1]) / (APP_L[i] - APP_L[i - 1] || 1);
  return { ll: [APP[i - 1][0] + (APP[i][0] - APP[i - 1][0]) * t, APP[i - 1][1] + (APP[i][1] - APP[i - 1][1]) * t], i };
};

// A top-down airliner, nose pointing up.
const Airliner: React.FC<{ fill: string; accent: string }> = ({ fill, accent }) => (
  <svg width={140} height={140} viewBox="-70 -70 140 140" style={{ overflow: "visible" }}>
    <path d="M0 -62 C5 -62 7 -54 7 -44 L7 -12 L62 12 L62 20 L7 10 L6 40 L22 52 L22 58 L0 53 L-22 58 L-22 52 L-6 40 L-7 10 L-62 20 L-62 12 L-7 -12 L-7 -44 C-7 -54 -5 -62 0 -62 Z" fill={fill} />
    <rect x={-30} y={4} width={9} height={18} rx={4} fill={accent} />
    <rect x={21} y={4} width={9} height={18} rx={4} fill={accent} />
    <path d="M-4 -50 L4 -50 L3 -44 L-3 -44 Z" fill={accent} opacity={0.8} />
  </svg>
);

const LandingMap: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const l = useCurrentFrame();
  const F = l + from;
  const land = wf("wake", "lands") + 3;
  const u = interpolate(F, [from - 4, land], [0.08, 1], { ...CL, easing: Easing.inOut(Easing.sin) });
  const roll = r01(F, land, land + 46, Easing.out(Easing.cubic));
  const alt = 1 - u;
  const pos: [number, number] = F < land ? along(u).ll : [RWY.lat, TOUCH + (STOP - TOUCH) * roll];
  const ahead: [number, number] = F < land ? along(u + 0.01).ll : [RWY.lat, STOP - 0.01];
  // camera: starts wide over south-west London, closes in on the plane as it lands
  const Z = interpolate(F, [from, land - 6, to], [12.75, 14.3, 14.7], { ...CL, easing: INOUT });
  const lead = 0.45 * (1 - r01(F, land - 20, land + 10));
  const cLL: [number, number] = [pos[0] + (RWY.lat - pos[0]) * lead, pos[1] + (TOUCH - 0.004 - pos[1]) * lead];
  const C = merc(cLL[0], cLL[1], Z);
  const P = (lat: number, lon: number): Pt => {
    const w = merc(lat, lon, Z);
    return [w[0] - C[0] + 540, w[1] - C[1] + 1010];
  };
  const mpp = (156543.03 * Math.cos((RWY.lat * Math.PI) / 180)) / 2 ** Z; // metres per pixel
  const pp = P(...pos);
  const pa = P(...ahead);
  const hdg = (Math.atan2(pa[1] - pp[1], pa[0] - pp[0]) * 180) / Math.PI + 90;
  const rw = P(RWY.lat, RWY.west);
  const re = P(RWY.lat, RWY.east);
  const rwW = Math.max(10, 45 / mpp);
  // the trail behind the plane and the route still to fly
  const flown = APP.filter((_, i) => i <= along(u).i).map((q) => P(...q));
  const trail = [...flown, pp].map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(" ");
  const rest = APP.slice(along(u).i).map((q) => P(...q));
  const clock = Math.round(interpolate(F, [from + 2, wf("wake", "later") + 6], [14 * 60 + 32, 18 * 60 + 40], CL));
  const hh = String(Math.floor(clock / 60)).padStart(2, "0");
  const mm = String(clock % 60).padStart(2, "0");
  const touch = F - land;
  const sc = 0.95 + 0.35 * alt;
  return (
    <AbsoluteFill style={{ background: "#060B14", overflow: "hidden" }}>
      {/* the map, desaturated and tinted to the episode's night palette */}
      <AbsoluteFill style={{ filter: "grayscale(1) invert(1) contrast(1.15) brightness(1.25)" }}>
        {(["z13", "z15"] as const).map((k) => {
          const L = MAPL[k];
          const s = 2 ** (Z - L.z);
          const o = k === "z15" ? r01(Z, 13.5, 13.95) : 1;
          return o > 0 ? <Img key={k} src={staticFile(`whatsapp/map/${k}.jpg`)} style={{ position: "absolute", left: L.x0 * 256 * s - C[0] + 540, top: L.y0 * 256 * s - C[1] + 1010, width: L.w * s, height: L.h * s, opacity: o, maxWidth: "none" }} /> : null;
        })}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "#2F6DB5", mixBlendMode: "color", opacity: 0.7 }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 60% at 50% 52%, transparent 50%, rgba(3,6,12,.6) 100%)" }} />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {/* runway 27L: surface, edge lights, centreline, approach lights chasing toward the threshold */}
        <rect x={rw[0]} y={rw[1] - rwW / 2} width={re[0] - rw[0]} height={rwW} fill="rgba(200,220,245,.16)" stroke="rgba(210,230,255,.55)" strokeWidth={1.5} />
        <line x1={rw[0] + 10} y1={rw[1]} x2={re[0] - 10} y2={re[1]} stroke="rgba(235,245,255,.7)" strokeWidth={Math.max(1.5, 1 / mpp)} strokeDasharray={`${30 / mpp} ${20 / mpp}`} />
        {Array.from({ length: 40 }, (_, i) => {
          const x = rw[0] + ((re[0] - rw[0]) * i) / 39;
          return [-1, 1].map((sg) => <circle key={`${i}${sg}`} cx={x} cy={rw[1] + (sg * rwW) / 2} r={2.2} fill="#DCEBFF" opacity={0.85} />);
        })}
        {Array.from({ length: 14 }, (_, i) => {
          const d = (i + 1) * 60; // metres east of the threshold
          const q = P(RWY.lat, RWY.east + d / (111320 * Math.cos((RWY.lat * Math.PI) / 180)));
          const chase = (F * 0.9 + i) % 14 < 1.4 ? 1 : 0.35;
          return <circle key={i} cx={q[0]} cy={q[1]} r={3.4} fill="#FFFFFF" opacity={chase} style={{ filter: chase > 0.5 ? "drop-shadow(0 0 6px #fff)" : undefined }} />;
        })}
        <polyline points={rest.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(" ")} fill="none" stroke="#9FD8FF" strokeWidth={3} strokeDasharray="2 12" strokeLinecap="round" opacity={0.55 * (1 - roll)} />
        <polyline points={trail} fill="none" stroke={SIS_C} strokeWidth={5} strokeLinecap="round" opacity={0.85} style={{ filter: `drop-shadow(0 0 8px ${SIS_C})` }} />
      </svg>
      {/* runway label */}
      <div style={{ position: "absolute", left: Math.min(1040, Math.max(40 + 520, re[0])), top: rw[1] + rwW / 2 + 26, transform: "translateX(-100%)", opacity: r01(F, from + 10, from + 24), fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 3, color: "#DCEBFF", whiteSpace: "nowrap", textShadow: "0 2px 8px #000", padding: "8px 16px", borderRadius: 10, background: "rgba(8,13,18,.75)", border: "1.5px solid rgba(220,235,255,.35)" }}>
        LONDON HEATHROW · RUNWAY 27L
      </div>
      {/* the plane's shadow, then the plane */}
      <div style={{ position: "absolute", left: pp[0] + alt * 70, top: pp[1] + alt * 95, transform: `translate(-50%,-50%) rotate(${hdg}deg) scale(${sc * 0.92})`, opacity: 0.45 - 0.15 * alt, filter: `blur(${1 + alt * 3}px)` }}>
        <Airliner fill="#000" accent="#000" />
      </div>
      {alt > 0.02 ? <div style={{ position: "absolute", left: pa[0], top: pa[1], width: 160, height: 160, transform: "translate(-50%,-50%)", background: "radial-gradient(closest-side, rgba(235,245,255,.55), transparent)" }} /> : null}
      {[-1, 1].map((sg) => {
        const k = r01(touch, 0, 16);
        if (touch < 0 || k >= 1) return null;
        const back: Pt = [pp[0] + 40 + k * 50, pp[1] + sg * 16];
        return <div key={sg} style={{ position: "absolute", left: back[0], top: back[1], width: 30 + k * 60, height: 30 + k * 60, borderRadius: "50%", transform: "translate(-50%,-50%)", background: "radial-gradient(closest-side, rgba(225,232,240,.8), transparent)", opacity: 1 - k }} />;
      })}
      <div style={{ position: "absolute", left: pp[0], top: pp[1], transform: `translate(-50%,-50%) rotate(${hdg}deg) scale(${sc})`, filter: "drop-shadow(0 6px 10px rgba(0,0,0,.5))" }}>
        <Airliner fill="#EEF3F8" accent="#5C7FA8" />
      </div>
      {touch >= 0 ? (
        <div style={{ position: "absolute", left: 540, top: 1330, transform: `translate(-50%,-50%) rotate(-5deg) scale(${1.5 - 0.5 * r01(touch, 0, 8)})`, opacity: r01(touch, 0, 6), padding: "14px 34px", border: `5px solid ${SIS_C}`, borderRadius: 14, fontFamily: MONO, fontWeight: 700, fontSize: 50, letterSpacing: 6, color: "#fff", background: "rgba(8,13,18,.7)", boxShadow: `0 0 40px ${SIS_C}66`, whiteSpace: "nowrap" }}>LANDED · LHR</div>
      ) : null}
      <div style={{ position: "absolute", right: 60, top: 520, fontFamily: MONO, textAlign: "right" }}>
        <div style={{ color: "#C9D6E0", fontSize: 22, letterSpacing: 3, fontWeight: 700, textShadow: "0 2px 10px #000" }}>{F >= wf("wake", "later") ? "4 HOURS LATER" : "SIS · INBOUND"}</div>
        <div style={{ color: "#fff", fontSize: 96, fontWeight: 700, textShadow: "0 2px 18px #000" }}>{hh}:{mm}</div>
      </div>
      <div style={{ position: "absolute", left: 40, bottom: 40, fontFamily: MONO, fontSize: 20, color: "#8FA3B3", letterSpacing: 1 }}>Map data © OpenStreetMap contributors</div>
      <TopShade a={0.5} />
      <AbsoluteFill style={{ background: "#E8F2FF", opacity: interpolate(l, [to - from - 5, to - from], [0, 0.5], CL) }} />
    </AbsoluteFill>
  );
};

// She switches flight mode off and her phone reconnects.
const FlightModeOff: React.FC<{ from: number }> = ({ from }) => (
  <HallShot hall="bays" start={40} rate={0.35} blur={12}>
    {(_, l) => {
      const F = l + from;
      const press = wf("wake", "off") - 2;
      const on = F < press + 3 ? 1 : 0;
      const bars = r01(F, wf("wake", "reconnects") - 6, wf("wake", "reconnects") + 8);
      const lockIn = r01(F, wf("wake", "reconnects") + 10, wf("wake", "reconnects") + 22);
      const h = 1160;
      const x = 540 - (611 * h) / 1215 / 2;
      return (
        <>
          <FloatPhone which="sis" x={x} y={420} h={h} seed={2} t={r01(l, 0, 10)} screen={
            <>
              <ControlCentre on={on} press={Math.max(0, 1 - Math.abs(F - press - 2) / 4)} show={r01(l, 0, 10)} bars={bars} />
              <div style={{ position: "absolute", inset: 0, opacity: lockIn }}><LockScreen time="18:40" date={DATE} wake={1} note={0} notes={[]} /></div>
            </>
          } />
          <Ring p={[x + 300, 420 + 330]} t={r01(F, press, press + 14) * 1.5} color="#9FD8FF" />
          <Ripples c={[540, 1000]} l={F - wf("wake", "reconnects") + 2} s={1.3} color="#9FD8FF" />
          <Chip x={540} y={1690} t={r01(F, wf("wake", "reconnects") - 2, wf("wake", "reconnects") + 10)} title="BACK ONLINE" sub="her phone checks in with WhatsApp" color={SIS_C} anchorRight={false} big />
        </>
      );
    }}
  </HallShot>
);

const notesAt = (F: number, a: number, b: number) => [0, 1, 2, 3, 4, 5].map((i) => r01(F, a + ((b - a) * i) / 6, a + ((b - a) * i) / 6 + 8));
const HandoverDiagram: React.FC<{ from: number }> = ({ from }) => (
  <HallShot hall="orbit" start={92} rate={0.46}>
    {(an, l) => {
      const F = l + from;
      const rack = an("mid");
      const side = an("right");
      const ps = phoneTop("sis", SIS_XY.x, SIS_XY.y, SIS_XY.h);
      const pa = phoneTop("adam", ADAM_XY.x, ADAM_XY.y, ADAM_XY.h);
      const a = wf("receipt", "hands") - 4;
      const b = wf("receipt", "waiting") + 4;
      const up = r01(F, wf("receipt", "sends") - 2, wf("receipt", "back") + 6, INOUT);
      return (
        <>
          <Path a={pa} b={rack} t={1} bend={-80} o={0.5} />
          <Path a={rack} b={ps} t={1} bend={-70} color={GREEN} o={r01(F, from, from + 12)} />
          <QueueCard p={side} t={1 - r01(F, b + 30, b + 44)} shown={6} gone={interpolate(F, [a + 6, b + 6], [0, 6], CL)} del={0} hl={0} lock={0} />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const t = r01(F, a + ((b - a) * i) / 6 - 10, a + ((b - a) * i) / 6 + 6, INOUT);
            return t > 0 && t < 1 ? <Token key={i} kind="msg" p={bez(rack, ps, -70, t)} label={i < 3 ? "📷" : i === 3 ? "Just got my…" : i === 4 ? "Mum" : "Dad"} scale={0.8} /> : null;
          })}
          <Token kind="receipt" p={bez(ps, rack, 70, up)} o={up > 0 && up < 1 ? 1 : 0} label="receipt" scale={1.2} />
          <Ring p={ps} t={r01(F, b, b + 14) * 1.5} />
          <LensStreak p={[an("top")[0], an("top")[1] + 2]} o={0.8} />
          <Ripples c={[SIS_XY.x + 118, SIS_XY.y + 235]} l={F - b} s={0.62} color="#3DDC84" />
          <FloatPhone which="adam" {...ADAM_XY} t={1} label="ADAM'S PHONE" sub="1 grey tick" screen={adamMini(T_TICK1 + 20, "18:40")} />
          <FloatPhone which="sis" {...SIS_XY} seed={2} t={1} label="HER PHONE" sub="back online" screen={<LockScreen time="18:40" date={DATE} wake={1} note={0} notes={SIS_NOTES(notesAt(F, a, b))} />} />
        </>
      );
    }}
  </HallShot>
);

const Tick2Diagram: React.FC<{ from: number }> = ({ from }) => (
  <HallShot hall="approach" start={112} rate={0.4}>
    {(an, l) => {
      const F = l + from;
      const rack = an("mid");
      const top = an("top");
      const pa = phoneTop("adam", ADAM_XY.x, ADAM_XY.y, ADAM_XY.h);
      const ps = phoneTop("sis", SIS_XY.x, SIS_XY.y, SIS_XY.h);
      const go = r01(F, from + 2, T_TICK2, INOUT);
      const del = r01(F, wf("tick2", "deletes") - 2, wf("tick2", "copy") + 10);
      const who = wf("tick2", "everyone");
      return (
        <>
          <Path a={rack} b={pa} t={1} bend={80} o={0.9} />
          <Path a={rack} b={ps} t={1} bend={-70} o={0.5} />
          <Token kind="receipt" p={bez(rack, pa, 80, go)} o={go > 0 && go < 1 ? 1 : 0} label="receipt" />
          {["Mum", "Dad", "Sis"].map((n, i) => {
            const t = r01(F, who - 6 + i * 6, who + 6 + i * 6);
            return t > 0 ? (
              <div key={n} style={{ position: "absolute", left: 540 - 320 + i * 220, top: 880, width: 190, transform: `scale(${pop01((F - who + 6 - i * 6) * 1)})`, opacity: t, display: "flex", alignItems: "center", gap: 10, padding: "10px 16px", borderRadius: 40, background: "rgba(10,17,24,.9)", border: `1.5px solid ${i === 2 ? SIS_C : "#2C3D4A"}`, fontFamily: SANS, fontWeight: 600, fontSize: 30, color: "#EAF0F4" }}>
                <div style={{ width: 44, height: 44, borderRadius: 22, background: ["#3E6B5A", "#4C5E8C", "#7A5B8C"][i], display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24 }}>{n[0]}</div>
                {n}
                <TickGlyph n={2} s={0.8} />
              </div>
            ) : null;
          })}
          <QueueCard p={an("right")} t={1 - r01(F, wf("tick2", "copy") + 16, wf("tick2", "copy") + 30)} shown={6} gone={6} del={del} hl={0} lock={0} />
          <FloatPhone which="adam" {...ADAM_XY} t={1} label="ADAM'S PHONE" sub={F >= T_TICK2 ? "2 grey ticks" : "1 grey tick"} screen={adamMini(F, "18:40")} />
          <FloatPhone which="sis" {...SIS_XY} seed={2} t={1} label="HER PHONE" sub="delivered" screen={<LockScreen time="18:40" date={DATE} wake={1} note={0} notes={SIS_NOTES([1, 1, 1, 1, 1, 1])} />} />
          <Chip x={ADAM_XY.x + 250} y={ADAM_XY.y - 60} t={r01(F, T_TICK2 + 2, T_TICK2 + 12)} title="✓✓ EVERYONE HAS IT" color={GREY} />
          <LensStreak p={[top[0], top[1] + 2]} o={0.85} />
          <Burst p={[Math.min(1080 - 40 - 500, Math.max(40, an("right")[0] + 40)) + 250, Math.min(an("right")[1] - 40, 1090 - 470) + 120]} t={interpolate(F, [wf("tick2", "deletes"), wf("tick2", "deletes") + 28], [0, 1], CL)} n={40} seed={7} />
          <BigTick f={F} at={T_TICK2 - 30} n={2} to={[ADAM_XY.x + 205, ADAM_XY.y + 360]} hold={0} size={0.9} />
        </>
      );
    }}
  </HallShot>
);

// She opens the photos: the album, then the viewer swiping through the car.
const HerView: React.FC<{ from: number }> = ({ from }) => {
  const l = useCurrentFrame();
  const F = l + from;
  const open = r01(F, from, from + 10);
  const tap = wf("blue", "photos") - 2;
  const viewer = r01(F, tap + 2, tap + 12, INOUT);
  const at = interpolate(F, [wf("blue", "app") - 4, wf("blue", "app") + 6, wf("blue", "last") - 2, wf("blue", "last") + 8], [0, 1, 1, 2], { ...CL, easing: INOUT });
  const up = r01(F, wf("blue", "sends") - 2, wf("blue", "receipt") + 8, Easing.in(Easing.cubic));
  const q = Q.morning;
  const sh = screenH(q);
  const H = homog(1080, sh, q);
  const alb = H(540, sh - 250 - 176 * 2 - 160 - 16 - 830 / 2);
  const top: Pt = [(q[0][0] + q[1][0]) / 2, q[0][1] + 40];
  return (
    <AbsoluteFill>
      <Camera keys={[[0, 1.2, 540, 1100], [tap - from, 1.3, alb[0], alb[1]], [tap - from + 14, 1.42, 545, 1110], [wf("blue", "sends") - from, 1.2, 540, 1080]]} amp={0.8} over={(m) => (
        <>
          <Ring p={m(alb)} t={r01(F, tap - 4, tap + 10) * 1.5} color="#25D366" />
          <Token kind="blue" p={[m(top)[0] + up * 120, m(top)[1] - up * 760]} o={up > 0 && up < 1 ? 1 : 0} label="read receipt" scale={1.2} />
        </>
      )}>
        <Plate src="whatsapp/glass_morning.jpg" dof={DOF.morning} filter="contrast(1.08) saturate(.7) brightness(.5) hue-rotate(8deg)" />
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(20,40,80,.35), rgba(4,8,16,.25))" }} />
        <PhoneGlow q={q} a={1} color="#9FC4FF" />
        <Warp quad={q} glow={Math.max(0, 1 - Math.abs(F - tap - 6) / 6) * 0.12}>
          <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - open) * 300}px)`, opacity: open }}>
            <ChatScreen time="18:41" {...GROUP} sub="Adam, Mum, Dad, You" bubbles={[
              { text: "", out: false, time: "", divider: "6 UNREAD MESSAGES", appear: r01(F, from + 2, from + 10) },
              { text: "", out: false, time: SENT, from: "Adam", color: "#3DDC84", images: CAR_PHOTOS, appear: r01(F, from + 4, from + 14) },
              { text: TYPED, out: false, time: SENT, from: "Adam", color: "#3DDC84", appear: r01(F, from + 8, from + 18) },
              { text: "So proud of you!! ❤️❤️", out: false, time: SENT, from: "Mum", color: MUM_C, appear: r01(F, from + 12, from + 22) },
              { text: "Proper car 👏🏽 Drive safe", out: false, time: "14:33", from: "Dad", color: DAD_C, appear: r01(F, from + 16, from + 26) },
            ]} />
          </div>
          {viewer > 0 ? (
            <div style={{ position: "absolute", inset: 0, opacity: viewer, transform: `scale(${0.6 + 0.4 * viewer})` }}>
              <PhotoViewer time="18:41" at={at} zoom={1 + 0.06 * r01(F, tap, tap + 60)} />
            </div>
          ) : null}
        </Warp>
      </Camera>
      <div style={{ position: "absolute", right: 60, top: 560, fontFamily: MONO, textAlign: "right", opacity: r01(l, 2, 10) * (1 - r01(F, tap, tap + 8)) }}>
        <div style={{ color: "#C9D6E0", fontSize: 22, letterSpacing: 3, fontWeight: 700 }}>SIS · JUST LANDED</div>
        <div style={{ color: "#fff", fontSize: 76, fontWeight: 700, textShadow: "0 2px 14px #000" }}>18:41</div>
      </div>
      <TopShade a={0.6} />
    </AbsoluteFill>
  );
};

const AdamBlue: React.FC<{ from: number }> = ({ from }) => {
  const l = useCurrentFrame();
  const F = l + from;
  const TB = Math.max(T_BLUE, from + 24);
  const q = Q.night;
  const sh = screenH(q);
  const th = thread(F, { album: -99, upload: -300, text: -60, mum: -40, dad: -30, react: -20, sisTyping: TB + 4, sis1: TB + 16, sis2: TB + 40 }, F >= TB ? 3 : 2, F >= TB ? Math.max(0, 1 - (F - TB) / 14) : 0);
  const tk = homog(1080, sh, q)(...tickPt(sh, th.shift));
  return (
    <AbsoluteFill>
      <Camera keys={[[0, 1.05, 540, 1040], [TB - from - 8, 1.12, 540, 1040], [TB - from + 14, 1.55, tk[0] - 60, tk[1] - 80], [TB - from + 50, 1.35, 560, tk[1] - 40]]} amp={0.9} over={(m) => (
        <>
          <Ring p={m(tk)} t={r01(F, TB, TB + 14) * 1.5} color={BLUE} />
          <BigTick f={F} at={TB - 30} n={3} to={m(tk)} hold={0} />
          <EmojiRain F={F} at={TB + 16} o={m([540, 1150])} set={["💙", "🚗", "🙌🏽", "❤️"]} n={18} />
          <Callout p={m(tk)} c={[Math.max(440, m(tk)[0] - 220), m(tk)[1] - 230]} t={r01(F, TB + 4, TB + 20)} title="2 BLUE TICKS" sub="everyone has read it" color={BLUE} />
          <Tunnel t={l / 22} o={interpolate(l, [0, 7, 18], [1, 1, 0], CL)} color="#53BDEB" />
        </>
      )}>
        <Plate src="whatsapp/glass_night.jpg" dof={DOF.night} />
        <Bokeh />
        <PhoneGlow q={q} a={0.8} />
        <Warp quad={q}>
          <ChatScreen time="18:41" {...GROUP} sub={th.sub} subHot={th.hot} bubbles={th.b} />
        </Warp>
      </Camera>
      <TopShade a={0.5} />
    </AbsoluteFill>
  );
};

const FlashbackPov: React.FC<{ from: number }> = ({ from }) => {
  const l = useCurrentFrame();
  const F = l + from;
  const press = wf("dup", "send");
  const drop = wf("dup", "dropped");
  const evs = spread(from + 8, press + 2, CAR_KEYS);
  const st = typeState(F, evs);
  const gl = F >= drop && F < drop + 14;
  const wifi = F < drop ? 1 : 0.15 + 0.85 * (Math.floor(F / 5) % 2 === 0 && F < drop + 20 ? 1 : 0);
  const sendAt = evs[evs.length - 1][0];
  const th = thread(F, { album: -99, upload: -300, text: sendAt + 1 }, 0);
  const wi: Pt = homog(1080, screenH(Q.dealer), Q.dealer)(890, 64);
  const kb = 1 - r01(F, sendAt + 16, sendAt + 30, INOUT);
  return (
    <AbsoluteFill>
      <Camera keys={[[0, 1.25, 560, 960], [drop - from + 2, 1.12, 560, 980], [sendAt - from + 30, 1.05, 560, 1000]]} amp={1.1} over={(m) => <Callout p={m(wi)} c={[430, m(wi)[1] + 250]} t={r01(F, drop, drop + 16)} title="WI-FI DROPPED" sub="mid-send" color="#E8EEF2" />}>
        <Plate src="whatsapp/glass_dealer.jpg" dof={DOF.dealer} blur={11} filter="contrast(1.08) saturate(.4) brightness(.8)" />
        <PhoneGlow q={Q.dealer} a={0.5} />
        <Warp quad={Q.dealer}>
          <ChatScreen time={SENT} {...GROUP} wifi={wifi} typed={st.typed} caret={!st.sent && Math.floor(F / 8) % 2 === 0} sendPress={st.sendPress} kb={{ show: kb, layer: st.layer, shift: st.shift, pressed: st.pressed, sug: st.sug, sugPressed: st.sugPressed }} bubbles={th.b} />
        </Warp>
        {gl
          ? [0, 1, 2, 3, 4, 5].map((i) => {
              const y = Math.floor((Math.sin(F * 7.1 + i * 3.3) * 0.5 + 0.5) * 1700);
              const h = 40 + Math.floor((Math.sin(F * 3.7 + i) * 0.5 + 0.5) * 140);
              return <Img key={i} src={staticFile("whatsapp/glass_dealer.jpg")} style={{ position: "absolute", inset: 0, width: 1080, height: 1920, clipPath: `inset(${y}px 0 ${1920 - y - h}px 0)`, transform: `translateX(${Math.sin(F * 5.3 + i * 2) * 60}px)`, filter: i % 2 ? "hue-rotate(160deg) saturate(2.4) brightness(1.3)" : "saturate(0) brightness(1.6)", mixBlendMode: "screen", opacity: 0.85 }} />;
            })
          : null}
      </Camera>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, transparent 50%, rgba(10,30,60,.55) 100%)" }} />
      {gl ? <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(255,255,255,.07) 0 2px, transparent 2px 6px)", mixBlendMode: "screen" }} /> : null}
      <div style={{ position: "absolute", right: 60, top: 560, fontFamily: MONO, textAlign: "right", opacity: r01(F, from + 4, from + 14) * (1 - r01(F, drop, drop + 10)) }}>
        <div style={{ color: "#C9D6E0", fontSize: 22, letterSpacing: 3, fontWeight: 700 }}>REWIND · THE SHOWROOM</div>
        <div style={{ color: "#fff", fontSize: 76, fontWeight: 700 }}>{SENT}</div>
      </div>
      <TopShade a={0.55} />
    </AbsoluteFill>
  );
};

const ID = "7F3A·91C2";
const DupDiagram: React.FC<{ from: number }> = ({ from }) => (
  <HallShot hall="bays" start={0} rate={0.56}>
    {(an, l) => {
      const F = l + from;
      const rack: Pt = [an("mid")[0], Math.min(1000, an("mid")[1])];
      const pa: Pt = [-40, 1500];
      const ps = phoneTop("sis", SIS_XY.x, SIS_XY.y, SIS_XY.h);
      const a1 = r01(F, wf("dup", "sent") - 4, wf("dup", "message") + 6, INOUT);
      const a2 = r01(F, wf("dup", "twice") - 6, wf("dup", "his", 1) + 4, INOUT);
      const p1 = bez(pa, [rack[0] - 40, rack[1] - 60], -90, a1);
      const p2 = bez(pa, [rack[0] + 10, rack[1] + 170], -60, a2);
      const one = r01(F, wf("dup", "once") - 2, wf("dup", "once") + 10);
      const idg = Math.max(0, 1 - Math.abs(F - wf("dup", "id") - 8) / 16);
      const seen = r01(F, wf("dup", "id") + 2, wf("dup", "id") + 14);
      const kill = r01(F, wf("dup", "thrown") - 2, wf("dup", "away") + 10);
      const shakeX = kill > 0 && kill < 0.5 ? Math.sin(F * 2.3) * 10 : 0;
      return (
        <>
          <Token kind="dup" p={a1 >= 1 ? [rack[0] - 40, rack[1] - 60] : p1} o={a1 > 0 ? 1 - r01(F, wf("dup", "once") - 8, wf("dup", "once")) : 0} id={ID} idGlow={idg} />
          <Token kind="dup" p={[(a2 >= 1 ? rack[0] + 10 : p2[0]) + shakeX, a2 >= 1 ? rack[1] + 170 : p2[1]]} o={a2 > 0 ? 1 - r01(kill, 0.3, 0.42) : 0} scale={1 + kill * 0.15} id={ID} idGlow={idg + (F > wf("dup", "id", 1) - 4 && kill < 0.4 ? 0.8 : 0)} grey={r01(kill, 0, 0.3)} />
          <Burst p={[rack[0] + 10, rack[1] + 170]} t={interpolate(F, [wf("dup", "thrown") + 4, wf("dup", "thrown") + 34], [0, 1], CL)} n={56} seed={21} colors={["#A9B4BC", "#3DDC84", "#E8EEF2", "#5C6B77"]} />
          {kill > 0.3 && kill < 1 ? (
            <div style={{ position: "absolute", left: rack[0] + 10, top: rack[1] + 170, transform: `translate(-50%,-50%) rotate(-8deg) scale(${1.4 - r01(kill, 0.3, 0.55) * 0.4})`, opacity: r01(kill, 0.3, 0.45), padding: "10px 22px", border: "4px solid #E8EEF2", borderRadius: 10, fontFamily: MONO, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: "#E8EEF2", background: "rgba(8,13,18,.7)" }}>DUPLICATE · DROPPED</div>
          ) : null}
          <div style={{ position: "absolute", right: 46, top: 560, width: 330, opacity: seen, transform: `translateX(${(1 - seen) * 40}px)`, borderRadius: 18, background: "rgba(10,17,24,.9)", border: "1.5px solid #2C3D4A", fontFamily: MONO, overflow: "hidden" }}>
            <div style={{ padding: "12px 18px", background: "#13202A", color: "#9FB3C4", fontSize: 21, letterSpacing: 3 }}>SEEN IDS</div>
            {["2C81·E07B", "A9D4·3F16", ID].map((x, i) => (
              <div key={x} style={{ padding: "10px 18px", color: i === 2 ? "#fff" : "#6E8495", fontSize: 24, fontWeight: 700, letterSpacing: 2, display: "flex", justifyContent: "space-between", background: i === 2 && F > wf("dup", "id", 1) - 4 ? `${GREEN}${Math.round(40 * (kill > 0 ? 1 : 0.6)).toString(16).padStart(2, "0")}` : undefined }}>
                {x}
                {i === 2 ? <span style={{ color: GREEN }}>✓</span> : null}
              </div>
            ))}
          </div>
          <Path a={[rack[0], rack[1] + 40]} b={ps} t={r01(F, wf("dup", "family") - 4, wf("dup", "got") + 4)} bend={-60} />
          <FloatPhone which="sis" {...SIS_XY} seed={2} t={r01(F, wf("dup", "family") - 8, wf("dup", "family") + 4)} label="EVERY PHONE" sub={one > 0 ? "gets it once" : ""} screen={<ChatScreen time={SENT} {...GROUP} bubbles={[{ text: TYPED, out: false, time: SENT, from: "Adam", color: "#3DDC84", appear: one }]} />} />
          <Chip x={130} y={1520} t={r01(F, wf("dup", "twice") - 2, wf("dup", "twice") + 10) * (1 - r01(F, wf("dup", "once"), wf("dup", "once") + 8))} title="SENT TWICE" sub="same ID on both" color="#E8EEF2" />
          <div style={{ position: "absolute", left: 0, right: 0, top: 1740, textAlign: "center", fontFamily: MONO, fontSize: 20, color: "#6E8495", letterSpacing: 1, opacity: seen }}>Illustration: message IDs shown are examples</div>
        </>
      );
    }}
  </HallShot>
);

const CIPHER = "9f 3a c1 7e 02 b8 d4 6f a1 5c e9 30 7b 44 d2 8e";
const HEX = "0123456789abcdef";
// The car photo breaking into encrypted blocks.
const Mosaic: React.FC<{ t: number; w: number; h: number }> = ({ t, w, h }) => {
  const cols = 8;
  const rows = 6;
  return (
    <div style={{ position: "relative", width: w, height: h, borderRadius: 14, overflow: "hidden", flexShrink: 0 }}>
      <Img src={staticFile(CAR.front)} style={{ width: w, height: h, objectFit: "cover" }} />
      {Array.from({ length: cols * rows }, (_, i) => {
        const r = rnd(i * 7 + 3);
        const k = r01(t, r * 0.7, r * 0.7 + 0.3);
        if (k <= 0) return null;
        const x = (i % cols) * (w / cols);
        const y = Math.floor(i / cols) * (h / rows);
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, width: w / cols + 0.5, height: h / rows + 0.5, background: `rgba(9,26,19,${k})`, color: GREEN, fontFamily: MONO, fontWeight: 700, fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center", transform: `rotateY(${(1 - k) * 90}deg)` }}>
            {k > 0.5 ? HEX[Math.floor(rnd(i) * 16)] + HEX[Math.floor(rnd(i + 99) * 16)] : ""}
          </div>
        );
      })}
    </div>
  );
};
const CryptoDiagram: React.FC<{ from: number }> = ({ from }) => (
  <HallShot hall="top" start={0} rate={0.5}>
    {(an, l) => {
      const F = l + from;
      const rack = an("mid");
      const scr = r01(F, wf("crypto", "never") - 2, wf("crypto", "car") + 8);
      const scan = interpolate(F, [wf("crypto", "never") - 2, wf("crypto", "car") + 18], [0, 1], CL);
      const who = Math.max(0, 1 - Math.abs(F - wf("crypto", "who") - 8) / 18);
      const n = Math.round(scr * TYPED.length);
      const body = scr <= 0 ? TYPED : scr >= 1 ? CIPHER : CIPHER.slice(0, n * 3) + TYPED.slice(n);
      const cx = Math.max(330, Math.min(750, rack[0]));
      const cy = Math.max(760, Math.min(1000, rack[1]));
      const chips: [string, string][] = [["END-TO-END ENCRYPTED", "encrypted"], ["ON BY DEFAULT SINCE APRIL 2016", "default"], ["SIGNAL PROTOCOL", "signal"]];
      const snap = r01(F, wf("crypto", "never") - 6, wf("crypto", "never") + 2, Easing.in(Easing.cubic));
      return (
        <>
          <CodeRain o={0.5 * r01(l, 0, 24)} />
          <LensStreak p={[an("top")[0], an("top")[1] + 2]} o={0.8} />
          <div style={{ position: "absolute", left: cx - 330, top: cy - 170, width: 660, borderRadius: 24, background: "rgba(10,17,24,.92)", border: `2px solid ${GREEN}88`, boxShadow: `0 0 40px ${GREEN}33, 0 30px 60px rgba(0,0,0,.6)`, overflow: "hidden", opacity: r01(l, 2, 14), transform: `translateY(${(1 - r01(l, 2, 16)) * 50}px)` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 24px", background: "#13202A", fontFamily: MONO, fontWeight: 700, fontSize: 26, letterSpacing: 3 }}>
              <span style={{ color: who ? "#fff" : "#C9D6E0", textShadow: who ? `0 0 ${16 * who}px ${GREEN}` : undefined, background: who ? `${GREEN}${Math.round(60 * who).toString(16).padStart(2, "0")}` : undefined, borderRadius: 6, padding: "2px 8px" }}>TO: FAMILY GROUP</span>
              <span style={{ color: "#6E8495" }}>FROM: ADAM</span>
            </div>
            <div style={{ padding: "22px 24px 26px", display: "flex", alignItems: "center", gap: 20 }}>
              <Mosaic t={scr} w={230} h={172} />
              <div style={{ display: "flex", flexDirection: "column", gap: 14, minWidth: 0 }}>
                <span style={{ width: 52, height: 52, borderRadius: 14, background: "#0E3B28", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width={24} height={28} viewBox="0 0 26 30" style={{ overflow: "visible", filter: snap >= 1 ? `drop-shadow(0 0 ${10 * Math.max(0, 1 - (F - wf("crypto", "never") - 2) / 14)}px ${GREEN})` : undefined }}><rect x={2} y={13} width={22} height={15} rx={4} fill={GREEN} /><path d="M7 13V9a6 6 0 0 1 12 0v4" fill="none" stroke={GREEN} strokeWidth={3.2} transform={`translate(0 ${-7 * (1 - snap)})`} /></svg>
                </span>
                <span style={{ fontFamily: scr > 0.5 ? MONO : SANS, fontWeight: 600, fontSize: scr > 0.5 ? 26 : 34, color: scr > 0.5 ? "#7FB89A" : "#EAF0F4", letterSpacing: scr > 0.5 ? 1 : 0, wordBreak: "break-all" }}>{body}</span>
              </div>
            </div>
            {scan > 0 && scan < 1 ? <div style={{ position: "absolute", left: 0, right: 0, top: `${scan * 100}%`, height: 4, background: GREEN, boxShadow: `0 0 20px ${GREEN}` }} /> : null}
          </div>
          <Chip x={cx - 310} y={cy - 220} t={r01(F, wf("crypto", "saw") + 2, wf("crypto", "car") + 12) * (1 - r01(F, wf("crypto", "whatsapp") - 4, wf("crypto", "whatsapp") + 6))} title="SERVER CAN'T SEE IT" sub="photos and text are encrypted" color={GREY} />
          {chips.map(([t, w], i) => (
            <Chip key={t} x={90} y={1230 + i * 92} t={r01(F, wf("crypto", w) - 4, wf("crypto", w) + 8)} title={t} />
          ))}
          <div style={{ position: "absolute", left: 0, right: 0, top: 1560, textAlign: "center", fontFamily: MONO, fontSize: 20, color: "#6E8495", letterSpacing: 1, opacity: r01(F, wf("crypto", "default"), wf("crypto", "default") + 10) }}>Sources: WhatsApp blog, 5 April 2016; WhatsApp Encryption Overview</div>
        </>
      );
    }}
  </HallShot>
);

const RecapCard: React.FC<{ from: number }> = ({ from }) => {
  const l = useCurrentFrame();
  const F = l + from;
  const rows: [0 | 1 | 2 | 3, string, string, string][] = [
    [1, "1 GREY TICK", "reached WhatsApp's server", "stuck"],
    [2, "2 GREY TICKS", "everyone in the group has it", "know"],
    [3, "2 BLUE TICKS", "everyone has read it", "looking"],
  ];
  const stamp = r01(F, wf("recap", "receipt") - 2, wf("recap", "receipt") + 10);
  const prog = r01(F, wf("recap", "together") - 4, wf("recap", "got") + 6, INOUT);
  return (
    <AbsoluteFill>
      <Camera keys={[[0, 1.1, 540, 1000], [300, 1.18, 540, 980]]} amp={0.6} blur={16}>
        <Plate src="whatsapp/glass_dealer.jpg" filter="brightness(.45) saturate(.8)" />
      </Camera>
      <AbsoluteFill style={{ background: "linear-gradient(rgba(4,7,12,.55), rgba(4,7,12,.35))" }} />
      <div style={{ position: "absolute", left: 70, right: 70, top: 600 }}>
        {rows.map(([n, t, s, w], i) => {
          const a = r01(F, wf("recap", w) - 4, wf("recap", w) + 10);
          return (
            <div key={t} style={{ display: "flex", alignItems: "center", gap: 30, padding: "30px 34px", marginBottom: 26, borderRadius: 24, background: "rgba(10,17,24,.9)", border: `1.5px solid ${n === 3 ? BLUE : "#2C3D4A"}`, opacity: Math.min(1, a * 2), transform: `perspective(1400px) rotateX(${(1 - a) * -88}deg) translateY(${(1 - a) * 40}px)`, transformOrigin: "center top", position: "relative", boxShadow: n === 3 ? `0 0 ${30 * a}px ${BLUE}44` : undefined }}>
              <div style={{ width: 120, display: "flex", justifyContent: "center" }}>
                <DrawTick n={n as 1 | 2 | 3} t={r01(F, wf("recap", w) + 2, wf("recap", w) + 18)} w={n === 1 ? 92 : 112} />
              </div>
              <div>
                <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 34, letterSpacing: 2, color: n === 3 ? BLUE : "#fff" }}>{t}</div>
                <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 34, color: "#B9C7D3", marginTop: 4 }}>{s}</div>
              </div>
              <div style={{ position: "absolute", right: 26, top: "50%", transform: `translateY(-50%) rotate(-6deg) scale(${1.5 - 0.5 * r01(stamp, i * 0.15, i * 0.15 + 0.4)})`, opacity: r01(stamp, i * 0.15, i * 0.15 + 0.3), padding: "6px 14px", border: `3px solid ${GREEN}`, borderRadius: 8, fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 3, color: GREEN, background: "rgba(10,17,24,.9)" }}>RECEIPT</div>
            </div>
          );
        })}
        <div style={{ position: "relative", height: 70, marginTop: 30, opacity: r01(F, wf("recap", "together") - 6, wf("recap", "together") + 4) }}>
          <div style={{ position: "absolute", left: 40, right: 40, top: 30, height: 8, borderRadius: 4, background: "#22313C" }} />
          <div style={{ position: "absolute", left: 40, width: `calc((100% - 80px) * ${prog})`, top: 30, height: 8, borderRadius: 4, background: `linear-gradient(90deg, ${GREY}, ${GREEN}, ${BLUE})`, boxShadow: `0 0 16px ${GREEN}` }} />
          {["SENT", "DELIVERED", "READ"].map((x, i) => (
            <div key={x} style={{ position: "absolute", left: `calc(40px + (100% - 80px) * ${i / 2})`, top: 0, transform: "translateX(-50%)", textAlign: "center" }}>
              <div style={{ width: 22, height: 22, margin: "23px auto 0", borderRadius: 11, background: prog >= i / 2 ? (i === 2 ? BLUE : i === 1 ? GREEN : GREY) : "#22313C" }} />
              <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 20, letterSpacing: 2, color: "#9FB3C4", marginTop: 10 }}>{x}</div>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---- the cut ----
const CUTS = {
  hookPov: [0, T_HOOK_CUT],
  hookHall: [T_HOOK_CUT, S.send],
  send: [S.send, S.server],
  server: [S.server, S.info],
  info: [S.info, S.queue],
  queue: [S.queue, wf("queue", "whatsapp")],
  policy: [wf("queue", "whatsapp"), S.wake],
  flight: [S.wake, wf("wake", "switches") + 2],
  flightOff: [wf("wake", "switches") + 2, S.receipt],
  handover: [S.receipt, S.tick2],
  tick2: [S.tick2, S.blue],
  herView: [S.blue, wf("blue", "and")],
  adamBlue: [wf("blue", "and"), S.dup],
  flash: [S.dup, wf("dup", "so")],
  dup: [wf("dup", "so"), S.crypto],
  crypto: [S.crypto, S.recap],
  recap: [S.recap, OUTRO[0]],
} as const;

const KEYS_SFX: [string, number, number][] = [...EVS_SEND, ...spread(S.dup + 8, wf("dup", "send") + 2, CAR_KEYS)].filter(([, k]) => k !== "SEND").map(([at]) => ["click", at, 0.14]);
const SFX: [string, number, number][] = [
  ...KEYS_SFX,
  ...PICK.map((at): [string, number, number] => ["click", at, 0.3]),
  ["whoosh", wf("hook", "m4") + 4, 0.4],
  ["kick", wf("hook", "m4") + 24, 0.3],
  ["boom", wf("hook", "tick") + 4, 0.25],
  ["tick", wf("hook", "tick") + 4, 0.35],
  ["whoosh", T_HOOK_CUT - 4, 0.4],
  ["whoosh", S.send - 4, 0.3],
  ["click", T_PHOTOS - 2, 0.5],
  ["whoosh", T_PHOTOS + 2, 0.25],
  ["click", T_SEND, 0.5],
  ["tick", T_TICK1, 0.4],
  ["notify", ADAM_T.mum!, 0.35],
  ["ding", ADAM_T.dad!, 0.25],
  ["riser", S.server - 26, 0.35],
  ["kick", S.server, 0.45],
  ["whoosh", S.server + 2, 0.5],
  ["tick", wf("server", "phone") + 8, 0.45],
  ["whoosh", S.info - 4, 0.3],
  ["whoosh", wf("info", "plane"), 0.35],
  ["whoosh", S.queue - 4, 0.3],
  ["lock", wf("queue", "encrypted"), 0.4],
  ["whoosh", CUTS.policy[0] - 4, 0.3],
  ["riser", S.wake - 10, 0.25],
  ["boom", wf("wake", "lands") + 4, 0.3],
  ["stamp", wf("wake", "lands") + 4, 0.35],
  ["whoosh", CUTS.flightOff[0] - 4, 0.3],
  ["click", wf("wake", "off"), 0.5],
  ["notify", wf("wake", "reconnects"), 0.35],
  ["whoosh", CUTS.handover[0] - 4, 0.35],
  ["notify", wf("receipt", "waiting"), 0.45],
  ["tick", wf("receipt", "back"), 0.35],
  ["tick", T_TICK2, 0.5],
  ["stamp", wf("tick2", "deletes"), 0.35],
  ["whoosh", S.blue - 4, 0.3],
  ["click", wf("blue", "photos") - 2, 0.45],
  ["whoosh", wf("blue", "app") - 2, 0.25],
  ["whoosh", CUTS.adamBlue[0], 0.45],
  ["ding", T_BLUE, 0.5],
  ["notify", Math.max(T_BLUE, CUTS.adamBlue[0] + 24) + 16, 0.35],
  ["glitch", S.dup - 2, 0.35],
  ["glitch", wf("dup", "dropped"), 0.45],
  ["denied", wf("dup", "dropped"), 0.3],
  ["click", wf("dup", "send"), 0.45],
  ["whoosh", CUTS.dup[0] - 4, 0.35],
  ["powerdown", wf("dup", "thrown") + 4, 0.3],
  ["stamp", wf("dup", "away"), 0.5],
  ["whoosh", S.crypto - 4, 0.3],
  ["lock", wf("crypto", "car"), 0.45],
  ["whoosh", S.recap - 4, 0.3],
  ["stamp", wf("recap", "receipt"), 0.35],
];

export const WhatsAppEpisode: React.FC<{ handle?: string }> = ({ handle = BRAND.socialHandle }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Fonts />
    <Shot name="hook: first car, stuck on one tick" from={CUTS.hookPov[0]} to={CUTS.hookPov[1]}><HookPov /></Shot>
    <Shot seed={1} name="hook: what that tick means" from={CUTS.hookHall[0]} to={CUTS.hookHall[1]}>
      <HallShot hall="approach" start={0} rate={0.9}>
        {(an, l) => <Chip x={an("top")[0] - 20} y={an("top")[1] - 70} t={r01(l + CUTS.hookHall[0], wf("hook", "means") - 6, wf("hook", "means") + 6)} title="WhatsApp server" logo big />}
      </HallShot>
    </Shot>
    <Shot name="dealership: photos + text" from={CUTS.send[0]} to={CUTS.send[1]}><SendPov from={CUTS.send[0]} /></Shot>
    <Shot name="server answers: 1 tick" from={CUTS.server[0]} to={CUTS.server[1]} fx="none"><ServerDiagram from={CUTS.server[0]} /></Shot>
    <Shot seed={30} name="message info" from={CUTS.info[0]} to={CUTS.info[1]}><InfoPov from={CUTS.info[0]} /></Shot>
    <Shot seed={4} name="queue for her" from={CUTS.queue[0]} to={CUTS.queue[1]}><QueueDiagram from={CUTS.queue[0]} /></Shot>
    <Shot seed={7} name="30 days" from={CUTS.policy[0]} to={CUTS.policy[1]}><PolicyCard from={CUTS.policy[0]} /></Shot>
    <Shot seed={10} name="4 hours later: landed" from={CUTS.flight[0]} to={CUTS.flight[1]}><LandingMap from={CUTS.flight[0]} to={CUTS.flight[1]} /></Shot>
    <Shot seed={12} name="flight mode off" from={CUTS.flightOff[0]} to={CUTS.flightOff[1]}><FlightModeOff from={CUTS.flightOff[0]} /></Shot>
    <Shot seed={13} name="handover + receipt" from={CUTS.handover[0]} to={CUTS.handover[1]}><HandoverDiagram from={CUTS.handover[0]} /></Shot>
    <Shot seed={16} name="tick 2, copies deleted" from={CUTS.tick2[0]} to={CUTS.tick2[1]}><Tick2Diagram from={CUTS.tick2[0]} /></Shot>
    <Shot seed={19} name="she opens the photos" from={CUTS.herView[0]} to={CUTS.herView[1]}><HerView from={CUTS.herView[0]} /></Shot>
    <Shot name="blue ticks" from={CUTS.adamBlue[0]} to={CUTS.adamBlue[1]} fx="none"><AdamBlue from={CUTS.adamBlue[0]} /></Shot>
    <Shot seed={22} name="rewind: wi-fi drops" from={CUTS.flash[0]} to={CUTS.flash[1]}><FlashbackPov from={CUTS.flash[0]} /></Shot>
    <Shot seed={25} name="duplicate dropped" from={CUTS.dup[0]} to={CUTS.dup[1]}><DupDiagram from={CUTS.dup[0]} /></Shot>
    <Shot seed={28} name="never saw the car" from={CUTS.crypto[0]} to={CUTS.crypto[1]}><CryptoDiagram from={CUTS.crypto[0]} /></Shot>
    <Shot seed={31} name="recap" from={CUTS.recap[0]} to={CUTS.recap[1]}><RecapCard from={CUTS.recap[0]} /></Shot>
    <Sequence name="outro" from={OUTRO[0]} durationInFrames={OUTRO[1] - OUTRO[0]}>
      <PaletteContext.Provider value={{ ...PALETTES.midnight, danger: GREEN }}>
      <CaseClosed
        accent={GREEN}
        label="CASE FILE #011"
        next={<>Follow for <span style={{ color: GREEN }}>the next case file</span></>}
        disclaimer="Not affiliated with or endorsed by WhatsApp, Meta or BMW. WhatsApp and its logo belong to Meta Platforms, Inc.; BMW is a trademark of BMW AG. Car pictures are original AI-generated illustrations. Showroom and phone scenes are illustrations. Map data © OpenStreetMap contributors. Emoji: Twemoji, CC BY 4.0."
      />
      </PaletteContext.Provider>
    </Sequence>
    <Sequence name="follow" from={FOLLOW[0]} durationInFrames={FOLLOW[1] - FOLLOW[0]}>
      <FollowCard handle={handle} />
    </Sequence>
    <Grain />
    <Captions />
    {SFX.filter(([, , v]) => v > 0).map(([name, at, vol], i) => (
      <Sequence key={i} from={Math.max(0, Math.round(at))} durationInFrames={60}>
        <Audio src={staticFile(`audio/${name}.wav`)} volume={vol} />
      </Sequence>
    ))}
    <Audio name="Music bed" src={staticFile("audio/music.wav")} loop volume={(fr) => interpolate(fr, [0, 8, VO_END, VO_END + 20, WA_FRAMES - 40, WA_FRAMES], [0, 0.3, 0.3, 0.36, 0.36, 0], CL)} />
  </AbsoluteFill>
);
