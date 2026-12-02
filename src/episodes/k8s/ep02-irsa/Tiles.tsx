import React from "react";
import { BucketGlyph, heptagon, IsoCubeGlyph, RoleGlyph, TokenSwapGlyph } from "./IconStyles";
import { K, ROUND } from "./style";

// Style A · cloud-diagram tiles (K8s-blue heptagons, AWS-style category tiles)
export const K8S_BLUE = "#326CE5";
export const AWS_STORAGE = ["#1B660F", "#6CAE3E"];
export const AWS_SECURITY = ["#BD0816", "#FF5252"];

const Grad: React.FC<{ id: string; c: string[] }> = ({ id, c }) => (
  <defs>
    <linearGradient id={id} x1="0" y1="1" x2="1" y2="0">
      <stop offset="0%" stopColor={c[0]} />
      <stop offset="100%" stopColor={c[1]} />
    </linearGradient>
  </defs>
);

const Tile: React.FC<{ size: number; grad: string[]; id: string; glow?: string; children: React.ReactNode }> = ({
  size,
  grad,
  id,
  glow,
  children,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 200 200"
    style={{ overflow: "visible", filter: glow ? `drop-shadow(0 0 18px ${glow}) drop-shadow(0 0 40px ${glow}88)` : "drop-shadow(0 16px 24px rgba(0,0,0,0.45))" }}
  >
    <Grad id={id} c={grad} />
    <rect x={10} y={10} width={180} height={180} rx={30} fill={`url(#${id})`} />
    <rect x={10} y={10} width={180} height={90} rx={30} fill="#FFFFFF" opacity={0.06} />
    {children}
  </svg>
);

const Hept: React.FC<{ size: number; glow?: string; children: React.ReactNode; label: string; color?: string }> = ({
  size,
  glow,
  children,
  label,
  color = K8S_BLUE,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 200 200"
    style={{ overflow: "visible", filter: glow ? `drop-shadow(0 0 18px ${glow}) drop-shadow(0 0 40px ${glow}88)` : "drop-shadow(0 16px 24px rgba(0,0,0,0.45))" }}
  >
    <polygon points={heptagon(90)} fill={color} stroke={color} strokeWidth={18} strokeLinejoin="round" />
    <polygon points={heptagon(90)} fill="none" stroke="#FFFFFF" strokeOpacity={0.12} strokeWidth={4} strokeLinejoin="round" />
    {children}
    <text x={100} y={172} textAnchor="middle" fontFamily={ROUND} fontWeight={800} fontSize={22} fill="#FFFFFF">
      {label}
    </text>
  </svg>
);

export const PodTile: React.FC<{ size: number; glow?: string; badge?: boolean }> = ({ size, glow, badge }) => (
  <div style={{ position: "relative", width: size, height: size }}>
    <Hept size={size} glow={glow} label="pod">
      <g transform="translate(0,-8)">
        <IsoCubeGlyph stroke="#FFFFFF" />
      </g>
    </Hept>
    {badge ? (
      <div style={{ position: "absolute", right: -size * 0.1, top: -size * 0.04 }}>
        <ServiceAccountTile size={size * 0.42} glow={K.violet} />
      </div>
    ) : null}
  </div>
);

export const ServiceAccountTile: React.FC<{ size: number; glow?: string }> = ({ size, glow }) => (
  <Hept size={size} glow={glow} label="sa">
    <g fill="none" stroke="#FFFFFF" strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" transform="translate(0,-8)">
      <rect x={58} y={66} width={84} height={64} rx={10} />
      <circle cx={84} cy={94} r={10} />
      <path d="M70 120 C74 110 94 110 98 120" />
      <path d="M112 88 L130 88 M112 104 L126 104" />
    </g>
  </Hept>
);

export const S3Tile: React.FC<{ size: number; glow?: string }> = ({ size, glow }) => (
  <Tile size={size} grad={AWS_STORAGE} id="t-s3" glow={glow}>
    <BucketGlyph stroke="#FFFFFF" />
  </Tile>
);

export const StsTile: React.FC<{ size: number; glow?: string; spin?: number }> = ({ size, glow, spin = 0 }) => (
  <Tile size={size} grad={AWS_SECURITY} id="t-sts" glow={glow}>
    <g transform={`rotate(${spin} 100 100)`}>
      <TokenSwapGlyph stroke="#FFFFFF" />
    </g>
  </Tile>
);

export const RoleTile: React.FC<{ size: number; glow?: string }> = ({ size, glow }) => (
  <Tile size={size} grad={AWS_SECURITY} id="t-role" glow={glow}>
    <RoleGlyph stroke="#FFFFFF" />
  </Tile>
);

export const CloudTile: React.FC<{ size: number; grad: string[]; id: string; glyph?: string }> = ({ size, grad, id, glyph = "#FFFFFF" }) => (
  <Tile size={size} grad={grad} id={id}>
    <path
      d="M66 134 C48 134 42 120 48 110 C52 102 62 100 68 102 C70 86 84 76 100 77 C116 78 126 90 126 102 C140 100 150 110 149 121 C148 131 140 134 132 134 Z"
      fill="none"
      stroke={glyph}
      strokeWidth={8}
      strokeLinejoin="round"
    />
  </Tile>
);
