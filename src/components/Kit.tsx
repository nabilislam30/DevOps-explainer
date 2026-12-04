import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { usePalette, withAlpha } from "../palettes";
import { DISPLAY, MONO } from "../theme";
import { CL, fadeIn, pop } from "./anim";

// Small building blocks shared by Case Files #006–#008.

// A rounded panel that pops in at `at`.
export const Panel: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  at?: number;
  color?: string;
  glow?: number;
  fill?: string;
  radius?: number;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}> = ({ x, y, w, h, at = 0, color, glow = 0, fill, radius = 28, style, children }) => {
  const f = useCurrentFrame();
  const p = usePalette();
  const k = pop(f, at, 14);
  const c = color ?? p.line;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: radius,
        backgroundColor: fill ?? p.panel,
        border: `4px solid ${c}`,
        boxShadow: glow > 0 ? `0 0 ${50 * glow}px ${withAlpha(c, 0.45 * glow)}` : "0 18px 40px rgba(0,0,0,0.4)",
        boxSizing: "border-box",
        scale: String(0.85 + 0.15 * k),
        opacity: Math.min(1, k * 1.4),
        ...style,
      }}
    >
      {children}
    </div>
  );
};

// Mono label pill.
export const Tag: React.FC<{ color: string; ink?: string; size?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  color,
  ink,
  size = 24,
  children,
  style,
}) => (
  <span
    style={{
      display: "inline-block",
      padding: `${size * 0.18}px ${size * 0.55}px`,
      borderRadius: size * 0.35,
      backgroundColor: color,
      color: ink ?? "#06080D",
      fontFamily: MONO,
      fontWeight: 700,
      fontSize: size,
      letterSpacing: 2,
      ...style,
    }}
  >
    {children}
  </span>
);

// Centred text block at a fixed top.
export const Line: React.FC<{
  top: number;
  at: number;
  to?: number;
  size?: number;
  weight?: number;
  color?: string;
  mono?: boolean;
  children: React.ReactNode;
}> = ({ top, at, to = 1e9, size = 48, weight = 700, color, mono, children }) => {
  const f = useCurrentFrame();
  const p = usePalette();
  const o = Math.min(fadeIn(f, at), interpolate(f, [to - 8, to], [1, 0], CL));
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 70,
        right: 70,
        textAlign: "center",
        fontFamily: mono ? MONO : DISPLAY,
        fontWeight: weight,
        fontSize: size,
        lineHeight: 1.15,
        letterSpacing: mono ? 3 : 0,
        color: color ?? p.ink,
        opacity: o,
        translate: `0px ${interpolate(f, [at, at + 14], [20, 0], { ...CL, easing: Easing.bezier(0.16, 1, 0.3, 1) })}px`,
      }}
    >
      {children}
    </div>
  );
};

// A token that travels from a → b between `at` and `at + dur`.
export const Mover: React.FC<{
  from: { x: number; y: number };
  to: { x: number; y: number };
  at: number;
  dur?: number;
  arc?: number;
  hide?: boolean;
  children: React.ReactNode;
}> = ({ from, to, at, dur = 30, arc = 0, hide = true, children }) => {
  const f = useCurrentFrame();
  if (f < at) return null;
  const t = interpolate(f, [at, at + dur], [0, 1], { ...CL, easing: Easing.inOut(Easing.cubic) });
  if (hide && t >= 1 && f > at + dur + 6) return null;
  const x = from.x + (to.x - from.x) * t;
  const y = from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * arc;
  return (
    <div style={{ position: "absolute", left: x, top: y, translate: "-50% -50%", opacity: fadeIn(f, at, 5) }}>{children}</div>
  );
};

// Dashed connector line that draws itself.
export const Wire: React.FC<{ x1: number; y1: number; x2: number; y2: number; at: number; color: string; dur?: number; width?: number }> = ({
  x1,
  y1,
  x2,
  y2,
  at,
  color,
  dur = 16,
  width = 5,
}) => {
  const f = useCurrentFrame();
  const t = interpolate(f, [at, at + dur], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <line x1={x1} y1={y1} x2={x1 + (x2 - x1) * t} y2={y1 + (y2 - y1) * t} stroke={color} strokeWidth={width} strokeDasharray="14 10" strokeLinecap="round" opacity={t > 0 ? 0.9 : 0} />
    </svg>
  );
};

// Round tick / cross badges.
export const Tick: React.FC<{ size?: number; color: string; ink?: string }> = ({ size = 56, color, ink = "#06080D" }) => (
  <svg width={size} height={size} viewBox="0 0 48 48">
    <circle cx={24} cy={24} r={22} fill={color} />
    <path d="M13 25 L21 33 L36 16" fill="none" stroke={ink} strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const Nope: React.FC<{ size?: number; color: string; ink?: string }> = ({ size = 56, color, ink = "#06080D" }) => (
  <svg width={size} height={size} viewBox="0 0 48 48">
    <circle cx={24} cy={24} r={22} fill={color} />
    <path d="M16 16 L32 32 M32 16 L16 32" fill="none" stroke={ink} strokeWidth={5.5} strokeLinecap="round" />
  </svg>
);

// Contactless "waves" symbol.
export const Waves: React.FC<{ size: number; color: string; t?: number }> = ({ size, color, t = 1 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48">
    {[0, 1, 2, 3].map((i) => (
      <path
        key={i}
        d={`M${10 + i * 8} ${12 - i * 2} Q${18 + i * 9} 24 ${10 + i * 8} ${36 + i * 2}`}
        fill="none"
        stroke={color}
        strokeWidth={4}
        strokeLinecap="round"
        opacity={Math.max(0, Math.min(1, t * 4 - i))}
      />
    ))}
  </svg>
);
