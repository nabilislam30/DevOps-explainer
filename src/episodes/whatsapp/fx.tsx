// Motion effects for the WhatsApp episode: a light-speed tunnel, big self-drawing ticks, particle bursts, light
// leaks, code rain, light rays, haptic ripples and lens streaks. All deterministic (frame-driven) for rendering.
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import type { Pt } from "./waui";

const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const EASE = Easing.bezier(0.22, 1, 0.36, 1);
const INOUT = Easing.inOut(Easing.cubic);
const r01 = (f: number, a: number, b: number, e = EASE) => interpolate(f, [a, b], [0, 1], { ...CL, easing: e });
export const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const mixHex = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a);
  const B = p(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",")})`;
};

// Light-speed tunnel: streaks rushing out from the centre. `t` advances the flight, `o` its opacity.
const STREAKS = Array.from({ length: 110 }, (_, i) => ({ a: rnd(i) * Math.PI * 2, d: rnd(i + 101), w: 1.2 + rnd(i + 202) * 3, c: rnd(i + 303) }));
export const Tunnel: React.FC<{ t: number; o: number; color?: string; cx?: number; cy?: number }> = ({ t, o, color = "#3DDC84", cx = 540, cy = 960 }) => {
  if (o <= 0) return null;
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${cx}px ${cy}px, ${color}55 0%, rgba(3,8,14,.9) 35%, #02050A 75%)` }} />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {STREAKS.map((s, i) => {
          const r0 = (s.d + t * 2.4) % 1;
          const r = r0 * r0 * 1500;
          const len = 30 + r0 * r0 * 520;
          const c = s.c < 0.65 ? color : "#DCEEFF";
          return (
            <line key={i} x1={cx + Math.cos(s.a) * r} y1={cy + Math.sin(s.a) * r} x2={cx + Math.cos(s.a) * (r + len)} y2={cy + Math.sin(s.a) * (r + len)} stroke={c} strokeWidth={s.w * (0.4 + r0)} strokeLinecap="round" opacity={Math.min(1, r0 * 1.8)} />
          );
        })}
      </svg>
      <div style={{ position: "absolute", left: cx - 140, top: cy - 140, width: 280, height: 280, borderRadius: 140, background: `radial-gradient(closest-side, #ffffff, ${color}88, transparent)`, opacity: 0.8 }} />
    </AbsoluteFill>
  );
};

