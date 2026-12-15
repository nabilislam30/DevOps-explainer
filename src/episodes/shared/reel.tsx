import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { DISPLAY, MONO } from "../../theme";

// The reference-reel overlay system: two-tone captions at the top with the key word boxed,
// the slow-motion "since tap" timer at the bottom, leader-line labels, the official TfL roundel.

export const W = 1080;
export const H = 1920;
export const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// TfL colour standard (Pantone 485 / 072 / 266C)
export const TFL = { red: "#DC241F", blue: "#0019A8", purple: "#6950A1" };

// ---------- the official roundel, geometry from the TfL artwork ("Underground (no text).svg") ----------
const RING = "M381.468,203.13c0,72.383-58.715,131.08-131.098,131.08c-72.401,0-131.068-58.697-131.068-131.08c0-72.371,58.668-131.05,131.068-131.05C322.753,72.079,381.468,130.759,381.468,203.13 M250.37,0C138.162,0,47.211,90.951,47.211,203.13c0,112.202,90.951,203.159,203.159,203.159c112.184,0,203.13-90.957,203.13-203.159C453.5,90.951,362.554,0,250.37,0";
export const Roundel: React.FC<{ size: number; ring: string; bar?: string; style?: React.CSSProperties }> = ({ size, ring, bar = TFL.blue, style }) => (
  <svg width={size} height={(size * 406.289) / 500} viewBox="0 0 500 406.289" style={style}>
    <path fill={ring} d={RING} />
    <rect y="162.121" fill={bar} width="500" height="82.173" />
  </svg>
);

