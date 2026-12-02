import React from "react";

type P = { size?: number; color?: string; style?: React.CSSProperties };

// Padlock. `open` 0 → closed, 1 → shackle lifted & swung open.
export const Lock: React.FC<P & { open?: number }> = ({
  size = 48,
  color = "currentColor",
  open = 0,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 48 48" style={style}>
    <g
      style={{
        transformOrigin: "34px 22px",
        transform: `translateY(${-6 * open}px) rotate(${open * 35}deg)`,
      }}
    >
      <path
        d="M14 22 V15 a10 10 0 0 1 20 0 V22"
        fill="none"
        stroke={color}
        strokeWidth={5}
        strokeLinecap="round"
      />
    </g>
    <rect x={8} y={21} width={32} height={23} rx={5} fill={color} />
    <circle cx={24} cy={31} r={3.2} fill="#06080D" />
    <rect x={22.6} y={31} width={2.8} height={7} rx={1.4} fill="#06080D" />
  </svg>
);

export const Phone: React.FC<P> = ({ size = 120, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={style}>
    <rect x={27} y={6} width={46} height={88} rx={10} fill="none" stroke={color} strokeWidth={5} />
    <rect x={42} y={13} width={16} height={4} rx={2} fill={color} />
    <rect x={34} y={30} width={24} height={9} rx={4.5} fill={color} opacity={0.5} />
    <rect x={42} y={45} width={24} height={9} rx={4.5} fill={color} />
    <rect x={34} y={60} width={18} height={9} rx={4.5} fill={color} opacity={0.5} />
  </svg>
);

export const Server: React.FC<P> = ({ size = 120, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={style}>
    {[10, 38, 66].map((y) => (
      <g key={y}>
        <rect x={12} y={y} width={76} height={24} rx={6} fill="none" stroke={color} strokeWidth={5} />
        <circle cx={26} cy={y + 12} r={3.5} fill={color} />
        <rect x={50} y={y + 9} width={28} height={6} rx={3} fill={color} opacity={0.5} />
      </g>
    ))}
  </svg>
);

export const Key: React.FC<P> = ({ size = 48, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" style={style}>
    <circle cx={15} cy={24} r={9} fill="none" stroke={color} strokeWidth={5} />
    <path d="M24 24 H44 M37 24 V32 M43 24 V30" stroke={color} strokeWidth={5} strokeLinecap="round" fill="none" />
  </svg>
);

export const Eye: React.FC<P> = ({ size = 48, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" style={style}>
    <path d="M3 24 C11 11 37 11 45 24 C37 37 11 37 3 24 Z" fill="none" stroke={color} strokeWidth={4.5} strokeLinejoin="round" />
    <circle cx={24} cy={24} r={7} fill={color} />
  </svg>
);

export const Check: React.FC<P> = ({ size = 48, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" style={style}>
    <circle cx={24} cy={24} r={22} fill={color} />
    <path d="M14 25 L21 32 L35 17" stroke="#06080D" strokeWidth={5.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const Cross: React.FC<P> = ({ size = 48, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" style={style}>
    <circle cx={24} cy={24} r={22} fill={color} />
    <path d="M16 16 L32 32 M32 16 L16 32" stroke="#06080D" strokeWidth={5.5} strokeLinecap="round" />
  </svg>
);

export const Warn: React.FC<P> = ({ size = 48, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" style={style}>
    <path d="M24 5 L45 42 H3 Z" fill={color} strokeLinejoin="round" stroke={color} strokeWidth={3} />
    <rect x={21.5} y={17} width={5} height={14} rx={2.5} fill="#06080D" />
    <circle cx={24} cy={36} r={2.8} fill="#06080D" />
  </svg>
);

// Generic paper plane (not a brand logo)
export const Plane: React.FC<P> = ({ size = 48, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" style={style}>
    <path d="M4 22 L44 5 L36 43 L24 31 Z" fill={color} />
    <path d="M24 31 L44 5 L18 27 L19 40 Z" fill="#06080D" opacity={0.35} />
  </svg>
);

export const Code: React.FC<P> = ({ size = 48, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" style={style}>
    <path d="M16 13 L5 24 L16 35 M32 13 L43 24 L32 35 M27 9 L21 39" stroke={color} strokeWidth={4.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const Badge: React.FC<P> = ({ size = 48, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" style={style}>
    <path d="M24 3 L42 10 V23 C42 34 34 42 24 45 C14 42 6 34 6 23 V10 Z" fill="none" stroke={color} strokeWidth={4.5} strokeLinejoin="round" />
    <circle cx={24} cy={20} r={5} fill={color} />
    <path d="M15 34 C17 28 31 28 33 34" stroke={color} strokeWidth={4.5} fill="none" strokeLinecap="round" />
  </svg>
);
