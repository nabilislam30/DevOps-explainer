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
// Logo: official WhatsApp logo (Wikimedia Commons), nominative use; disclaimer on the closing card.
// Phone plates: vidIQ image generation (green screens); server and phones: Blender on the Mac.
import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CaseClosed } from "../../components/CaseClosed";
import { FollowCard } from "../../components/FollowCard";
import { BRAND } from "../../brand";
import { PaletteContext, PALETTES } from "../../palettes";
import { ChatScreen, InfoScreen, LockScreen, Rich, TickGlyph, matrix3d, Pt, Quad, quadAspect, shrink, UI_SANS, Warp, Bubble } from "./waui";
import { BigTick, Burst, CodeRain, DrawTick, LensStreak, LightLeak, Rays, Ripples, Tunnel } from "./fx";
import { VO_CHUNKS, VO_END, VO_START, VO_WORDS } from "./vo";
import HALL_APPROACH from "./hall_approach.json";
import HALL_ORBIT from "./hall_orbit.json";
import HALL_TOP from "./hall_top.json";
import HALL_BAYS from "./hall_bays.json";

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
};
const PHONE = {
  adam: { img: "whatsapp/phone_adam.png", w: 615, h: 1215, q: [[32.7, 12.7], [556.4, 29.8], [605.2, 1160.7], [73.0, 1203.9]] as Quad },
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
const noteIcon = (q: Quad): Pt => homog(1080, screenH(q), q)(146, 1278);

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
const clampX = (x: number) => Math.max(60, Math.min(800, x));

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
        <span>{label ?? (kind === "msg" || kind === "dup" ? "Happy birthday!" : "receipt")}</span>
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
  const q = shrink(P.q.map(([a, b]) => [a * k, b * k]) as Quad, 0.985);
  if (t <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y + bob + (1 - t) * 80, width: P.w * k, height: h, opacity: t, transform: `rotate(${Math.sin(f * 0.031 + seed) * 1.2}deg)` }}>
      <Img src={staticFile(P.img)} style={{ position: "absolute", inset: 0, width: P.w * k, height: h, filter: "drop-shadow(0 26px 30px rgba(0,0,0,.75))" }} />
      <Warp quad={q}>{screen}</Warp>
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
  ["hook", "single", 0], ["hook", "grey", 0], ["hook", "tick", 0],
  ["send", "happy", 0], ["send", "birthday", 0], ["send", "1", 0], ["send", "grey", 0], ["send", "tick", 0],
  ["server", "server", 0], ["queue", "off", 0], ["queue", "encrypted", 0], ["queue", "queue", 0], ["queue", "30", 0], ["queue", "days", 0],
  ["wake", "on", 0], ["receipt", "notification", 0], ["receipt", "receipt", 0],
  ["tick2", "tick", 0], ["tick2", "number", 0], ["tick2", "2", 0], ["tick2", "deletes", 0],
  ["blue", "blue", 0], ["dup", "wi-fi", 0], ["dup", "dropped", 0], ["dup", "twice", 0], ["dup", "just", 0], ["dup", "one", 0], ["dup", "id", 0], ["dup", "id", 1], ["dup", "thrown", 0], ["dup", "away", 0],
  ["crypto", "never", 0], ["crypto", "read", 0], ["crypto", "a", 0], ["crypto", "word", 0], ["crypto", "signal", 0], ["crypto", "protocol", 0], ["crypto", "who", 0],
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
const DOF = { night: [545, 1030, 440, 780] as [number, number, number, number], bed: [537, 1040, 400, 720] as [number, number, number, number], morning: [543, 1120, 430, 800] as [number, number, number, number] };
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
const TYPED = "Happy birthday Sis! 🎂";
// Typing on the keyboard: "Happy b", tap the "birthday" suggestion, switch to symbols for "!", send.
type KEv = [number, string];
const typingEvents = (a: number, b: number): KEv[] =>
  ([[0, "H"], [0.06, "a"], [0.11, "p"], [0.15, "p"], [0.2, "y"], [0.25, " "], [0.31, "b"], [0.39, "SUG"], [0.47, "S"], [0.52, "i"], [0.57, "s"], [0.65, "123"], [0.72, "!"], [0.8, "EMO"], [0.93, "SEND"]] as [number, string][]).map(([u, k]) => [Math.round(a + u * (b - a)), k]);
const typeState = (F: number, evs: KEv[]) => {
  let typed = "";
  let layer: "abc" | "123" = "abc";
  let lastSug = false;
  let pressed: string | undefined;
  let sugPressed: number | undefined;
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
    } else if (k === "EMO") {
      typed += " 🎂";
      if (down) pressed = "emoji";
    } else if (k === "SUG") {
      typed = typed.replace(/\S*$/, "") + "birthday ";
      lastSug = true;
      if (down) sugPressed = 1;
    } else {
      if (lastSug && /[!?.,]/.test(k) && typed.endsWith(" ")) typed = typed.slice(0, -1);
      typed += k;
      lastSug = false;
      if (down) pressed = k === " " ? " " : k.toLowerCase();
    }
  }
  const word = typed.split(" ").pop() ?? "";
  const sug: string[] = typed === "" ? ["I", "The", "I'm"] : typed.endsWith("!") ? ["I", "Love", "Hope"] : /birthday $/.test(typed) ? ["Sis", "to", "my"] : /birthday S/.test(typed) ? [`"${word}"`, "Sister", "So"] : word === "" ? ["birthday", "New", "to"] : !typed.includes(" ") ? [`"${word}"`, "Happy", "Hey"] : [`"${word}"`, "birthday", "be"];
  if (sugPressed !== undefined) sug.splice(0, 3, '"b"', "birthday", "be"); // the tapped suggestion stays lit
  const shift = typed === "" || (typed.length === 1 && F < evs[0][0] + 5);
  const sendAt = evs[evs.length - 1][0];
  return { typed, layer, pressed, sugPressed, sug, shift, sent, sendPress: Math.max(0, 1 - Math.abs(F - sendAt - 2) / 4) };
};
const sentBubble = (ticks: 0 | 1 | 2 | 3, appear = 1, pulse = 0, react?: number): Bubble => ({ text: TYPED, out: true, time: "23:59", ticks, appear, pulse, react: react ? "❤️" : undefined, reactPop: react });
// The family group around Adam's message: Mum typing, Mum's reply and heart, Dad's cakes, later Sis.
const MUM_C = "#53BDEB";
const DAD_C = "#3DDC84";
const SIS_C = "#B49CFF";
const family = (F: number, t: { typing: number; mum: number; dad: number; sis?: number }, ticks: 0 | 1 | 2 | 3, pulse = 0, adamAppear = 1) => {
  const mum = r01(F, t.mum, t.mum + 10);
  const dad = r01(F, t.dad, t.dad + 10);
  const sis = t.sis ? r01(F, t.sis, t.sis + 10) : 0;
  const react = r01(F, t.mum + 10, t.mum + 20);
  const typing = F >= t.typing && F < t.mum;
  const b: Bubble[] = [sentBubble(ticks, adamAppear, pulse, react)];
  if (typing) b.push({ text: "", out: false, time: "", typing: F, appear: r01(F, t.typing, t.typing + 8) });
  if (mum > 0) b.push({ text: "Happy birthday darling!! ❤️🎉", out: false, time: "00:00", from: "Mum", color: MUM_C, appear: mum });
  if (dad > 0) b.push({ text: "🎂🎂🎂", out: false, time: "00:00", from: "Dad", color: DAD_C, appear: dad });
  if (sis > 0) b.push({ text: "Thank you all 🥰❤️", out: false, time: "07:06", from: "Sis", color: SIS_C, appear: sis });
  const shift = 40 * react + (typing ? 114 : 0) + 172 * Math.min(1, mum) + 172 * Math.min(1, dad) + 172 * Math.min(1, sis);
  return { b, shift };
};
const GROUP = { name: "Family 🏡", sub: "Mum, Dad, Sis, You" };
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
const adamTicks = (F: number): 0 | 1 | 2 | 3 => (F < T_TICK2 ? 1 : F < T_BLUE ? 2 : 3);

