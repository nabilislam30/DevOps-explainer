import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { alpha, K } from "./style";

// ---------- Background: floating stars + rounded geometric shapes ----------
const STARS = Array.from({ length: 110 }, (_, i) => ({
  x: random(`sx-${i}`) * 1920,
  y: random(`sy-${i}`) * 1080,
  r: 1 + random(`sr-${i}`) * 2.4,
  ph: random(`sp-${i}`) * Math.PI * 2,
  depth: 0.3 + random(`sd-${i}`) * 0.7,
}));
const SHAPES = [
  { kind: "circle", x: 1720, y: 170, s: 120, c: "#1E2A5E" },
  { kind: "tri", x: 210, y: 930, s: 110, c: "#2A1F57" },
  { kind: "square", x: 1780, y: 860, s: 90, c: "#173254" },
  { kind: "ring", x: 120, y: 260, s: 80, c: "#22306A" },
  { kind: "hex", x: 1000, y: 1010, s: 70, c: "#1E2A5E" },
  { kind: "circle", x: 640, y: 90, s: 40, c: "#2A1F57" },
];

export const SpaceBackground: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: K.bg, overflow: "hidden" }}>
      {/* soft nebula glows */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 18% 30%, ${alpha(K.violet, 0.16)} 0%, transparent 38%), radial-gradient(circle at 82% 72%, ${alpha(K.cyan, 0.1)} 0%, transparent 40%)`,
        }}
      />
      {/* planet, bottom-left */}
      <div
        style={{
          position: "absolute",
          left: -220,
          bottom: -320,
          width: 640,
          height: 640,
          borderRadius: "50%",
          background: "#141D45",
          boxShadow: `inset -40px -30px 0 #10173A, 0 0 80px ${alpha(K.violet, 0.15)}`,
        }}
      />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {STARS.map((s, i) => (
          <circle
            key={i}
            cx={(s.x - frame * 0.08 * s.depth + 1920) % 1920}
            cy={s.y}
            r={s.r}
            fill="#FFFFFF"
            opacity={0.25 + 0.6 * (0.5 + 0.5 * Math.sin(frame / 25 + s.ph)) * s.depth}
          />
        ))}
        {SHAPES.map((g, i) => {
          const bob = Math.sin(frame / 90 + i) * 14;
          const rot = frame * (i % 2 ? 0.12 : -0.1);
          const t = `translate(${g.x},${g.y + bob}) rotate(${rot})`;
          const s = g.s;
          if (g.kind === "circle") return <circle key={i} transform={t} r={s / 2} fill={g.c} opacity={0.8} />;
          if (g.kind === "ring") return <circle key={i} transform={t} r={s / 2} fill="none" stroke={g.c} strokeWidth={14} opacity={0.9} />;
          if (g.kind === "square") return <rect key={i} transform={t} x={-s / 2} y={-s / 2} width={s} height={s} rx={s * 0.22} fill={g.c} opacity={0.8} />;
          if (g.kind === "tri")
            return (
              <path
                key={i}
                transform={t}
                d={`M0,${-s / 2} L${s / 2},${s / 2.4} L${-s / 2},${s / 2.4} Z`}
                fill={g.c}
                stroke={g.c}
                strokeWidth={18}
                strokeLinejoin="round"
                opacity={0.8}
              />
            );
          const hex = Array.from({ length: 6 }, (_, k) => {
            const a = (k / 6) * Math.PI * 2;
            return `${(Math.cos(a) * s) / 2},${(Math.sin(a) * s) / 2}`;
          }).join(" ");
          return <polygon key={i} transform={t} points={hex} fill={g.c} stroke={g.c} strokeWidth={10} strokeLinejoin="round" opacity={0.8} />;
        })}
      </svg>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 85% at 50% 50%, transparent 60%, rgba(0,0,0,0.45) 100%)" }} />
    </AbsoluteFill>
  );
};

