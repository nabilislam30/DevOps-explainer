import React from "react";
import { Easing, interpolate, random, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/fonts";

// Observability Deep Dive, "Observatory" look: shared kit.
// Paper-grey studio, ink-black traces, one red for failures. Instruments are drawn in SVG.

const F = (f: string) => staticFile(`fonts/obs/${f}`);
loadFont({ family: "ObsSerif", url: F("instrument-serif-latin-400-normal.woff2"), weight: "400" });
loadFont({ family: "ObsSerif", url: F("instrument-serif-latin-400-italic.woff2"), weight: "400", style: "italic" });
loadFont({ family: "ObsSans", url: F("inter-tight-latin-400-normal.woff2"), weight: "400" });
loadFont({ family: "ObsSans", url: F("inter-tight-latin-600-normal.woff2"), weight: "600" });
loadFont({ family: "ObsSans", url: F("inter-tight-latin-700-normal.woff2"), weight: "700" });
loadFont({ family: "ObsMono", url: F("ibm-plex-mono-latin-500-normal.woff2"), weight: "500" });
loadFont({ family: "ObsMono", url: F("ibm-plex-mono-latin-600-normal.woff2"), weight: "600" });

export const C = {
  paperTop: "#E9E8E4",
  paperMid: "#D9D8D3",
  paperLow: "#B9B8B2",
  ink: "#1B1F22",
  trace: "#1F2326",
  red: "#C8321F",
  redSoft: "#FF6B57",
  dim: "#6B6F72",
  card: "#16191C",
  cardText: "#E6E8EA",
  cardDim: "#8D969D",
};

export const ease = Easing.bezier(0.22, 1, 0.36, 1);
export const r01 = (f: number, a: number, b: number, e = ease) =>
  interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: e });
// 0 -> 1 -> 0 window with fades of `fade` frames at each end
export const win = (f: number, a: number, b: number, fade = 12) => Math.min(r01(f, a, a + fade), 1 - r01(f, b - fade, b));

export const Backdrop: React.FC = () => (
  <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg,${C.paperTop} 0%,${C.paperMid} 45%,${C.paperLow} 100%)` }} />
);

export const Vignette: React.FC = () => (
  <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 85% 70% at 50% 45%,rgba(0,0,0,0) 55%,rgba(0,0,0,.35) 100%)", pointerEvents: "none" }} />
);

export const Grain: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, mixBlendMode: "overlay", opacity: 0.18, pointerEvents: "none" }}>
      <filter id="obs-grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={f % 8} />
        <feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 1.4 -0.2" />
      </filter>
      <rect width="100%" height="100%" filter="url(#obs-grain)" />
    </svg>
  );
};

// ---------- drum (helicorder) ----------

export type Geom = { w: number; h: number; x0: number; x1: number; cy: number; r: number };
export const geom = (w: number, h: number): Geom => ({ w, h, x0: 40, x1: w - 40, cy: h / 2, r: h / 2 - 10 });
export const rowY = (g: Geom, th: number) => g.cy - g.r * Math.sin((th * Math.PI) / 180);
export const rowFs = (th: number) => Math.cos((th * Math.PI) / 180);
export const rows = (step = 6.5) => {
  const out: number[] = [];
  for (let th = -80; th <= 80.01; th += step) out.push(+th.toFixed(2));
  return out;
};
// small tremor noise, deterministic per row
export const noise = (seed: string | number, x: number, amp = 7) => (random(`${seed}-${Math.round(x)}`) - 0.5) * amp + Math.sin(x / 9 + Number(String(seed).length)) * amp * 0.2;

export const rowPath = (g: Geom, th: number, amp: (x: number) => number, xFrom: number, xTo: number, step = 2) => {
  const y = rowY(g, th), fs = rowFs(th);
  let d = "";
  for (let x = xFrom; x <= xTo; x += step) d += `${x === xFrom ? "M" : "L"}${x.toFixed(1)},${(y + amp(x) * fs).toFixed(1)}`;
  return d;
};

export const Drum: React.FC<{ id: string; x: number; y: number; w: number; h: number; opacity?: number; spin?: number; children?: (g: Geom) => React.ReactNode }> = ({ id, x, y, w, h, opacity = 1, spin = 0, children }) => {
  const g = geom(w, h);
  const capRx = Math.max(14, w * 0.04);
  return (
    <svg width={w + 60} height={h + 120} viewBox={`-30 -30 ${w + 60} ${h + 120}`} style={{ position: "absolute", left: x - 30, top: y - 30, opacity, overflow: "visible" }}>
      <defs>
        <linearGradient id={`cyl-${id}`} x1="0" y1="0" x2="0" y2="1">
          {[[0, "#8E8D88"], [0.18, "#D9D8D2"], [0.42, "#FBFAF7"], [0.6, "#F2F1EC"], [0.85, "#BDBCB6"], [1, "#6E6D69"]].map(([o, c]) => (
            <stop key={String(o)} offset={o as number} stopColor={c as string} />
          ))}
        </linearGradient>
        <radialGradient id={`sh-${id}`}>
          <stop offset="0" stopColor="rgba(0,0,0,0.24)" />
          <stop offset="1" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
      </defs>
      <ellipse cx={w / 2} cy={h + 50} rx={w / 2} ry={Math.max(18, h * 0.07)} fill={`url(#sh-${id})`} />
      <rect x={-10} y={g.cy - h * 0.027} width={w + 20} height={h * 0.054} rx={h * 0.027} fill="#3A3E42" />
      <ellipse cx={g.x0} cy={g.cy} rx={capRx} ry={g.r} fill="#4A4F54" />
      <rect x={g.x0} y={g.cy - g.r} width={g.x1 - g.x0} height={2 * g.r} fill={`url(#cyl-${id})`} />
      <ellipse cx={g.x1} cy={g.cy} rx={capRx} ry={g.r} fill="#5A5F64" />
      <ellipse cx={g.x1} cy={g.cy} rx={capRx * 0.65} ry={g.r - 24} fill="#41464B" />
      <circle cx={g.x1 + capRx * 0.45 * Math.sin(spin)} cy={g.cy - (g.r - 60) * Math.cos(spin)} r={6} fill="#8A9096" opacity={Math.max(0.15, Math.cos(spin))} />
      {children?.(g)}
    </svg>
  );
};