// ---- key moments (absolute frames) ----
const T_HOOK_CUT = wf("hook", "here's");
const T_SEND = wf("send", "birthday") + 4;
const T_TICK1 = wf("send", "lands");
const EVS_SEND = typingEvents(S.send + 4, T_SEND - 1);
const T_PUNCH = wf("send", "it", 1);
const T_TICK2 = wf("tick2", "2") - 6;
const T_BLUE = wf("blue", "turn");

const HookPov: React.FC = () => {
  const f = useCurrentFrame();
  const shH = screenH(Q.night);
  const fh = family(9999, { typing: -99, mum: -60, dad: -40 }, 1);
  const tk = homog(1080, shH, Q.night)(975, shH - 296 - fh.shift);
  const land = wf("hook", "tick") + 4;
  const reveal = r01(f, land - 18, land + 6);
  return (
    <AbsoluteFill>
      <Camera keys={[[0, 2.9, tk[0] - 60, tk[1]], [land - 10, 2.6, tk[0] - 60, tk[1]], [T_HOOK_CUT - 8, 1.16, 560, 1060]]} amp={0.6} over={(m) => (
        <>
          <AbsoluteFill style={{ background: "#020407", opacity: 1 - reveal }} />
          <BigTick f={f} at={6} n={1} to={m(tk)} hold={land - 6 - 30} size={1.15} />
          <Ring p={m(tk)} t={r01(f, land, land + 14) * 1.5} color={GREY} />
        </>
      )}>
        <Plate src="whatsapp/glass_night.jpg" dof={DOF.night} />
        <Bokeh />
        <PhoneGlow q={Q.night} a={0.8} />
        <Warp quad={Q.night} sweep={interpolate(f, [90, 140], [0, 1], CL)}>
          <ChatScreen time="00:01" {...GROUP} bubbles={fh.b} />
        </Warp>
      </Camera>
      <TopShade a={0.5} />
      <AbsoluteFill style={{ background: "#E8FFF2", opacity: interpolate(f, [T_HOOK_CUT - 5, T_HOOK_CUT], [0, 0.7], CL) }} />
    </AbsoluteFill>
  );
};

// Adam's clock racing to midnight.
const MidnightClock: React.FC<{ F: number; a: number; b: number; hideAt: number }> = ({ F, a, b, hideAt }) => {
  const o = r01(F, a, a + 8) * (1 - r01(F, hideAt, hideAt + 8));
  if (o <= 0) return null;
  const sec = Math.floor(interpolate(F, [a, b], [86400 - 29, 86400], CL)) % 86400;
  const two = (n: number) => String(n).padStart(2, "0");
  const hit = F >= b;
  const fl = hit ? Math.max(0, 1 - (F - b) / 16) : 0;
  return (
    <div style={{ position: "absolute", right: 52, top: 560, textAlign: "right", fontFamily: MONO, opacity: o }}>
      <div style={{ color: hit ? GREEN : "#8FA3B3", fontSize: 22, letterSpacing: 3, fontWeight: 700 }}>{hit ? "MIDNIGHT" : "ADAM'S CLOCK"}</div>
      <div style={{ color: hit ? GREEN : "#fff", fontSize: 72, fontWeight: 700, textShadow: hit ? `0 0 ${10 + 30 * fl}px ${GREEN}` : "0 2px 14px #000", transform: `scale(${1 + fl * 0.14})`, transformOrigin: "right center" }}>
        {two(Math.floor(sec / 3600))}:{two(Math.floor((sec % 3600) / 60))}:<span style={{ opacity: 0.8 }}>{two(sec % 60)}</span>
      </div>
    </div>
  );
};

const SendPov: React.FC<{ from: number }> = ({ from }) => {
  const l = useCurrentFrame();
  const F = l + from;
  const st = typeState(F, EVS_SEND);
  const sendAt = EVS_SEND[EVS_SEND.length - 1][0];
  const appear = r01(F, sendAt + 1, sendAt + 13);
  const ticks: 0 | 1 = F < T_TICK1 ? 0 : 1;
  const kbShow = 1 - r01(F, T_TICK1 + 6, T_TICK1 + 22, INOUT);
  const sh = screenH(Q.night);
  const NT = { typing: T_TICK1 + 2, mum: wf("send", "midnight") + 2, dad: T_PUNCH - 6 };
  const fam = family(F, NT, ticks, F >= T_TICK1 ? Math.max(0, 1 - (F - T_TICK1) / 10) * 0.5 : 0, appear);
  const tk = homog(1080, sh, Q.night)(975, sh - 296 - fam.shift);
  const kf = homog(1080, sh, Q.night)(540, sh - 600);
  const zEnd = S.server - from;
  const bigAt = wf("send", "grey") - 14;
  return (
    <AbsoluteFill>
      <Camera
        keys={[[0, 1.3, 560, 1000], [12, 1.9, kf[0], kf[1] - 30], [T_SEND - from - 6, 2.0, kf[0] + 14, kf[1] - 60], [T_SEND - from + 14, 1.12, 560, 1000], [T_PUNCH - from - 4, 1.14, 560, 1020], [T_PUNCH - from + 22, 1.95, tk[0] - 40, tk[1] - 60], [zEnd - 14, 2.05, tk[0] - 60, tk[1] - 50], [zEnd, 5.4, tk[0] - 150, tk[1] - 10]]}
        amp={1}
        over={(m) => (
          <>
            <Ring p={m(tk)} t={r01(F, T_TICK1, T_TICK1 + 14) * 1.5} color={GREY} />
            <EmojiRain F={F} at={NT.mum} o={m([560, 1000])} set={["❤️", "🎉", "🥳", "❤️"]} />
            <EmojiRain F={F} at={NT.dad} o={m([520, 1050])} set={["🎂", "🎈", "🎂"]} n={10} />
            <BigTick f={F} at={bigAt} n={1} to={m(tk)} hold={6} />
            <Callout p={m(tk)} c={[clampX(m(tk)[0] + 120), m(tk)[1] - 230]} t={r01(F, bigAt + 34, bigAt + 52) * (1 - r01(F, S.server - 16, S.server - 8))} title="1 GREY TICK" sub="not delivered yet" color={GREY} />
          </>
        )}
      >
        <Plate src="whatsapp/glass_night.jpg" dof={DOF.night} />
        <Bokeh />
        <PhoneGlow q={Q.night} a={0.8} />
        <Warp quad={Q.night} sweep={interpolate(F, [T_SEND + 4, T_SEND + 40], [0, 1], CL)}>
          <ChatScreen
            time="23:59"
            {...GROUP}
            typed={st.typed}
            caret={!st.sent && Math.floor(F / 8) % 2 === 0}
            sendPress={st.sendPress}
            kb={{ show: kbShow, layer: st.layer, shift: st.shift, pressed: st.pressed, sug: st.sug, sugPressed: st.sugPressed }}
            bubbles={appear > 0 ? fam.b : []}
          />
        </Warp>
      </Camera>
      <MidnightClock F={F} a={S.send + 2} b={wf("send", "midnight") + 4} hideAt={T_PUNCH - 2} />
      <TopShade a={0.5} />
      <AbsoluteFill style={{ background: "#E8FFF2", opacity: interpolate(F, [S.server - 7, S.server], [0, 0.9], CL) }} />
    </AbsoluteFill>
  );
};