// ---------- Characters & props (all SVG, flat vector) ----------
export const K8sPod: React.FC<{ size?: number; mood?: "happy" | "worried" | "neutral"; badge?: boolean }> = ({
  size = 260,
  mood = "happy",
  badge = false,
}) => (
  <svg width={size} height={size} viewBox="0 0 200 200" style={{ overflow: "visible" }}>
    <ellipse cx={100} cy={190} rx={66} ry={9} fill="rgba(0,0,0,0.35)" />
    <rect x={30} y={44} width={140} height={136} rx={36} fill={K.cyan} />
    <rect x={30} y={140} width={140} height={40} rx={20} fill={K.cyanDark} opacity={0.35} />
    <rect x={22} y={30} width={156} height={36} rx={18} fill={K.cyanDark} />
    <rect x={44} y={80} width={16} height={62} rx={8} fill="#FFFFFF" opacity={0.28} />
    {/* face */}
    <ellipse cx={82} cy={106} rx={10} ry={mood === "worried" ? 11 : 13} fill={K.bg} />
    <ellipse cx={118} cy={106} rx={10} ry={mood === "worried" ? 11 : 13} fill={K.bg} />
    <circle cx={85} cy={101} r={3.2} fill="#FFFFFF" />
    <circle cx={121} cy={101} r={3.2} fill="#FFFFFF" />
    {mood === "worried" ? (
      <>
        <path d="M70 88 L92 94" stroke={K.bg} strokeWidth={5} strokeLinecap="round" />
        <path d="M130 88 L108 94" stroke={K.bg} strokeWidth={5} strokeLinecap="round" />
        <path d="M86 146 Q100 134 114 146" stroke={K.bg} strokeWidth={6} fill="none" strokeLinecap="round" />
      </>
    ) : mood === "happy" ? (
      <path d="M84 136 Q100 152 116 136" stroke={K.bg} strokeWidth={6} fill="none" strokeLinecap="round" />
    ) : (
      <path d="M88 140 L112 140" stroke={K.bg} strokeWidth={6} strokeLinecap="round" />
    )}
    <circle cx={66} cy={128} r={8} fill="#FF7AA8" opacity={0.45} />
    <circle cx={134} cy={128} r={8} fill="#FF7AA8" opacity={0.45} />
    {badge ? (
      <g transform="translate(150,150)">
        <circle r={24} fill={K.violet} stroke={K.bg} strokeWidth={5} />
        <rect x={-11} y={-9} width={22} height={18} rx={4} fill="none" stroke="#FFFFFF" strokeWidth={3.5} />
        <circle cx={-3} cy={-2} r={3} fill="#FFFFFF" />
        <path d="M4 -2 L8 -2 M4 4 L8 4" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />
      </g>
    ) : null}
  </svg>
);

export const AwsS3Bucket: React.FC<{ size?: number }> = ({ size = 240 }) => (
  <svg width={size} height={size * 1.1} viewBox="0 0 200 220" style={{ overflow: "visible" }}>
    <ellipse cx={100} cy={210} rx={64} ry={8} fill="rgba(0,0,0,0.35)" />
    <path d="M26 52 L174 52 L152 192 Q100 212 48 192 Z" fill={K.aws} />
    <path d="M34 98 Q100 114 166 98 L162 122 Q100 138 38 122 Z" fill="#E07B00" />
    <path d="M42 152 Q100 168 158 152 L155 170 Q100 186 45 170 Z" fill="#E07B00" />
    <ellipse cx={100} cy={52} rx={74} ry={20} fill="#FFC46B" />
    <ellipse cx={100} cy={54} rx={60} ry={13} fill="#7A3E00" />
    <rect x={44} y={70} width={12} height={90} rx={6} fill="#FFFFFF" opacity={0.25} />
  </svg>
);

export const KeyIcon: React.FC<{ size?: number; color: string }> = ({ size = 140, color }) => (
  <svg width={size} height={size * 0.5} viewBox="0 0 140 70" style={{ overflow: "visible" }}>
    <circle cx={34} cy={35} r={26} fill={color} />
    <circle cx={34} cy={35} r={10} fill={K.bg} />
    <rect x={54} y={27} width={80} height={16} rx={8} fill={color} />
    <rect x={104} y={38} width={12} height={20} rx={4} fill={color} />
    <rect x={122} y={38} width={10} height={14} rx={4} fill={color} />
    <circle cx={26} cy={24} r={5} fill="#FFFFFF" opacity={0.45} />
  </svg>
);

export const Gear: React.FC<{ size: number; color: string; rotate: number }> = ({ size, color, rotate }) => {
  const teeth = 10;
  const d = Array.from({ length: teeth }, (_, i) => {
    const a = (i / teeth) * Math.PI * 2;
    return `M${Math.cos(a) * 38},${Math.sin(a) * 38} L${Math.cos(a) * 50},${Math.sin(a) * 50}`;
  }).join(" ");
  return (
    <svg width={size} height={size} viewBox="-60 -60 120 120" style={{ rotate: `${rotate}deg` }}>
      <path d={d} stroke={color} strokeWidth={14} strokeLinecap="round" />
      <circle r={40} fill={color} />
      <circle r={16} fill={K.panel2} />
    </svg>
  );
};

export const CloudIcon: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size * 0.66} viewBox="0 0 150 100">
    <path
      d="M38 90 C14 90 6 70 14 56 C20 44 34 40 42 44 C46 22 64 10 84 12 C104 14 116 30 116 46 C134 44 146 58 144 72 C142 86 130 90 120 90 Z"
      fill={color}
    />
    <path d="M40 62 C44 54 52 52 58 54" stroke="#FFFFFF" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.5} />
  </svg>
);

export const CheckDot: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 48 48">
    <circle cx={24} cy={24} r={22} fill={color} />
    <path d="M14 25 L21 32 L35 17" stroke={K.bg} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const Warn: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 48 48">
    <path d="M24 5 L45 42 H3 Z" fill={color} stroke={color} strokeWidth={4} strokeLinejoin="round" />
    <rect x={21.5} y={17} width={5} height={14} rx={2.5} fill={K.bg} />
    <circle cx={24} cy={36} r={3} fill={K.bg} />
  </svg>
);

// ---------- Scene chrome ----------
export const fadeWindow = (frame: number, dur: number) =>
  interpolate(frame, [0, 14, dur - 18, dur], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
