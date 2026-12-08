import React from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";
import { CL } from "../../components/anim";

// Hit effects for the World Cup episode: camera shake and punch-ins, flashes, shockwaves,
// impact rays, confetti, fireworks, floodlights and dust. Everything is deterministic per frame.

const OUT = Easing.out(Easing.cubic);
const FULL: React.CSSProperties = { position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" };

// ---------- camera ----------
export const shake = (f: number, hits: number[], amp = 22, dur = 18) => {
  let x = 0;
  let y = 0;
  let r = 0;
  for (const h of hits) {
    const t = f - h;
    if (t < 0 || t >= dur) continue;
    const k = Math.pow(1 - t / dur, 2) * amp;
    x += (random(`sx${h}_${t}`) - 0.5) * 2 * k;
    y += (random(`sy${h}_${t}`) - 0.5) * 2 * k;
    r += (random(`sr${h}_${t}`) - 0.5) * k * 0.05;
  }
  return { x, y, r };
};

// quick zoom in on the hit, eased back out
export const punch = (f: number, hits: number[], amt = 0.06, dur = 18) => {
  let s = 0;
  for (const h of hits) {
    const t = f - h;
    if (t < 0 || t >= dur) continue;
    s += t < 3 ? (amt * t) / 3 : amt * Math.pow(1 - (t - 3) / (dur - 3), 2);
  }
  return s;
};

// text or objects that slam into place from big and blurred
export const slam = (f: number, at: number, from = 2.2, d = 10) => ({
  opacity: interpolate(f, [at, at + 3], [0, 1], CL),
  scale: String(interpolate(f, [at, at + d * 0.65, at + d], [from, 0.93, 1], CL)),
  filter: `blur(${interpolate(f, [at, at + d * 0.6], [10, 0], CL)}px)`,
});

// red/cyan split that jitters while active
export const glitch = (f: number, from: number, to: number, amt = 9): React.CSSProperties => {
  if (f < from || f >= to || (f - from) % 9 > 5) return {};
  const dx = (random(`g${f}`) - 0.5) * 2 * amt;
  return { textShadow: `${dx}px 0 rgba(255,40,80,0.85), ${-dx}px 0 rgba(40,200,255,0.85)`, translate: `${dx * 0.5}px 0px` };
};

// ---------- overlays ----------
export const Flash: React.FC<{ at: number[]; color?: string; peak?: number; dur?: number }> = ({ at, color = "#FFFFFF", peak = 0.35, dur = 7 }) => {
  const f = useCurrentFrame();
  const o = Math.max(0, ...at.map((h) => interpolate(f - h, [0, 1, dur], [0, peak, 0], CL)));
  return o > 0.005 ? <AbsoluteFill style={{ backgroundColor: color, opacity: o, mixBlendMode: "screen", pointerEvents: "none" }} /> : null;
};

export const Shockwave: React.FC<{ at: number; x: number; y: number; r?: number; color?: string; dur?: number; width?: number }> = ({
  at,
  x,
  y,
  r = 360,
  color = "#FFFFFF",
  dur = 20,
  width = 14,
}) => {
  const f = useCurrentFrame();
  const t = f - at;
  if (t < 0 || t > dur) return null;
  const e = OUT(t / dur);
  return (
    <svg width={1080} height={1920} style={FULL}>
      <circle cx={x} cy={y} r={14 + r * e} fill="none" stroke={color} strokeWidth={Math.max(0.5, width * (1 - e))} opacity={1 - e} />
      <circle cx={x} cy={y} r={8 + r * 0.6 * e} fill="none" stroke={color} strokeWidth={Math.max(0.5, width * 0.5 * (1 - e))} opacity={0.6 * (1 - e)} />
    </svg>
  );
};

export const Rays: React.FC<{ at: number; x: number; y: number; count?: number; r0?: number; r1?: number; color?: string; dur?: number; width?: number; seed?: string }> = ({
  at,
  x,
  y,
  count = 16,
  r0 = 90,
  r1 = 420,
  color = "#FFFFFF",
  dur = 16,
  width = 12,
  seed = "r",
}) => {
  const f = useCurrentFrame();
  const t = f - at;
  if (t < 0 || t > dur) return null;
  const e = OUT(t / dur);
  return (
    <svg width={1080} height={1920} style={FULL}>
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2 + (random(`${seed}${i}`) - 0.5) * 0.3;
        const len = 0.6 + random(`${seed}l${i}`) * 0.6;
        const a1 = r0 + (r1 - r0) * e * 0.55 * len;
        const a2 = r0 + (r1 - r0) * e * len;
        return (
          <line
            key={i}
            x1={x + Math.cos(a) * a1}
            y1={y + Math.sin(a) * a1}
            x2={x + Math.cos(a) * a2}
            y2={y + Math.sin(a) * a2}
            stroke={color}
            strokeWidth={Math.max(0.5, width * (1 - e))}
            strokeLinecap="round"
            opacity={1 - e * e}
          />
        );
      })}
    </svg>
  );
};