const InfoPov: React.FC<{ from: number }> = ({ from }) => {
  const l = useCurrentFrame();
  const F = l + from;
  const off = wf("queue", "off");
  const sh = screenH(Q.night);
  const sisRow = homog(1080, sh, Q.night)(540, 560 + 10 + 3 * 164 - 82);
  return (
    <AbsoluteFill>
      <Camera keys={[[0, 1.35, 545, 900], [off - from - 6, 1.2, 545, 960], [off - from + 14, 1.75, sisRow[0], sisRow[1]]]} amp={1} over={(m) => (
        <>
          <Ring p={m(sisRow)} t={r01(F, off, off + 14) * 1.5} color={SIS_C} />
          <Callout p={m(sisRow)} c={[clampX(m(sisRow)[0] + 160), m(sisRow)[1] - 260]} t={r01(F, off + 2, off + 18)} title="SIS · PHONE OFF" sub="the 2nd tick waits for her" color={SIS_C} />
        </>
      )}>
        <Plate src="whatsapp/glass_night.jpg" dof={DOF.night} />
        <Bokeh />
        <PhoneGlow q={Q.night} a={0.8} />
        <Warp quad={Q.night} sweep={interpolate(l, [0, 30], [0, 1], CL)}>
          <div style={{ position: "absolute", inset: 0, transform: `translateX(${(1 - r01(l, 0, 10)) * 1080}px)` }}>
            <InfoScreen time="00:01" text={TYPED} ticks={1} rows={[
              { name: "Mum", status: "read", time: "00:00", appear: r01(F, from + 8, from + 18) },
              { name: "Dad", status: "read", time: "00:01", appear: r01(F, from + 16, from + 26) },
              { name: "Sis", status: "waiting", time: "—", appear: r01(F, off - 8, off + 2) },
            ]} />
          </div>
        </Warp>
      </Camera>
      <TopShade a={0.5} />
    </AbsoluteFill>
  );
};

const ADAM_XY = { x: 70, y: 1090, h: 470 };
const SIS_XY = { x: 1080 - 70 - 236, y: 1090, h: 470 };

