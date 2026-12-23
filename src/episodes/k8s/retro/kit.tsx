import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Img, interpolate, random, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/fonts";
import { DISPLAY, MONO } from "../../../theme";

// Kubernetes series look: neon glitch-retro (draft direction, to be refined before launch; see design/kubernetes-series/LOOK.md).
// Shared building blocks for every Kubernetes episode.

export const ANTON = "Anton";
loadFont({ family: ANTON, url: staticFile("fonts/Anton.woff2"), weight: "400" });

export const K = {
  bg: "#03050B",
  blue: "#326CE5",
  cyan: "#46E3FF",
  ice: "#E8F6FF",
  deep: "#0B1F4D",
  red: "#FF3B3B",
  dim: "#6F8FC4",
};
export const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const OUT = (t: number) => 1 - Math.pow(1 - t, 3);
export const ease = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { ...CL, easing: OUT });

export const DISCLAIMER = "Kubernetes and the Kubernetes logo are registered trademarks of The Linux Foundation. Not affiliated with or endorsed by The Linux Foundation or the CNCF.";

// glitch amount from a list of bursts [start frame, length, strength], with a little flicker
export const glitchFrom = (bursts: [number, number, number][]) => (f: number) => {
  const g = Math.max(0, ...bursts.map(([at, d, a]) => (f >= at && f < at + d ? a * (1 - (f - at) / d) : 0)));
  return g * (random(`gf${f}`) > 0.25 ? 1 : 0.35);
};