export const CONFETTI = ["#FFFFFF", "#CE1124", "#3B82F6", "#8EC5FF", "#E5484D"];

// a burst of confetti thrown from a point
export const Confetti: React.FC<{
  at: number;
  x: number;
  y: number;
  count?: number;
  power?: number;
  spread?: number; // degrees
  angle?: number; // degrees from straight up
  colors?: string[];
  dur?: number;
  seed?: string;
  size?: number;
}> = ({ at, x, y, count = 70, power = 36, spread = 110, angle = 0, colors = CONFETTI, dur = 80, seed = "c", size = 1 }) => {
  const f = useCurrentFrame();
  const t = f - at;
  if (t < 0 || t > dur) return null;
  const drag = 0.9;
  const k = (1 - Math.pow(drag, t)) / (1 - drag);
  const g = 0.9;
  return (
    <svg width={1080} height={1920} style={FULL}>
      {Array.from({ length: count }, (_, i) => {
        const r1 = random(`${seed}a${i}`);
        const r2 = random(`${seed}b${i}`);
        const r3 = random(`${seed}c${i}`);
        const r4 = random(`${seed}d${i}`);
        const a = ((angle + (r1 - 0.5) * spread) * Math.PI) / 180;
        const v = power * (0.45 + r2 * 0.75);
        const px = x + Math.sin(a) * v * k + Math.sin(t * 0.12 + r3 * 6) * 10;
        const py = y - Math.cos(a) * v * k + (g / (1 - drag)) * (t - k) * (0.6 + r4 * 0.5);
        const rot = r3 * 360 + t * (r4 - 0.5) * 24;
        const flip = Math.cos(t * 0.35 + r3 * 6);
        const w = (10 + r4 * 10) * size;
        const h = (6 + r2 * 6) * size;
        return (
          <rect
            key={i}
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            rx={2}
            fill={colors[i % colors.length]}
            opacity={interpolate(t, [0, 2, dur - 20, dur], [0, 1, 1, 0], CL)}
            transform={`translate(${px} ${py}) rotate(${rot}) scale(1 ${flip})`}
          />
        );
      })}
    </svg>
  );
};

// confetti falling from the top of the frame
export const ConfettiRain: React.FC<{ from: number; count?: number; colors?: string[]; seed?: string; speed?: number }> = ({
  from,
  count = 70,
  colors = CONFETTI,
  seed = "rain",
  speed = 7,
}) => {
  const f = useCurrentFrame();
  const t = f - from;
  if (t < 0) return null;
  return (
    <svg width={1080} height={1920} style={FULL}>
      {Array.from({ length: count }, (_, i) => {
        const r1 = random(`${seed}x${i}`);
        const r2 = random(`${seed}y${i}`);
        const r3 = random(`${seed}z${i}`);
        const y = -60 - r2 * 1100 + t * speed * (0.6 + r3 * 0.7);
        if (y < -40 || y > 1960) return null;
        const x = r1 * 1080 + Math.sin(t * 0.06 + r3 * 7) * 40;
        const flip = Math.cos(t * 0.3 + r1 * 6);
        return (
          <rect key={i} x={-8} y={-5} width={16} height={10} rx={2} fill={colors[i % colors.length]} transform={`translate(${x} ${y}) rotate(${r2 * 360 + t * 4}) scale(1 ${flip})`} />
        );
      })}
    </svg>
  );
};

// a firework: optional rocket trail, then a ring of sparks that drift down and fade
export const Firework: React.FC<{ at: number; x: number; y: number; color?: string; count?: number; radius?: number; dur?: number; rise?: number; seed?: string }> = ({
  at,
  x,
  y,
  color = "#FFFFFF",
  count = 34,
  radius = 220,
  dur = 46,
  rise = 14,
  seed = "fw",
}) => {
  const f = useCurrentFrame();
  const t = f - at;
  if (t < -rise || t > dur) return null;
  if (t < 0) {
    const e = 1 + t / rise;
    const ry = y + 520 * (1 - OUT(e));
    return (
      <svg width={1080} height={1920} style={FULL}>
        <line x1={x} y1={ry} x2={x} y2={ry + 60} stroke={color} strokeWidth={5} strokeLinecap="round" opacity={0.5} />
        <circle cx={x} cy={ry} r={6} fill="#FFFFFF" />
      </svg>
    );
  }
  const pos = (i: number, tt: number) => {
    const a = (i / count) * Math.PI * 2 + random(`${seed}${i}`) * 0.25;
    const sp = radius * (0.7 + random(`${seed}s${i}`) * 0.3);
    const e = OUT(Math.min(1, tt / (dur * 0.55)));
    return { px: x + Math.cos(a) * sp * e, py: y + Math.sin(a) * sp * e + 0.06 * tt * tt };
  };
  const fade = 1 - Math.pow(t / dur, 1.6);
  return (
    <svg width={1080} height={1920} style={FULL}>
      {t < 10 ? <circle cx={x} cy={y} r={30 + t * 10} fill={color} opacity={0.35 * (1 - t / 10)} /> : null}
      {Array.from({ length: count }, (_, i) => {
        const a = pos(i, t);
        const b = pos(i, Math.max(0, t - 4));
        const tw = 0.6 + 0.4 * Math.sin(t * 0.9 + i);
        return (
          <g key={i} opacity={fade * tw}>
            <line x1={b.px} y1={b.py} x2={a.px} y2={a.py} stroke={color} strokeWidth={4} strokeLinecap="round" />
            <circle cx={a.px} cy={a.py} r={4} fill="#FFFFFF" />
          </g>
        );
      })}
    </svg>
  );
};