const QueueCard: React.FC<{ p: Pt; t: number; count: number; del: number; hl: number; lock: number }> = ({ p, t, count, del, hl, lock }) => {
  if (t <= 0) return null;
  const x = Math.min(1080 - 40 - 470, Math.max(40, p[0] + 40));
  return (
    <div style={{ position: "absolute", left: x, top: p[1] - 40, width: 470, borderRadius: 22, background: "rgba(10,17,24,.92)", border: `1.5px solid ${hl > 0 ? GREEN : "#2C3D4A"}`, boxShadow: `0 20px 50px rgba(0,0,0,.6), 0 0 ${30 * hl}px ${GREEN}66`, fontFamily: MONO, overflow: "hidden", opacity: t, transform: `translateX(${(1 - t) * -60}px) scale(${0.9 + t * 0.1})`, transformOrigin: "left center" }}>
      <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 22px", background: "#13202A", color: "#9FB3C4", fontSize: 23, letterSpacing: 3 }}>
        <span>QUEUE · <b style={{ color: GREEN }}>SIS</b></span>
        <span>{count} WAITING</span>
      </div>
      <div style={{ height: 150 * (1 - del * del), overflow: "hidden", opacity: 1 - del }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "20px 22px 8px", color: "#EAF0F4", textDecoration: del > 0.05 ? "line-through" : undefined }}>
          <span style={{ width: 50, height: 50, borderRadius: 12, background: "#0E3B28", display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${1 + lock * 0.25})`, boxShadow: lock ? `0 0 ${20 * lock}px ${GREEN}` : undefined }}>
            <svg width={24} height={28} viewBox="0 0 26 30" style={{ overflow: "visible" }}><rect x={2} y={13} width={22} height={15} rx={4} fill={GREEN} /><path d="M7 13V9a6 6 0 0 1 12 0v4" fill="none" stroke={GREEN} strokeWidth={3.2} transform={`translate(0 ${-6 * Math.max(0, Math.min(1, lock * 3 - 1.2))})`} /></svg>
          </span>
          <div>
            <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 32 }}>Happy birthday!</div>
            <div style={{ fontSize: 20, color: GREEN, letterSpacing: 1, marginTop: 3 }}>ENCRYPTED · FROM ADAM</div>
          </div>
        </div>
        <div style={{ padding: "0 22px 18px 88px", color: "#7F93A3", fontSize: 20, letterSpacing: 1 }}>KEPT FOR UP TO 30 DAYS</div>
      </div>
      {del > 0 ? (
        <div style={{ padding: "12px 22px", color: "#C9D3DA", fontSize: 22, letterSpacing: 3, opacity: r01(del, 0.4, 1) }}>COPY DELETED</div>
      ) : null}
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
      const back = r01(F, wf("server", "telling") - 2, wf("server", "phone") + 10, INOUT);
      const ticks: 0 | 1 = back >= 1 ? 1 : 0;
      return (
        <>
          <LensStreak p={[top[0], top[1] + 2]} o={0.9} />
          <Path a={ph} b={rack} t={r01(F, from + 10, from + 26)} bend={-80} />
          <Tunnel t={l / 26} o={1 - r01(l, 4, 20)} />
          <Token kind="msg" p={[540 + (rack[0] - 540) * go, 960 + (rack[1] - 960) * go]} o={go < 1 ? 1 : 0} scale={2.3 - 1.25 * go} />
          <Token kind="receipt" p={bez(rack, ph, 80, back)} o={back > 0 && back < 1 ? 1 : 0} />
          <Ring p={rack} t={r01(F, wf("server", "whatsapp's"), wf("server", "whatsapp's") + 16) * 1.5} />
          <Chip x={top[0] - 20} y={top[1] - 70} t={r01(F, wf("server", "whatsapp's") - 4, wf("server", "whatsapp's") + 8)} title="WhatsApp server" logo big anchorRight={false} />
          <FloatPhone which="adam" {...ADAM_XY} t={r01(l, 0, 10)} label="ADAM'S PHONE" sub={ticks ? "1 grey tick" : "sending…"} screen={<ChatScreen time="23:59" {...GROUP} bubbles={[sentBubble(ticks, 1, back >= 1 ? Math.max(0, 1 - (F - wf("server", "phone") - 10) / 12) : 0)]} />} />
          <Chip x={ADAM_XY.x + 250} y={ADAM_XY.y - 60} t={r01(F, wf("server", "safely") - 6, wf("server", "safely") + 6)} title="✓ SERVER GOT IT" color={GREY} />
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
      return (
        <>
          <Path a={pa} b={rack} t={1} bend={-80} o={0.55} />
          <Path a={rack} b={ps} t={r01(F, wf("queue", "off") - 4, wf("queue", "off") + 14)} bend={-70} dashed color="#7D90A0" />
          <LensStreak p={[an("top")[0], an("top")[1] + 2]} o={0.8} />
          {(() => {
            const qx = Math.min(1080 - 40 - 470, Math.max(40, side[0] + 40));
            const into = r01(F, wf("queue", "keeps") - 4, wf("queue", "keeps") + 10, INOUT);
            const tp: Pt = [rack[0] + (qx + 70 - rack[0]) * into, rack[1] + 10 + (side[1] + 50 - rack[1] - 10) * into - Math.sin(into * Math.PI) * 120];
            return <Token kind="msg" p={tp} o={1 - r01(F, wf("queue", "keeps") + 8, wf("queue", "keeps") + 13)} scale={1 - 0.3 * into} />;
          })()}
          <QueueCard p={side} t={r01(F, wf("queue", "keeps") - 2, wf("queue", "keeps") + 14)} count={1} del={0} hl={Math.max(0, 1 - Math.abs(F - wf("queue", "queue") - 6) / 14)} lock={Math.max(0, 1 - Math.abs(F - wf("queue", "encrypted") - 6) / 14)} />
          <FloatPhone which="adam" {...ADAM_XY} t={1} label="ADAM'S PHONE" sub="1 grey tick" screen={<ChatScreen time="23:59" {...GROUP} bubbles={[sentBubble(1)]} />} />
          <FloatPhone which="sis" {...SIS_XY} seed={2} t={r01(l, 0, 12)} label="HER PHONE" sub="switched off" screen={<div style={{ position: "absolute", inset: 0, background: "#020203" }} />} />
        </>
      );
    }}
  </HallShot>
);

const POLICY = "If a message cannot be delivered immediately (for example, if the recipient is offline), we keep it in encrypted form on our servers for up to 30 days as we try to deliver it.";
const PolicyCard: React.FC<{ from: number }> = ({ from }) => (
  <HallShot hall="top" start={20} rate={0.4} blur={14}>
    {(_, l) => {
      const F = l + from;
      const shown = Math.round(interpolate(F, [from + 4, wf("queue", "30") - 4], [0, POLICY.length], CL));
      const hl = r01(F, wf("queue", "30") - 6, wf("queue", "days") + 4);
      const i30 = POLICY.indexOf("up to 30 days");
      const day = Math.round(interpolate(F, [wf("queue", "30"), wf("queue", "up", 1) + 6], [1, 30], CL));
      const ring = interpolate(F, [wf("queue", "30"), wf("queue", "up", 1) + 6], [0, 1], CL);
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

const BedPov: React.FC<{ from: number }> = ({ from }) => {
  const l = useCurrentFrame();
  const F = l + from;
  const lapse = r01(F, from, wf("wake", "morning") + 6, INOUT);
  const wake = r01(F, wf("wake", "on") - 2, wf("wake", "on") + 10);
  const note = r01(F, wf("receipt", "notification") + 4, wf("receipt", "wakes") + 6);
  const clock = Math.round(interpolate(F, [from, wf("wake", "morning") + 4], [2 * 60 + 14, 7 * 60], CL));
  const hh = String(Math.floor(clock / 60)).padStart(2, "0");
  const mm = String(clock % 60).padStart(2, "0");
  const ni = noteIcon(Q.bed);
  const buzzAt = wf("receipt", "notification") + 6;
  return (
    <AbsoluteFill>
      <Camera keys={[[0, 1.0, 540, 1000], [wf("wake", "she") - from, 1.04, 540, 1020], [wf("wake", "on") - from + 4, 1.12, 537, 1040], [wf("receipt", "notification") - from + 30, 1.24, 520, 1060]]} amp={0.8} buzz={buzzAt - from} over={(m) => (
        <>
          <Ripples c={m([537, 1040])} l={F - buzzAt} s={1.05} />
          <Callout p={m(ni)} c={[370, m(ni)[1] - 250]} t={r01(F, wf("receipt", "wakes") - 2, wf("receipt", "wakes") + 16)} title="WHATSAPP" sub="wakes the app" />
        </>
      )}>
        <Plate src="whatsapp/glass_bed.jpg" dof={DOF.bed} filter={`contrast(1.06) saturate(${0.7 + 0.22 * lapse}) brightness(${0.42 + 0.55 * lapse})`} />
        <AbsoluteFill style={{ background: `linear-gradient(170deg, rgba(190,215,240,${0.12 * lapse}) 0%, transparent 45%)`, mixBlendMode: "screen" }} />
        <Rays o={lapse * 0.85} />
        <PhoneGlow q={Q.bed} a={wake + Math.max(0, 1 - Math.abs(F - wf("wake", "on") - 4) / 8) * 2} color="#7FA8FF" />
        <Warp quad={Q.bed} glow={Math.max(0, 1 - Math.abs(F - wf("wake", "on") - 4) / 6) * 0.25}>
          <LockScreen time="07:00" date="Monday 21 December" wake={wake} note={note} />
        </Warp>
      </Camera>
      <div style={{ position: "absolute", right: 60, top: 560, fontFamily: MONO, textAlign: "right", opacity: 1 - r01(F, wf("wake", "she"), wf("wake", "she") + 10) }}>
        <div style={{ color: "#C9D6E0", fontSize: 22, letterSpacing: 3, fontWeight: 700 }}>NEXT MORNING · TIME-LAPSE</div>
        <div style={{ color: "#fff", fontSize: 96, fontWeight: 700, textShadow: "0 2px 18px #000" }}>{hh}:{mm}</div>
      </div>
      <TopShade a={0.6} />
    </AbsoluteFill>
  );
};

const HandoverDiagram: React.FC<{ from: number }> = ({ from }) => (
  <HallShot hall="orbit" start={92} rate={0.46}>
    {(an, l) => {
      const F = l + from;
      const rack = an("mid");
      const side = an("right");
      const ps = phoneTop("sis", SIS_XY.x, SIS_XY.y, SIS_XY.h);
      const pa = phoneTop("adam", ADAM_XY.x, ADAM_XY.y, ADAM_XY.h);
      const down = r01(F, wf("receipt", "hands") - 2, wf("receipt", "waiting") + 6, INOUT);
      const up = r01(F, wf("receipt", "fires") - 2, wf("receipt", "back") + 4, INOUT);
      return (
        <>
          <Path a={pa} b={rack} t={1} bend={-80} o={0.5} />
          <Path a={rack} b={ps} t={1} bend={-70} color={GREEN} o={r01(F, from, from + 12)} />
          <QueueCard p={side} t={1} count={down >= 1 ? 0 : 1} del={0} hl={0} lock={0} />
          <Token kind="msg" p={bez(rack, ps, -70, down)} o={down > 0 && down < 1 ? 1 : 0} />
          <Token kind="receipt" p={bez(ps, rack, 70, up)} o={up > 0 && up < 1 ? 1 : 0} label="receipt" />
          <Ring p={ps} t={r01(F, wf("receipt", "waiting"), wf("receipt", "waiting") + 14) * 1.5} />
          <LensStreak p={[an("top")[0], an("top")[1] + 2]} o={0.8} />
          <Ripples c={[SIS_XY.x + 118, SIS_XY.y + 235]} l={F - wf("receipt", "waiting") - 4} s={0.62} color="#3DDC84" />
          <FloatPhone which="adam" {...ADAM_XY} t={1} label="ADAM'S PHONE" sub="1 grey tick" screen={<ChatScreen time="07:00" {...GROUP} bubbles={[sentBubble(1)]} />} />
          <FloatPhone which="sis" {...SIS_XY} seed={2} t={1} label="HER PHONE" sub="back online" screen={<LockScreen time="07:00" date="Monday 21 December" wake={1} note={1} />} />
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
      const side = an("right");
      const pa = phoneTop("adam", ADAM_XY.x, ADAM_XY.y, ADAM_XY.h);
      const ps = phoneTop("sis", SIS_XY.x, SIS_XY.y, SIS_XY.h);
      const go = r01(F, wf("tick2", "receipt") - 2, T_TICK2, INOUT);
      const del = r01(F, wf("tick2", "deletes") - 2, wf("tick2", "copy") + 10);
      return (
        <>
          <Path a={rack} b={pa} t={1} bend={80} o={0.9} />
          <Path a={rack} b={ps} t={1} bend={-70} o={0.5} />
          <Token kind="receipt" p={bez(rack, pa, 80, go)} o={go > 0 && go < 1 ? 1 : 0} label="receipt" />
          <QueueCard p={side} t={1 - r01(F, wf("tick2", "copy") + 16, wf("tick2", "copy") + 30)} count={0} del={del} hl={0} lock={0} />
          <FloatPhone which="adam" {...ADAM_XY} t={1} label="ADAM'S PHONE" sub={F >= T_TICK2 ? "2 grey ticks" : "1 grey tick"} screen={<ChatScreen time="07:00" {...GROUP} bubbles={[sentBubble(adamTicks(F), 1, F >= T_TICK2 ? Math.max(0, 1 - (F - T_TICK2) / 12) : 0)]} />} />
          <FloatPhone which="sis" {...SIS_XY} seed={2} t={1} label="HER PHONE" sub="delivered" screen={<LockScreen time="07:00" date="Monday 21 December" wake={1} note={1} />} />
          <Chip x={ADAM_XY.x + 250} y={ADAM_XY.y - 60} t={r01(F, T_TICK2 + 2, T_TICK2 + 12)} title="✓✓ DELIVERED" color={GREY} />
          <LensStreak p={[an("top")[0], an("top")[1] + 2]} o={0.85} />
          <Burst p={[Math.min(1080 - 40 - 470, Math.max(40, side[0] + 40)) + 230, side[1] + 70]} t={interpolate(F, [wf("tick2", "deletes"), wf("tick2", "deletes") + 28], [0, 1], CL)} n={40} seed={7} />
          <BigTick f={F} at={T_TICK2 - 30} n={2} to={[ADAM_XY.x + 205, ADAM_XY.y + 360]} hold={0} size={0.9} />
        </>
      );
    }}
  </HallShot>
);

const HerChatPov: React.FC<{ from: number }> = ({ from }) => {
  const l = useCurrentFrame();
  const F = l + from;
  const open = r01(F, from, from + 12);
  const up = r01(F, wf("blue", "sends") - 2, wf("blue", "receipt") + 8, Easing.in(Easing.cubic));
  const top: Pt = [(Q.bed[0][0] + Q.bed[1][0]) / 2, Q.bed[0][1] + 40];
  return (
    <AbsoluteFill>
      <Camera keys={[[0, 1.18, 520, 1040], [80, 1.1, 530, 1010]]} amp={0.8}>
        <Plate src="whatsapp/glass_bed.jpg" dof={DOF.bed} />
        <PhoneGlow q={Q.bed} a={1} color="#7FA8FF" />
        <Warp quad={Q.bed}>
          <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - open) * 300}px)`, opacity: open }}>
            <ChatScreen time="07:06" {...GROUP} sub="Adam, Mum, Dad, You" bubbles={[
              { text: "", out: false, time: "", divider: "3 UNREAD MESSAGES", appear: r01(F, from + 2, from + 10) },
              { text: TYPED, out: false, time: "23:59", from: "Adam", color: "#3DDC84", appear: r01(F, from + 8, from + 18), react: "❤️", reactPop: r01(F, wf("blue", "sends") - 4, wf("blue", "sends") + 8) },
              { text: "Happy birthday darling!! ❤️🎉", out: false, time: "00:00", from: "Mum", color: MUM_C, appear: r01(F, from + 16, from + 26) },
              { text: "🎂🎂🎂", out: false, time: "00:00", from: "Dad", color: DAD_C, appear: r01(F, from + 24, from + 34) },
            ]} />
          </div>
          <div style={{ position: "absolute", inset: 0, opacity: 1 - open }}>
            <LockScreen time="07:00" date="Monday 21 December" wake={1} note={1} />
          </div>
        </Warp>
        <Token kind="blue" p={[top[0] + up * 120, top[1] - up * 760]} o={up > 0 && up < 1 ? 1 : 0} label="read receipt" />
      </Camera>
      <TopShade a={0.6} />
    </AbsoluteFill>
  );
};