// ---------- labels ----------

export const Plate: React.FC<{ x: number; y: number; w: number; lines: string[]; opacity?: number; align?: "left" | "right" }> = ({ x, y, w, lines, opacity = 1, align = "left" }) => (
  <div
    style={{
      position: "absolute", left: x, top: y, width: w, padding: "18px 22px", borderRadius: 10, background: "linear-gradient(160deg,#8C9096,#5E6369)", color: "#F0F1F2",
      font: "600 19px/1.6 ObsMono", letterSpacing: ".1em", boxShadow: "inset 0 1px 0 rgba(255,255,255,.4),0 10px 20px rgba(0,0,0,.25)", opacity,
      transform: `translateY(${(1 - opacity) * 24}px)`, textAlign: align,
    }}
  >
    {lines.map((l) => (
      <div key={l}>{l}</div>
    ))}
  </div>
);

export const Stamp: React.FC<{ x: number; y: number; text: string; at: number; rot?: number; size?: number; color?: string }> = ({ x, y, text, at, rot = -4, size = 40, color = C.red }) => {
  const f = useCurrentFrame();
  const t = r01(f, at, at + 7, Easing.out(Easing.back(2.2)));
  if (f < at) return null;
  return (
    <div
      style={{
        position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${1.6 - 0.6 * t})`, opacity: Math.min(1, t * 1.5),
        border: `${Math.round(size / 10)}px solid ${color}`, borderRadius: 8, padding: `${size * 0.18}px ${size * 0.45}px`, color, font: `700 ${size}px ObsMono`,
        letterSpacing: ".14em", whiteSpace: "nowrap", background: "rgba(233,232,228,.82)",
      }}
    >
      {text}
    </div>
  );
};

export const Card: React.FC<{ x: number; y: number; w: number; head: string; headColor?: string; lines: [string, string][]; at: number; pulseFrom?: number; revealStep?: number }> = ({ x, y, w, head, headColor = C.redSoft, lines, at, pulseFrom, revealStep = 5 }) => {
  const f = useCurrentFrame();
  const s = r01(f, at, at + 14, Easing.out(Easing.back(1.4)));
  const pulse = pulseFrom !== undefined && f >= pulseFrom ? 0.5 + 0.5 * Math.cos(((f - pulseFrom) / 30) * Math.PI * 2) : 0;
  return (
    <div
      style={{
        position: "absolute", left: x, top: y, width: w, padding: "26px 30px", borderRadius: 18, background: C.card, color: C.cardText, font: "500 25px/1.55 ObsMono",
        boxShadow: "0 30px 60px rgba(0,0,0,.35)", opacity: s, transform: `translateY(${(1 - s) * 60}px)`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14, font: "700 23px ObsSans", letterSpacing: ".14em", color: headColor, marginBottom: 12 }}>
        <i style={{ width: 14, height: 14, borderRadius: 7, background: headColor, boxShadow: `0 0 0 ${4 + 6 * pulse}px rgba(255,107,87,${0.08 + 0.22 * pulse})` }} />
        {head}
      </div>
      {lines.map(([k, v], i) => (
        <div key={k + v} style={{ opacity: r01(f, at + 8 + i * revealStep, at + 18 + i * revealStep), whiteSpace: "pre" }}>
          <span style={{ color: C.cardDim }}>{k}</span> {v}
        </div>
      ))}
    </div>
  );
};

export const Envelope: React.FC<{ x: number; y: number; s?: number; color?: string; opacity?: number; rot?: number }> = ({ x, y, s = 1, color = "#F4F3EF", opacity = 1, rot = 0 }) => (
  <svg width={60 * s} height={42 * s} viewBox="0 0 60 42" style={{ position: "absolute", left: x - 30 * s, top: y - 21 * s, opacity, transform: `rotate(${rot}deg)`, overflow: "visible", filter: "drop-shadow(0 6px 8px rgba(0,0,0,.25))" }}>
    <rect x={1} y={1} width={58} height={40} rx={4} fill={color} stroke={C.ink} strokeWidth={2} />
    <path d="M2,3 L30,24 L58,3" fill="none" stroke={C.ink} strokeWidth={2} />
  </svg>
);