// A tick glyph that draws itself big in the middle of the frame, holds, then flies into place on a phone.
export const BigTick: React.FC<{ f: number; at: number; n: 1 | 2 | 3; to: Pt; from?: Pt; size?: number; hold?: number }> = ({ f, at, n, to, from = [540, 980], size = 1, hold = 10 }) => {
  const l = f - at;
  if (l < 0 || l > 34 + hold) return null;
  const d1 = r01(l, 0, 10);
  const d2 = r01(l, 6, 14);
  const fly = r01(l, 14 + hold, 30 + hold, INOUT);
  const fade = 1 - r01(l, 28 + hold, 34 + hold);
  const blue = n === 3 ? r01(l, 8, 16) : 0;
  const col = mixHex("#A9B4BC", "#53BDEB", blue);
  const x = from[0] + (to[0] - from[0]) * fly;
  const y = from[1] + (to[1] - from[1]) * fly;
  const sc = size * (1 - 0.9 * fly) * (0.85 + 0.15 * r01(l, 0, 8));
  const W = n === 1 ? 16 : 20;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${sc})`, opacity: fade }}>
      <div style={{ position: "absolute", left: "50%", top: "50%", width: 900, height: 900, transform: "translate(-50%,-50%)", background: `radial-gradient(closest-side, ${col}44, transparent)` }} />
      <svg width={W * 26} height={11 * 26} viewBox={`0 0 ${W} 11`} style={{ overflow: "visible", filter: `drop-shadow(0 0 14px ${col}) drop-shadow(0 0 40px ${col})` }}>
        {n === 1 ? (
          <path d="M1.5 6 L5.2 9.6 L14.5 1.2" fill="none" stroke={col} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={18} strokeDashoffset={18 * (1 - d1)} />
        ) : (
          <>
            <path d="M1.2 6 L4.9 9.6 L14.2 1.2" fill="none" stroke={col} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={18} strokeDashoffset={18 * (1 - d1)} />
            <path d="M9.2 9.6 L18.5 1.2" fill="none" stroke={col} strokeWidth={1.5} strokeLinecap="round" strokeDasharray={13} strokeDashoffset={13 * (1 - d2)} />
          </>
        )}
      </svg>
    </div>
  );
};

// A burst of small fragments flying out from p (t: 0..1).
export const Burst: React.FC<{ p: Pt; t: number; n?: number; colors?: string[]; spread?: number; seed?: number }> = ({ p, t, n = 46, colors = ["#3DDC84", "#A9B4BC", "#E8EEF2"], spread = 420, seed = 0 }) => {
  if (t <= 0 || t >= 1) return null;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const a = rnd(i + seed) * Math.PI * 2;
        const v = (0.35 + rnd(i + seed + 50) * 0.65) * spread;
        const e = 1 - Math.pow(1 - t, 3);
        const x = p[0] + Math.cos(a) * v * e;
        const y = p[1] + Math.sin(a) * v * e + 260 * t * t;
        const sz = 6 + rnd(i + seed + 99) * 16;
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: sz, height: sz * (0.5 + rnd(i + seed + 7)), borderRadius: 3, background: colors[i % colors.length], opacity: 1 - t, transform: `rotate(${rnd(i + seed + 3) * 360 + t * 400}deg)`, boxShadow: `0 0 10px ${colors[i % colors.length]}` }} />;
      })}
    </>
  );
};

// A soft cool light leak sweeping across the frame at a cut (l: frames since the cut).
export const LightLeak: React.FC<{ l: number; seed?: number }> = ({ l, seed = 0 }) => {
  if (l < 0 || l > 22) return null;
  const o = interpolate(l, [0, 3, 22], [0, 0.55, 0], CL);
  const x = interpolate(l, [0, 22], [-200, 1300], CL) + (rnd(seed) - 0.5) * 200;
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", opacity: o, pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: x - 500, top: 200 + rnd(seed + 1) * 900, width: 1000, height: 1000, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(150,220,255,.9), rgba(61,220,132,.35), transparent)" }} />
      <div style={{ position: "absolute", left: x - 900, top: 0, width: 300, height: 1920, background: "linear-gradient(90deg, transparent, rgba(220,240,255,.5), transparent)", transform: "skewX(-12deg)" }} />
    </AbsoluteFill>
  );
};

// Falling columns of hex: the encrypted traffic.
const HEX = "0123456789abcdef";
export const CodeRain: React.FC<{ o: number; color?: string }> = ({ o, color = "#3DDC84" }) => {
  const f = useCurrentFrame();
  if (o <= 0) return null;
  return (
    <AbsoluteFill style={{ opacity: o, overflow: "hidden", fontFamily: "PlexMono, monospace", fontWeight: 700, fontSize: 30, color, mixBlendMode: "screen" }}>
      {Array.from({ length: 18 }, (_, c) => {
        const speed = 6 + rnd(c) * 10;
        const y = ((f * speed + rnd(c + 40) * 1920) % 2600) - 700;
        const rows = Array.from({ length: 22 }, (_, r) => HEX[Math.floor(rnd(c * 31 + r + Math.floor(f / 3)) * 16)] + HEX[Math.floor(rnd(c * 17 + r * 3 + Math.floor(f / 4)) * 16)]);
        return (
          <div key={c} style={{ position: "absolute", left: 20 + c * 60, top: y, lineHeight: "34px", opacity: 0.25 + rnd(c + 9) * 0.5 }}>
            {rows.map((t, r) => (
              <div key={r} style={{ opacity: r / 22, textShadow: r === 21 ? `0 0 12px ${color}` : undefined, color: r === 21 ? "#E8FFF2" : undefined }}>{t}</div>
            ))}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// Morning light rays sweeping through the curtains.
export const Rays: React.FC<{ o: number }> = ({ o }) => {
  const f = useCurrentFrame();
  if (o <= 0) return null;
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", opacity: o, overflow: "hidden", pointerEvents: "none" }}>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} style={{ position: "absolute", left: 80 + i * 230 + Math.sin(f * 0.02 + i) * 40 + f * 0.6, top: -400, width: 90 + i * 30, height: 2800, background: "linear-gradient(rgba(205,228,255,0), rgba(205,228,255,.35) 30%, rgba(205,228,255,0) 75%)", transform: "rotate(24deg)", transformOrigin: "top center", filter: "blur(8px)" }} />
      ))}
    </AbsoluteFill>
  );
};

// Haptic ripples around a buzzing phone.
export const Ripples: React.FC<{ c: Pt; l: number; color?: string; s?: number }> = ({ c, l, color = "#DCEEFF", s = 1 }) => {
  if (l < 0 || l > 30) return null;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {[0, 8, 16].map((d) => {
        const t = (l - d) / 18;
        if (t <= 0 || t >= 1) return null;
        return <rect key={d} x={c[0] - (190 + t * 120) * s} y={c[1] - (360 + t * 140) * s} width={(380 + t * 240) * s} height={(720 + t * 280) * s} rx={(70 + t * 40) * s} fill="none" stroke={color} strokeWidth={4} opacity={(1 - t) * 0.7} />;
      })}
    </svg>
  );
};

// An anamorphic lens streak through a bright light.
export const LensStreak: React.FC<{ p: Pt; o?: number; color?: string; w?: number }> = ({ p, o = 1, color = "#3DDC84", w = 900 }) => {
  const f = useCurrentFrame();
  const fl = 0.75 + 0.25 * Math.sin(f * 0.21) * Math.sin(f * 0.07);
  return (
    <div style={{ position: "absolute", left: p[0] - w / 2, top: p[1] - 7, width: w, height: 14, borderRadius: 7, opacity: o * fl, mixBlendMode: "screen", background: `radial-gradient(ellipse at center, #ffffff 0%, ${color} 22%, transparent 70%)`, filter: "blur(2px)", pointerEvents: "none" }} />
  );
};

// A tick glyph that draws its strokes as t goes 0..1.
export const DrawTick: React.FC<{ n: 1 | 2 | 3; t: number; w?: number }> = ({ n, t, w = 110 }) => {
  const col = n === 3 ? "#53BDEB" : "#A9B4BC";
  const W = n === 1 ? 16 : 20;
  const d1 = Math.min(1, t * 1.6);
  const d2 = Math.max(0, Math.min(1, (t - 0.4) * 1.7));
  return (
    <svg width={w} height={(w * 11) / W} viewBox={`0 0 ${W} 11`} style={{ overflow: "visible", filter: `drop-shadow(0 0 8px ${col})` }}>
      <path d={n === 1 ? "M1.5 6 L5.2 9.6 L14.5 1.2" : "M1.2 6 L4.9 9.6 L14.2 1.2"} fill="none" stroke={col} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={18} strokeDashoffset={18 * (1 - d1)} />
      {n !== 1 ? <path d="M9.2 9.6 L18.5 1.2" fill="none" stroke={col} strokeWidth={1.7} strokeLinecap="round" strokeDasharray={13} strokeDashoffset={13 * (1 - d2)} /> : null}
    </svg>
  );
};