const MorningPov: React.FC<{ from: number }> = ({ from }) => {
  const l = useCurrentFrame();
  const F = l + from;
  const TB = Math.max(T_BLUE, from + 32);
  const shM = screenH(Q.morning);
  const famM = family(F, { typing: TB + 2, mum: -60, dad: -40, sis: TB + 14 }, F >= TB ? 3 : 2, F >= TB ? Math.max(0, 1 - (F - TB) / 14) : 0);
  const tk = homog(1080, shM, Q.morning)(975, shM - 296 - famM.shift);
  return (
    <AbsoluteFill>
      <Camera keys={[[0, 1.05, 540, 1120], [TB - from - 8, 1.12, 540, 1140], [TB - from + 14, 1.55, tk[0] - 60, tk[1] - 80]]} amp={0.9} over={(m) => (
        <>
          <Ring p={m(tk)} t={r01(F, TB, TB + 14) * 1.5} color={BLUE} />
          <BigTick f={F} at={TB - 30} n={3} to={m(tk)} hold={0} />
          <EmojiRain F={F} at={TB + 14} o={m([540, 1150])} set={["❤️", "🥰", "🎉", "❤️"]} n={18} />
          <Callout p={m(tk)} c={[clampX(m(tk)[0] + 110), m(tk)[1] - 230]} t={r01(F, TB + 4, TB + 20)} title="2 BLUE TICKS" sub="she's read it" color={BLUE} />
          <Tunnel t={l / 22} o={interpolate(l, [0, 7, 18], [1, 1, 0], CL)} color="#53BDEB" />
        </>
      )}>
        <Plate src="whatsapp/glass_morning.jpg" dof={DOF.morning} />
        <AbsoluteFill style={{ background: `linear-gradient(200deg, rgba(220,235,250,${0.1 + 0.05 * Math.sin(F * 0.05)}) 0%, transparent 40%)`, mixBlendMode: "screen" }} />
        <PhoneGlow q={Q.morning} a={0.6} />
        <Warp quad={Q.morning}>
          <ChatScreen time="07:06" {...GROUP} bubbles={famM.b} />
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
  const evs = typingEvents(from + 8, press + 2);
  const st = typeState(F, evs);
  const gl = F >= drop && F < drop + 14;
  const wifi = F < drop ? 1 : 0.15 + 0.85 * (Math.floor(F / 5) % 2 === 0 && F < drop + 20 ? 1 : 0);
  const sent = r01(F, press, press + 12);
  const wi: Pt = homog(1080, screenH(Q.night), Q.night)(890, 64);
  return (
    <AbsoluteFill>
      <Camera keys={[[0, 1.25, 560, 1000], [drop - from + 2, 1.12, 560, 1020], [press - from + 30, 1.05, 560, 1040]]} amp={1.1} over={(m) => <Callout p={m(wi)} c={[430, m(wi)[1] + 250]} t={r01(F, drop, drop + 16)} title="WI-FI DROPPED" sub="mid-send" color="#E8EEF2" />}>
        <Plate src="whatsapp/glass_night.jpg" dof={DOF.night} filter="contrast(1.08) saturate(.55) brightness(.9) hue-rotate(-8deg)" />
        <Bokeh />
        <PhoneGlow q={Q.night} a={0.7} />
        <Warp quad={Q.night}>
          <ChatScreen time="23:59" {...GROUP} wifi={wifi} typed={st.typed} caret={!st.sent && Math.floor(F / 8) % 2 === 0} sendPress={st.sendPress} kb={{ show: 1 - r01(F, press + 16, press + 30, INOUT), layer: st.layer, shift: st.shift, pressed: st.pressed, sug: st.sug, sugPressed: st.sugPressed }} bubbles={sent > 0 ? [sentBubble(0, sent)] : []} />
        </Warp>
        {gl
          ? [0, 1, 2, 3, 4, 5].map((i) => {
              const y = Math.floor((Math.sin(F * 7.1 + i * 3.3) * 0.5 + 0.5) * 1700);
              const h = 40 + Math.floor((Math.sin(F * 3.7 + i) * 0.5 + 0.5) * 140);
              return <Img key={i} src={staticFile("whatsapp/glass_night.jpg")} style={{ position: "absolute", inset: 0, width: 1080, height: 1920, clipPath: `inset(${y}px 0 ${1920 - y - h}px 0)`, transform: `translateX(${Math.sin(F * 5.3 + i * 2) * 60}px)`, filter: i % 2 ? "hue-rotate(160deg) saturate(2.4) brightness(1.3)" : "saturate(0) brightness(1.6)", mixBlendMode: "screen", opacity: 0.85 }} />;
            })
          : null}
      </Camera>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, transparent 50%, rgba(10,30,60,.55) 100%)" }} />
      {gl ? <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(255,255,255,.07) 0 2px, transparent 2px 6px)", mixBlendMode: "screen" }} /> : null}
      <div style={{ position: "absolute", right: 60, top: 560, fontFamily: MONO, textAlign: "right", opacity: r01(F, from + 4, from + 14) * (1 - r01(F, drop, drop + 10)) }}>
        <div style={{ color: "#C9D6E0", fontSize: 22, letterSpacing: 3, fontWeight: 700 }}>THE NIGHT BEFORE</div>
        <div style={{ color: "#fff", fontSize: 76, fontWeight: 700 }}>23:59</div>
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
      const a2 = r01(F, wf("dup", "twice") - 6, wf("dup", "yet") + 4, INOUT);
      const p1 = bez(pa, [rack[0] - 40, rack[1] - 60], -90, a1);
      const p2 = bez(pa, [rack[0] + 10, rack[1] + 170], -60, a2);
      const one = r01(F, wf("dup", "one") - 2, wf("dup", "one") + 10);
      const idg = Math.max(0, 1 - Math.abs(F - wf("dup", "id") - 8) / 16);
      const seen = r01(F, wf("dup", "id") + 2, wf("dup", "id") + 14);
      const kill = r01(F, wf("dup", "thrown") - 2, wf("dup", "away") + 10);
      const shakeX = kill > 0 && kill < 0.5 ? Math.sin(F * 2.3) * 10 : 0;
      return (
        <>
          <Token kind="dup" p={a1 >= 1 ? [rack[0] - 40, rack[1] - 60] : p1} o={a1 > 0 ? 1 - r01(F, wf("dup", "one") - 8, wf("dup", "one")) : 0} id={ID} idGlow={idg} />
          <Token kind="dup" p={[(a2 >= 1 ? rack[0] + 10 : p2[0]) + shakeX, a2 >= 1 ? rack[1] + 170 : p2[1]]} o={a2 > 0 ? 1 - r01(kill, 0.3, 0.42) : 0} scale={1 + kill * 0.15} id={ID} idGlow={idg + (F > wf("dup", "id", 1) - 4 && kill < 0.4 ? 0.8 : 0)} grey={r01(kill, 0, 0.3)} />
          <Burst p={[rack[0] + 10, rack[1] + 170]} t={interpolate(F, [wf("dup", "thrown") + 4, wf("dup", "thrown") + 34], [0, 1], CL)} n={56} seed={21} colors={["#A9B4BC", "#3DDC84", "#E8EEF2", "#5C6B77"]} />
          {kill > 0.3 && kill < 1 ? (
            <div style={{ position: "absolute", left: rack[0] + 10, top: rack[1] + 170, transform: `translate(-50%,-50%) rotate(-8deg) scale(${1.4 - r01(kill, 0.3, 0.55) * 0.4})`, opacity: r01(kill, 0.3, 0.45), padding: "10px 22px", border: "4px solid #E8EEF2", borderRadius: 10, fontFamily: MONO, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: "#E8EEF2", background: "rgba(8,13,18,.7)" }}>DUPLICATE · DROPPED</div>
          ) : null}
          {/* the server's list of IDs it has already seen */}
          <div style={{ position: "absolute", right: 46, top: 560, width: 330, opacity: seen, transform: `translateX(${(1 - seen) * 40}px)`, borderRadius: 18, background: "rgba(10,17,24,.9)", border: "1.5px solid #2C3D4A", fontFamily: MONO, overflow: "hidden" }}>
            <div style={{ padding: "12px 18px", background: "#13202A", color: "#9FB3C4", fontSize: 21, letterSpacing: 3 }}>SEEN IDS</div>
            {["2C81·E07B", "A9D4·3F16", ID].map((x, i) => (
              <div key={x} style={{ padding: "10px 18px", color: i === 2 ? "#fff" : "#6E8495", fontSize: 24, fontWeight: 700, letterSpacing: 2, display: "flex", justifyContent: "space-between", background: i === 2 && F > wf("dup", "id", 1) - 4 ? `${GREEN}${Math.round(40 * (kill > 0 ? 1 : 0.6)).toString(16).padStart(2, "0")}` : undefined }}>
                {x}
                {i === 2 ? <span style={{ color: GREEN }}>✓</span> : null}
              </div>
            ))}
          </div>
          <Path a={[rack[0], rack[1] + 40]} b={ps} t={r01(F, wf("dup", "sister") - 4, wf("dup", "got") + 4)} bend={-60} />
          <FloatPhone which="sis" {...SIS_XY} seed={2} t={r01(F, wf("dup", "sister") - 8, wf("dup", "sister") + 4)} label="HER PHONE" sub={one > 0 ? "just one message" : ""} screen={<ChatScreen time="07:06" {...GROUP} bubbles={[{ text: TYPED, out: false, time: "23:59", from: "Adam", color: "#3DDC84", appear: one }]} />} />
          <Chip x={130} y={1520} t={r01(F, wf("dup", "twice") - 2, wf("dup", "twice") + 10) * (1 - r01(F, wf("dup", "one"), wf("dup", "one") + 8))} title="SENT TWICE" sub="same ID on both" color="#E8EEF2" />
        </>
      );
    }}
  </HallShot>
);