// slice glitch: copies of the layer, cut into bands and shoved sideways
export const Glitch: React.FC<{ amt: number; seed: string; children: React.ReactNode }> = ({ amt, seed, children }) => {
  const f = useCurrentFrame();
  if (amt < 0.06) return <AbsoluteFill>{children}</AbsoluteFill>;
  const bands = Array.from({ length: 6 }, (_, i) => {
    const r = (k: string) => random(`${seed}-${f}-${i}-${k}`);
    const top = r("t") * 92;
    const h = 1.5 + r("h") * 9;
    return { top, h, dx: (r("x") - 0.5) * 220 * amt, wash: r("w") > 0.7 };
  });
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateX(${(random(`${seed}-${f}-base`) - 0.5) * 18 * amt}px)` }}>{children}</AbsoluteFill>
      {bands.map((b, i) => (
        <AbsoluteFill key={i} style={{ clipPath: `inset(${b.top}% 0 ${Math.max(0, 100 - b.top - b.h)}% 0)`, transform: `translateX(${b.dx}px)`, background: K.bg }}>
          {children}
          {b.wash && <AbsoluteFill style={{ background: K.cyan, opacity: 0.22, mixBlendMode: "screen" }} />}
        </AbsoluteFill>
      ))}
    </AbsoluteFill>
  );
};

// datamosh blocks
export const Blocks: React.FC<{ amt: number }> = ({ amt }) => {
  const f = useCurrentFrame();
  if (amt < 0.15) return null;
  const n = Math.round(6 + amt * 14);
  const cols = [K.blue, K.cyan, K.ice, K.deep, K.blue];
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: n }, (_, i) => {
        const r = (k: string) => random(`bl-${f}-${i}-${k}`);
        const w = 8 * Math.round(4 + r("w") * 40);
        const h = 8 * Math.round(1 + r("h") * 6);
        return <div key={i} style={{ position: "absolute", left: 8 * Math.round(r("x") * 135) - 40, top: 8 * Math.round(r("y") * 240), width: w, height: h, background: cols[Math.floor(r("c") * cols.length)], opacity: 0.35 + r("o") * 0.5 * amt, mixBlendMode: "screen" }} />;
      })}
    </AbsoluteFill>
  );
};

// ---------------- type ----------------

// Bitmap pixel type: drawn tiny, hard-thresholded, scaled up with nearest-neighbour sampling
export type Seg = [string, string];
export const ADV = 7.2; // JetBrains Mono advance at 12px
export const PixelText: React.FC<{ segs: Seg[]; px: number; glow?: string; style?: React.CSSProperties; chars?: number }> = ({ segs, px, glow, style, chars }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const full = segs.map((s) => s[0]).join("");
  const len = full.length;
  const W = Math.ceil(len * ADV) + 3;
  const H = 16;
  const shown = chars ?? len;
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, W, H);
    ctx.font = `800 12px "${MONO}"`;
    ctx.textBaseline = "alphabetic";
    let x = 1;
    let left = shown;
    for (const [t, col] of segs) {
      const s = t.slice(0, Math.max(0, left));
      left -= t.length;
      ctx.fillStyle = col;
      ctx.fillText(s, x, 12);
      x += t.length * ADV;
    }
    const img = ctx.getImageData(0, 0, W, H);
    for (let i = 3; i < img.data.length; i += 4) img.data[i] = img.data[i] > 96 ? 255 : 0;
    ctx.putImageData(img, 0, 0);
  });
  return <canvas ref={ref} width={W} height={H} style={{ width: W * px, height: H * px, imageRendering: "pixelated", filter: glow ? `drop-shadow(0 0 ${px * 1.6}px ${glow})` : undefined, ...style }} />;
};

// Chunky extruded title
export const Chunky: React.FC<{ text: string; size: number; at: number }> = ({ text, size, at }) => {
  const f = useCurrentFrame();
  const t = ease(f, at, at + 12);
  const depth = 16;
  const base: React.CSSProperties = { position: "absolute", left: 0, right: 0, textAlign: "center", fontFamily: ANTON, fontSize: size, lineHeight: 1, letterSpacing: 3, whiteSpace: "nowrap" };
  return (
    <div style={{ position: "relative", height: size * 1.1, opacity: t, transform: `scale(${1.3 - 0.3 * t}) skewX(-7deg)`, filter: t < 0.98 ? `blur(${(1 - t) * 14}px)` : undefined }}>
      {Array.from({ length: depth }, (_, i) => {
        const k = depth - i;
        const col = interpolate(k, [1, depth], [0, 1]);
        return (
          <div key={i} style={{ ...base, top: 0, transform: `translate(${k * 1.5}px, ${k * 2.1}px)`, color: col < 0.25 ? "#2B5FD8" : col < 0.6 ? "#143A96" : "#081638" }}>
            {text}
          </div>
        );
      })}
      <div style={{ ...base, top: 0, color: "transparent", WebkitTextStroke: `10px ${K.cyan}`, filter: `drop-shadow(0 0 18px ${K.cyan})`, opacity: 0.85 }}>{text}</div>
      <div style={{ ...base, top: 0, color: "transparent", backgroundImage: `linear-gradient(180deg, #FFFFFF 0%, #E3F5FF 46%, #8FD0FF 50%, #D6EFFF 72%, #FFFFFF 100%)`, WebkitBackgroundClip: "text", backgroundClip: "text" }}>{text}</div>
    </div>
  );
};

export const Band: React.FC<{ text: string; at: number }> = ({ text, at }) => {
  const f = useCurrentFrame();
  const r = ease(f, at, at + 14);
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 28 }}>
      <div style={{ width: 150 * r, height: 6, background: K.cyan, boxShadow: `0 0 14px ${K.cyan}` }} />
      <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 64, letterSpacing: 16, color: K.ice, opacity: ease(f, at + 4, at + 14), textShadow: `-3px 0 rgba(70,227,255,0.85), 3px 0 rgba(255,59,59,0.55), 0 0 22px rgba(70,227,255,0.45)` }}>{text}</div>
      <div style={{ width: 150 * r, height: 6, background: K.cyan, boxShadow: `0 0 14px ${K.cyan}` }} />
    </div>
  );
};