// ---------- captions: grey lead-in words, the key word white in a box ----------
export type Chunk = { from: number; to: number; words: string[] };
export const chunkScript = <K extends string>(S: Record<K, readonly [number, number]>, script: [K, string][], per = 4): Chunk[] => {
  const out: Chunk[] = [];
  script.forEach(([scene, text]) => {
    const [a, b] = S[scene];
    const groups: string[][] = [];
    let cur: string[] = [];
    text.split(" ").forEach((w) => {
      cur.push(w);
      if (cur.length >= per || /[.,?:!]$/.test(w)) {
        groups.push(cur);
        cur = [];
      }
    });
    if (cur.length) groups.push(cur);
    const total = groups.reduce((n, g) => n + g.join(" ").length + 6, 0);
    let t = a + 6;
    const span = b - a - 12;
    groups.forEach((g) => {
      const d = ((g.join(" ").length + 6) / total) * span;
      out.push({ from: Math.round(t), to: Math.round(t + d), words: g });
      t += d;
    });
  });
  return out;
};
export const TopCaptions: React.FC<{ chunks: Chunk[]; keys: Set<string>; accent?: string; top?: number; plate?: boolean }> = ({ chunks, keys, accent = "#8FB4FF", top = 250, plate = false }) => {
  const f = useCurrentFrame();
  const c = chunks.find((k) => f >= k.from && f < k.to);
  if (!c) return null;
  const rise = interpolate(f - c.from, [0, 5], [14, 0], CL);
  const o = interpolate(f - c.from, [0, 4], [0, 1], CL);
  const isKey = (w: string) => {
    const k = w.toLowerCase().replace(/[.,?:!'’]/g, "");
    return keys.has(k) || keys.has(k.replace(/s$/, ""));
  };
  return (
    <div style={{ position: "absolute", top, left: 70, right: 70, textAlign: "center", transform: `translateY(${rise}px)`, opacity: o }}>
      <span style={{ fontFamily: DISPLAY, fontWeight: 500, fontSize: 58, lineHeight: plate ? 1.5 : 1.3, color: plate ? "#DDE4F2" : "#B9C2D6", textShadow: "0 3px 18px rgba(0,0,0,0.7)",
        ...(plate ? { background: "rgba(4,7,16,0.62)", padding: "6px 20px", borderRadius: 16, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" } : {}) }}>
        {c.words.map((w, i) =>
          isKey(w) ? (
            <span key={i} style={{ color: "#FFFFFF", fontWeight: 700, padding: "0 10px", margin: "0 2px", borderRadius: 8, border: `2.5px solid ${accent}`, background: "rgba(20,40,110,0.45)", boxShadow: `0 0 18px ${accent}55` }}>
              {w}
            </span>
          ) : (
            <span key={i}>{w} </span>
          ),
        )}
      </span>
    </div>
  );
};

// ---------- the slow-motion timer at the bottom ----------
export const Timer: React.FC<{ seconds: number; label?: string; color?: string; o?: number; note?: string }> = ({ seconds, label = "SINCE TAP · SLOW MOTION", color = "#FFFFFF", o = 1, note }) =>
  o > 0.01 ? (
    <div style={{ position: "absolute", left: 0, right: 0, top: 1560, textAlign: "center", opacity: o }}>
      <div style={{ fontFamily: MONO, fontSize: 20, letterSpacing: 5, color: "#8E99B4" }}>{label}</div>
      <div style={{ display: "inline-flex", alignItems: "baseline", gap: 10, marginTop: 6 }}>
        <span style={{ width: 70, height: 3, background: "#5D6B8C", display: "inline-block", transform: "translateY(-14px)" }} />
        <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 70, color, textShadow: `0 0 24px ${color}55` }}>{seconds.toFixed(3)}</span>
        <span style={{ fontFamily: MONO, fontSize: 30, color: "#8E99B4" }}>s</span>
        <span style={{ width: 70, height: 3, background: "#5D6B8C", display: "inline-block", transform: "translateY(-14px)" }} />
      </div>
      {note ? <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 28, letterSpacing: 4, color, marginTop: 4 }}>{note}</div> : null}
    </div>
  ) : null;

// ---------- a label joined to a point by a thin leader line ----------
export const Leader: React.FC<{ x: number; y: number; dx: number; dy: number; title: string; sub?: string; color?: string; o?: number; size?: number }> = ({ x, y, dx, dy, title, sub, color = "#D8E2FF", o = 1, size = 1 }) => {
  if (o < 0.01) return null;
  const ly = y + dy;
  const left = x + dx < x;
  // keep the whole label on screen: estimate its width from the monospace text
  const wEst = Math.max(title.length * 16.5, (sub?.length ?? 0) * 13.5) * size + 34;
  const lx = left ? Math.max(24 + wEst, Math.min(W - 24, x + dx)) : Math.min(W - 24 - wEst, Math.max(24, x + dx));
  return (
    <AbsoluteFill style={{ opacity: o, pointerEvents: "none" }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <polyline points={`${x},${y} ${x + (lx - x) * 0.35},${ly} ${lx},${ly}`} fill="none" stroke={color} strokeWidth={2} />
        <circle cx={x} cy={y} r={6 * Math.sqrt(size)} fill="#0B1020" stroke={color} strokeWidth={2.5} />
      </svg>
      <div style={{ position: "absolute", left: lx, top: ly, translate: `${left ? "-100%" : "0"} -50%`, padding: "8px 14px", borderRadius: 8, background: "rgba(8,12,28,0.82)", border: `1.5px solid ${color}88`, fontFamily: MONO, whiteSpace: "nowrap" }}>
        <div style={{ fontSize: 24 * size, fontWeight: 700, letterSpacing: 2, color: "#FFFFFF" }}>{title}</div>
        {sub ? <div style={{ fontSize: 19 * size, letterSpacing: 2, color: "#9FB0D6", marginTop: 2 }}>{sub}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

// ---------- a glass panel ----------
export const Panel: React.FC<{ x: number; y: number; w: number; children: React.ReactNode; o?: number; border?: string }> = ({ x, y, w, children, o = 1, border = "rgba(150,170,255,0.35)" }) =>
  o > 0.01 ? (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: o, padding: "18px 22px", borderRadius: 16, background: "rgba(8,12,30,0.78)", border: `1.5px solid ${border}`, boxShadow: "0 18px 50px rgba(0,0,0,0.45)", backdropFilter: "blur(6px)" }}>
      {children}
    </div>
  ) : null;

export const Fade: React.FC<{ len: number; children: React.ReactNode; first?: boolean }> = ({ len, children, first }) => {
  const f = useCurrentFrame();
  const o = Math.min(first ? 1 : interpolate(f, [0, 8], [0, 1], CL), interpolate(f, [len - 8, len], [1, 0], CL));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};
