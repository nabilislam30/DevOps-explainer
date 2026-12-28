// Stage pieces every interview episode shares: the moving camera rig with whip cuts, the room atmosphere
// (drifting haze, dust, a slow key-light sweep), film grain and vignette.
import React from "react";
import { AbsoluteFill, Easing, random, useCurrentFrame } from "remotion";
import { IQ, INOUT, r01 } from "./theme";

// Camera keys: [frame, focusX, focusY, scale, rotateDeg?]. The focus point sits at (540, 860) on screen.
export type Key = [number, number, number, number, number?];
export const cam = (f: number, keys: Key[]) => {
  let k = 0;
  while (k < keys.length - 1 && f > keys[k + 1][0]) k++;
  const a = keys[k];
  const b = keys[Math.min(k + 1, keys.length - 1)];
  const t = b[0] === a[0] ? 1 : INOUT(Math.max(0, Math.min(1, (f - a[0]) / (b[0] - a[0]))));
  return { fx: a[1] + (b[1] - a[1]) * t, fy: a[2] + (b[2] - a[2]) * t, s: a[3] + (b[3] - a[3]) * t, r: (a[4] ?? 0) + ((b[4] ?? 0) - (a[4] ?? 0)) * t };
};
const drift = (f: number, amp: number) => ({ x: Math.sin(f / 41) * amp + Math.sin(f / 19) * amp * 0.35, y: Math.cos(f / 47) * amp * 0.8 });

// A shot: camera move inside, whip-pan in from the right and out to the left with motion blur.
// `whip` can be "none" for the first or last shot. `shake(f)` returns 0..1.
export const Shot: React.FC<{
  from: number;
  to: number;
  keys: Key[];
  shake?: (f: number) => number;
  whipIn?: boolean;
  whipOut?: boolean;
  focusY?: number;
  children: React.ReactNode;
}> = ({ from, to, keys, shake, whipIn = true, whipOut = true, focusY = 860, children }) => {
  const f = useCurrentFrame();
  if (f < from - 10 || f > to + 10) return null;
  const c = cam(f, keys);
  const d = drift(f, 5);
  const sh = shake ? shake(f) : 0;
  const sx = (random(`sx${f}`) - 0.5) * 22 * sh;
  const sy = (random(`sy${f}`) - 0.5) * 22 * sh;
  const tin = whipIn ? r01(f, from - 10, from + 6, Easing.out(Easing.cubic)) : f >= from ? 1 : 0;
  const tout = whipOut ? r01(f, to - 6, to + 10, Easing.in(Easing.cubic)) : f > to ? 1 : 0;
  const whip = (1 - tin) * 1000 - tout * 1000;
  const blur = (1 - tin) * 22 + tout * 22;
  return (
    <AbsoluteFill style={{ filter: blur > 0.3 ? `blur(${blur}px)` : undefined, opacity: Math.min(1, tin * 1.5) * Math.min(1, (1 - tout) * 1.5) }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 1080,
          height: 1920,
          transformOrigin: "0 0",
          transform: `translate(${540 - c.fx * c.s + d.x + sx + whip}px, ${focusY - c.fy * c.s + d.y + sy}px) scale(${c.s}) rotate(${c.r}deg)`,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};

// Room atmosphere behind everything: a deep graphite gradient, a cyan key light that breathes, haze and dust.
export const Atmosphere: React.FC<{ tint?: string; o?: number }> = ({ tint = IQ.cyan, o = 1 }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: o, pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 90% 60% at ${50 + Math.sin(f / 120) * 8}% ${28 + Math.cos(f / 150) * 4}%, ${tint}22, transparent 70%), linear-gradient(180deg, ${IQ.wall2} 0%, ${IQ.bg} 75%)` }} />
      {/* slow volumetric beam */}
      <div style={{ position: "absolute", left: 200 + Math.sin(f / 90) * 60, top: -300, width: 380, height: 2600, background: `linear-gradient(180deg, ${tint}26, transparent 70%)`, transform: "rotate(18deg)", filter: "blur(30px)", mixBlendMode: "screen" }} />
      {Array.from({ length: 46 }, (_, i) => {
        const x = ((random(`ax${i}`) * 1200 + f * (0.2 + random(`av${i}`) * 0.6)) % 1200) - 60;
        const y = ((random(`ay${i}`) * 2000 - f * (0.15 + random(`aw${i}`) * 0.5) + 6000) % 2000) - 40;
        const r = 1 + random(`ar${i}`) * 2.6;
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(f / (20 + random(`at${i}`) * 30) + i));
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: r * 2, height: r * 2, borderRadius: r, background: IQ.steel, opacity: 0.22 * tw, filter: "blur(.7px)" }} />;
      })}
    </AbsoluteFill>
  );
};

// Animated film grain (SVG turbulence, reseeded every 2 frames) plus a soft vignette.
export const Finish: React.FC<{ grain?: number }> = ({ grain = 0.07 }) => {
  const f = useCurrentFrame();
  const seed = Math.floor(f / 2) % 97;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: grain, mixBlendMode: "overlay" }}>
        <filter id={`iqgrain${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={seed} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="1080" height="1920" filter={`url(#iqgrain${seed})`} />
      </svg>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 62% at 50% 46%, transparent 55%, rgba(0,0,0,.72) 100%)" }} />
    </AbsoluteFill>
  );
};

// Glass panel used by cards and terminals.
export const glass = (accent: string = IQ.cyan): React.CSSProperties => ({
  background: "linear-gradient(160deg, rgba(24,33,46,.92), rgba(9,13,20,.94))",
  border: `1.5px solid ${accent}40`,
  borderRadius: 34,
  boxShadow: `0 40px 90px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.03) inset, 0 0 60px ${accent}18`,
});