const CIPHER = "9f 3a c1 7e 02 b8 d4 6f a1 5c e9 30 7b 44 d2 8e";
const CryptoDiagram: React.FC<{ from: number }> = ({ from }) => (
  <HallShot hall="top" start={0} rate={0.5}>
    {(an, l) => {
      const F = l + from;
      const rack = an("mid");
      const scr = r01(F, wf("crypto", "never") - 2, wf("crypto", "word") + 4);
      const scan = interpolate(F, [wf("crypto", "read") - 2, wf("crypto", "word") + 18], [0, 1], CL);
      const who = Math.max(0, 1 - Math.abs(F - wf("crypto", "who") - 8) / 18);
      const n = Math.round(scr * TYPED.length);
      const body = scr <= 0 ? TYPED : scr >= 1 ? CIPHER : CIPHER.slice(0, n * 3) + TYPED.slice(n);
      const cx = Math.max(300, Math.min(780, rack[0]));
      const cy = Math.max(760, Math.min(1000, rack[1]));
      const chips: [string, string][] = [["END-TO-END ENCRYPTED", "encrypted"], ["ON BY DEFAULT SINCE 2016", "default"], ["SIGNAL PROTOCOL", "signal"]];
      const snap = r01(F, wf("crypto", "never") - 6, wf("crypto", "never") + 2, Easing.in(Easing.cubic));
      return (
        <>
          <CodeRain o={0.5 * r01(l, 0, 24)} />
          <LensStreak p={[an("top")[0], an("top")[1] + 2]} o={0.8} />
          <div style={{ position: "absolute", left: cx - 320, top: cy - 120, width: 640, borderRadius: 24, background: "rgba(10,17,24,.92)", border: `2px solid ${GREEN}88`, boxShadow: `0 0 40px ${GREEN}33, 0 30px 60px rgba(0,0,0,.6)`, overflow: "hidden", opacity: r01(l, 2, 14), transform: `translateY(${(1 - r01(l, 2, 16)) * 50}px)` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 24px", background: "#13202A", fontFamily: MONO, fontWeight: 700, fontSize: 26, letterSpacing: 3 }}>
              <span style={{ color: who ? "#fff" : "#C9D6E0", textShadow: who ? `0 0 ${16 * who}px ${GREEN}` : undefined, background: who ? `${GREEN}${Math.round(60 * who).toString(16).padStart(2, "0")}` : undefined, borderRadius: 6, padding: "2px 8px" }}>TO: SIS</span>
              <span style={{ color: "#6E8495" }}>FROM: ADAM</span>
            </div>
            <div style={{ padding: "26px 24px 30px", display: "flex", alignItems: "center", gap: 18 }}>
              <span style={{ width: 56, height: 56, borderRadius: 14, background: "#0E3B28", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <svg width={26} height={30} viewBox="0 0 26 30" style={{ overflow: "visible", filter: snap >= 1 ? `drop-shadow(0 0 ${10 * Math.max(0, 1 - (F - wf("crypto", "never") - 2) / 14)}px ${GREEN})` : undefined }}><rect x={2} y={13} width={22} height={15} rx={4} fill={GREEN} /><path d="M7 13V9a6 6 0 0 1 12 0v4" fill="none" stroke={GREEN} strokeWidth={3.2} transform={`translate(0 ${-7 * (1 - snap)})`} /></svg>
              </span>
              <span style={{ fontFamily: scr > 0.5 ? MONO : SANS, fontWeight: 600, fontSize: scr > 0.5 ? 30 : 40, color: scr > 0.5 ? "#7FB89A" : "#EAF0F4", letterSpacing: scr > 0.5 ? 1 : 0, wordBreak: "break-all" }}>{body}</span>
            </div>
            {scan > 0 && scan < 1 ? <div style={{ position: "absolute", left: 0, right: 0, top: `${scan * 100}%`, height: 4, background: GREEN, boxShadow: `0 0 20px ${GREEN}` }} /> : null}
          </div>
          <Chip x={cx - 300} y={cy - 170} t={r01(F, wf("crypto", "read") + 6, wf("crypto", "word") + 12) * (1 - r01(F, wf("crypto", "whatsapp") - 4, wf("crypto", "whatsapp") + 6))} title="SERVER CAN'T READ IT" sub="only who it's for" color={GREY} />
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
    [1, "1 GREY TICK", "reached WhatsApp's server", "those"],
    [2, "2 GREY TICKS", "reached her phone", "you'll"],
    [3, "2 BLUE TICKS", "she opened the chat", "each"],
  ];
  const stamp = r01(F, wf("recap", "receipt") - 2, wf("recap", "receipt") + 10);
  const prog = r01(F, wf("recap", "exactly") - 4, wf("recap", "got") + 6, INOUT);
  return (
    <AbsoluteFill>
      <Camera keys={[[0, 1.1, 540, 1100], [260, 1.18, 540, 1080]]} amp={0.6} blur={16}>
        <Plate src="whatsapp/glass_morning.jpg" filter="brightness(.45) saturate(.8)" />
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
              <div style={{ position: "absolute", right: 26, top: "50%", transform: `translateY(-50%) rotate(-6deg) scale(${1.5 - 0.5 * r01(stamp, i * 0.15, i * 0.15 + 0.4)})`, opacity: r01(stamp, i * 0.15, i * 0.15 + 0.3), padding: "6px 14px", border: `3px solid ${GREEN}`, borderRadius: 8, fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 3, color: GREEN }}>RECEIPT</div>
            </div>
          );
        })}
        <div style={{ position: "relative", height: 70, marginTop: 30, opacity: r01(F, wf("recap", "exactly") - 6, wf("recap", "exactly") + 4) }}>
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
  server: [S.server, S.queue],
  info: [S.queue, wf("queue", "so")],
  queue: [wf("queue", "so"), wf("queue", "whatsapp")],
  policy: [wf("queue", "whatsapp"), S.wake],
  bed: [S.wake, wf("receipt", "the")],
  handover: [wf("receipt", "the"), S.tick2],
  tick2: [S.tick2, S.blue],
  herChat: [S.blue, wf("blue", "and")],
  morning: [wf("blue", "and"), S.dup],
  flash: [S.dup, wf("dup", "so")],
  dup: [wf("dup", "so"), S.crypto],
  crypto: [S.crypto, S.recap],
  recap: [S.recap, OUTRO[0]],
} as const;

const KEYS_SFX: [string, number, number][] = [...EVS_SEND, ...typingEvents(S.dup + 8, wf("dup", "send") + 2)].filter(([, k]) => k !== "SEND").map(([at]) => ["click", at, 0.14]);
const SFX: [string, number, number][] = [
  ...KEYS_SFX,
  ["riser", S.server - 26, 0.35],
  ["kick", S.server, 0.45],
  ["whoosh", S.server + 2, 0.5],
  ["boom", wf("hook", "tick") + 4, 0.25],
  ["glitch", wf("dup", "dropped"), 0.45],
  ["powerdown", wf("dup", "thrown") + 4, 0.3],
  ["whoosh", CUTS.morning[0], 0.45],
  ["tick", wf("hook", "tick"), 0.35],
  ["whoosh", T_HOOK_CUT - 4, 0.4],
  ["whoosh", S.send - 4, 0.3],
  ["click", EVS_SEND[EVS_SEND.length - 1][0], 0.5],
  ["tick", T_TICK1, 0.4],
  ["tick", wf("server", "phone") + 10, 0.45],
  ["whoosh", S.queue - 4, 0.3],
  ["whoosh", wf("queue", "so") - 4, 0.3],
  ["notify", wf("send", "midnight") + 2, 0.35],
  ["ding", T_PUNCH - 6, 0.25],
  ["notify", Math.max(T_BLUE, CUTS.morning[0] + 32) + 14, 0.35],
  ["lock", wf("queue", "encrypted"), 0.4],
  ["whoosh", CUTS.policy[0] - 4, 0.3],
  ["riser", S.wake - 10, 0.25],
  ["powerdown", wf("wake", "on") - 4, 0.0],
  ["notify", wf("receipt", "notification") + 6, 0.5],
  ["whoosh", CUTS.handover[0] - 4, 0.35],
  ["tick", wf("receipt", "back"), 0.35],
  ["tick", T_TICK2, 0.5],
  ["stamp", wf("tick2", "deletes"), 0.35],
  ["whoosh", S.blue - 4, 0.3],
  ["ding", T_BLUE, 0.5],
  ["glitch", S.dup - 2, 0.35],
  ["denied", wf("dup", "dropped"), 0.3],
  ["click", wf("dup", "send"), 0.45],
  ["whoosh", CUTS.dup[0] - 4, 0.35],
  ["stamp", wf("dup", "away"), 0.5],
  ["whoosh", S.crypto - 4, 0.3],
  ["lock", wf("crypto", "word"), 0.45],
  ["whoosh", S.recap - 4, 0.3],
  ["stamp", wf("recap", "receipt"), 0.35],
];

export const WhatsAppEpisode: React.FC<{ handle?: string }> = ({ handle = BRAND.socialHandle }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Fonts />
    <Shot name="hook: stuck on one tick" from={CUTS.hookPov[0]} to={CUTS.hookPov[1]}><HookPov /></Shot>
    <Shot seed={1} name="hook: behind it" from={CUTS.hookHall[0]} to={CUTS.hookHall[1]}>
      <HallShot hall="approach" start={0} rate={0.9}>
        {(an, l) => <Chip x={an("top")[0] - 20} y={an("top")[1] - 70} t={r01(l + CUTS.hookHall[0], wf("hook", "behind") - 4, wf("hook", "behind") + 8)} title="WhatsApp server" logo big />}
      </HallShot>
    </Shot>
    <Shot name="send at 23:59" from={CUTS.send[0]} to={CUTS.send[1]}><SendPov from={CUTS.send[0]} /></Shot>
    <Shot name="server answers: 1 tick" from={CUTS.server[0]} to={CUTS.server[1]} fx="none"><ServerDiagram from={CUTS.server[0]} /></Shot>
    <Shot seed={30} name="who has read it" from={CUTS.info[0]} to={CUTS.info[1]}><InfoPov from={CUTS.info[0]} /></Shot>
    <Shot seed={4} name="queue for her" from={CUTS.queue[0]} to={CUTS.queue[1]}><QueueDiagram from={CUTS.queue[0]} /></Shot>
    <Shot seed={7} name="30 days" from={CUTS.policy[0]} to={CUTS.policy[1]}><PolicyCard from={CUTS.policy[0]} /></Shot>
    <Shot seed={10} name="7am: phone on" from={CUTS.bed[0]} to={CUTS.bed[1]}><BedPov from={CUTS.bed[0]} /></Shot>
    <Shot seed={13} name="handover + receipt" from={CUTS.handover[0]} to={CUTS.handover[1]}><HandoverDiagram from={CUTS.handover[0]} /></Shot>
    <Shot seed={16} name="tick 2, copy deleted" from={CUTS.tick2[0]} to={CUTS.tick2[1]}><Tick2Diagram from={CUTS.tick2[0]} /></Shot>
    <Shot seed={19} name="she opens the chat" from={CUTS.herChat[0]} to={CUTS.herChat[1]}><HerChatPov from={CUTS.herChat[0]} /></Shot>
    <Shot name="blue ticks" from={CUTS.morning[0]} to={CUTS.morning[1]} fx="none"><MorningPov from={CUTS.morning[0]} /></Shot>
    <Shot seed={22} name="flashback: wi-fi drops" from={CUTS.flash[0]} to={CUTS.flash[1]}><FlashbackPov from={CUTS.flash[0]} /></Shot>
    <Shot seed={25} name="duplicate dropped" from={CUTS.dup[0]} to={CUTS.dup[1]}><DupDiagram from={CUTS.dup[0]} /></Shot>
    <Shot seed={28} name="never read a word" from={CUTS.crypto[0]} to={CUTS.crypto[1]}><CryptoDiagram from={CUTS.crypto[0]} /></Shot>
    <Shot seed={31} name="recap" from={CUTS.recap[0]} to={CUTS.recap[1]}><RecapCard from={CUTS.recap[0]} /></Shot>
    <Sequence name="outro" from={OUTRO[0]} durationInFrames={OUTRO[1] - OUTRO[0]}>
      <PaletteContext.Provider value={{ ...PALETTES.midnight, danger: GREEN }}>
      <CaseClosed
        accent={GREEN}
        label="CASE FILE #011"
        next={<>Follow for <span style={{ color: GREEN }}>the next case file</span></>}
        disclaimer="Not affiliated with or endorsed by WhatsApp or Meta. WhatsApp and its logo belong to Meta Platforms, Inc. Phone scenes are illustrations. Emoji: Twemoji, CC BY 4.0."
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