export const Logo: React.FC<{ at: number; size: number }> = ({ at, size }) => {
  const f = useCurrentFrame();
  const t = ease(f, at, at + 10);
  return (
    <div style={{ display: "flex", justifyContent: "center", opacity: t > 0 ? 1 : 0, transform: `scale(${0.7 + 0.3 * t})` }}>
      <Img src={staticFile("brand/kubernetes-icon-color.svg")} style={{ width: size, height: size * (223.35 / 230.1), filter: `drop-shadow(0 0 ${24 * t}px rgba(50,108,229,0.8))` }} />
    </div>
  );
};

// ---------------- backdrop ----------------

export const Grid: React.FC<{ horizon: number; opacity?: number }> = ({ horizon, opacity = 1 }) => {
  const f = useCurrentFrame();
  const H = 1920 - horizon;
  const rows = Array.from({ length: 14 }, (_, i) => {
    const p = ((i + (f * 0.035) % 1) / 14) ** 2.2;
    return horizon + p * H;
  });
  const cols = Array.from({ length: 21 }, (_, i) => (i - 10) * 260);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity }}>
      <defs>
        <linearGradient id="gfade" x1="0" y1={horizon} x2="0" y2="1920" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={K.blue} stopOpacity="0" />
          <stop offset="0.25" stopColor={K.blue} stopOpacity="0.55" />
          <stop offset="1" stopColor={K.cyan} stopOpacity="0.8" />
        </linearGradient>
      </defs>
      <rect x={0} y={horizon - 160} width={1080} height={320} fill="url(#hglow)" />
      <radialGradient id="hglow" cx="0.5" cy="0.5" r="0.6">
        <stop offset="0" stopColor={K.blue} stopOpacity="0.45" />
        <stop offset="1" stopColor={K.blue} stopOpacity="0" />
      </radialGradient>
      <g stroke="url(#gfade)" strokeWidth={2.4}>
        {rows.map((y, i) => (
          <line key={i} x1={0} x2={1080} y1={y} y2={y} />
        ))}
        {cols.map((x, i) => (
          <line key={`c${i}`} x1={540} y1={horizon} x2={540 + x * 4} y2={1920 + 400} />
        ))}
      </g>
    </svg>
  );
};

export const Backdrop: React.FC<{ horizon?: number }> = ({ horizon }) => (
  <>
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 42%, #0C1E48 0%, ${K.bg} 62%)` }} />
    {horizon !== undefined && <Grid horizon={horizon} />}
  </>
);

// ---------------- finishing ----------------

export const SPLIT = [3, 7, 14];
export const CRT: React.FC<{ amt: number }> = ({ amt }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.26) 0 2px, rgba(0,0,0,0) 2px 5px)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.6) 100%)" }} />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: 0.06 + amt * 0.3, mixBlendMode: "screen" }}>
        <filter id="kgrain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={f % 30} />
          <feColorMatrix values="0 0 0 0 0.75  0 0 0 0 0.85  0 0 0 0 1  0 0 0 1.2 0" />
        </filter>
        <rect width={1080} height={1920} filter="url(#kgrain)" />
      </svg>
    </AbsoluteFill>
  );
};

// RGB-split filters (put once in the composition) and the filter for a glitch amount
export const SplitDefs: React.FC = () => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    {SPLIT.map((n) => (
      <filter key={n} id={`ksplit${n}`} x="-5%" y="0" width="110%" height="100%" colorInterpolationFilters="sRGB">
        <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
        <feOffset in="r" dx={n} result="r2" />
        <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="gb" />
        <feOffset in="gb" dx={-n} result="gb2" />
        <feBlend in="r2" in2="gb2" mode="screen" />
      </filter>
    ))}
  </svg>
);
export const splitFilter = (g: number) => {
  const sp = g * 14;
  const sid = sp < 2 ? null : sp < 5 ? SPLIT[0] : sp < 10 ? SPLIT[1] : SPLIT[2];
  return sid ? `url(#ksplit${sid})` : undefined;
};