// fast streaks for motion
export const SpeedLines: React.FC<{ from: number; to: number; y0?: number; y1?: number; count?: number; color?: string; seed?: string; dir?: 1 | -1 }> = ({
  from,
  to,
  y0 = 0,
  y1 = 1920,
  count = 22,
  color = "#FFFFFF",
  seed = "sl",
  dir = -1,
}) => {
  const f = useCurrentFrame();
  if (f < from || f > to) return null;
  const t = f - from;
  const o = interpolate(f, [from, from + 6, to - 8, to], [0, 1, 1, 0], CL);
  return (
    <svg width={1080} height={1920} style={{ ...FULL, opacity: o }}>
      {Array.from({ length: count }, (_, i) => {
        const y = y0 + random(`${seed}y${i}`) * (y1 - y0);
        const len = 160 + random(`${seed}l${i}`) * 420;
        const sp = 50 + random(`${seed}s${i}`) * 50;
        const x0 = ((t * sp + random(`${seed}x${i}`) * 1800) % 1800) - 360;
        const x = dir === -1 ? 1080 - x0 : x0;
        return <line key={i} x1={x} y1={y} x2={x - dir * len} y2={y} stroke={color} strokeWidth={2 + random(`${seed}w${i}`) * 3} strokeLinecap="round" opacity={0.25} />;
      })}
    </svg>
  );
};

// ---------- ambience (whole episode) ----------
export const Floodlights: React.FC<{ color?: string }> = ({ color = "#BFD7FF" }) => {
  const f = useCurrentFrame();
  const beams = [
    { x: 90, base: 28, ph: 0 },
    { x: 990, base: -28, ph: 2.1 },
    { x: 540, base: 0, ph: 4.2 },
  ];
  return (
    <svg width={1080} height={1920} style={FULL}>
      <defs>
        <linearGradient id="wc-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity={0.16} />
          <stop offset="0.55" stopColor={color} stopOpacity={0.05} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </linearGradient>
        <radialGradient id="wc-lamp">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.9} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      {beams.map((b, i) => {
        const ang = b.base + 12 * Math.sin(f / 70 + b.ph);
        const op = i === 2 ? 0.6 : 1;
        return (
          <g key={i} opacity={op} transform={`rotate(${ang} ${b.x} -40)`}>
            <polygon points={`${b.x - 14},-40 ${b.x + 14},-40 ${b.x + 300},2100 ${b.x - 300},2100`} fill="url(#wc-beam)" />
          </g>
        );
      })}
      <circle cx={90} cy={-20} r={90} fill="url(#wc-lamp)" opacity={0.45} />
      <circle cx={990} cy={-20} r={90} fill="url(#wc-lamp)" opacity={0.45} />
    </svg>
  );
};

export const Dust: React.FC<{ count?: number; color?: string }> = ({ count = 46, color = "#BFD7FF" }) => {
  const f = useCurrentFrame();
  return (
    <svg width={1080} height={1920} style={FULL}>
      {Array.from({ length: count }, (_, i) => {
        const r1 = random(`d1${i}`);
        const r2 = random(`d2${i}`);
        const r3 = random(`d3${i}`);
        const y = ((r2 * 2200 - f * (0.5 + r3 * 1.2)) % 2200 + 2200) % 2200 - 140;
        const x = r1 * 1080 + Math.sin(f / 50 + r3 * 9) * 24;
        const tw = 0.5 + 0.5 * Math.sin(f / 12 + r1 * 20);
        return <circle key={i} cx={x} cy={y} r={1.5 + r3 * 3.5} fill={color} opacity={(0.08 + 0.3 * r2) * tw} />;
      })}
    </svg>
  );
};
