import React from "react";
import { DISPLAY, MONO } from "../../theme";

// Artwork for Case File #002 (World Cup live streaming). Everything is drawn here:
// no logos, kits or real faces. Players are seen from behind, identified by name.

export const RED_ENG = "#CE1124";
const MEX_GREEN = "#006847";
const MEX_RED = "#CE1126";

// St George's Cross, 3:5
export const FlagEngland: React.FC<{ w: number; style?: React.CSSProperties }> = ({ w, style }) => {
  const h = (w * 3) / 5;
  const bar = h / 5;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ borderRadius: w * 0.03, boxShadow: "0 6px 18px rgba(0,0,0,0.35)", ...style }}>
      <rect width={w} height={h} fill="#FFFFFF" />
      <rect x={0} y={(h - bar) / 2} width={w} height={bar} fill={RED_ENG} />
      <rect x={(w - bar) / 2} y={0} width={bar} height={h} fill={RED_ENG} />
    </svg>
  );
};

// Mexican tricolour, 4:7, with a simplified emblem
export const FlagMexico: React.FC<{ w: number; style?: React.CSSProperties }> = ({ w, style }) => {
  const h = (w * 4) / 7;
  const s = w / 3;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ borderRadius: w * 0.03, boxShadow: "0 6px 18px rgba(0,0,0,0.35)", ...style }}>
      <rect width={s} height={h} fill={MEX_GREEN} />
      <rect x={s} width={s} height={h} fill="#FFFFFF" />
      <rect x={2 * s} width={s} height={h} fill={MEX_RED} />
      <ellipse cx={w / 2} cy={h / 2} rx={s * 0.22} ry={h * 0.2} fill="#8A5A2B" />
      <path
        d={`M${w / 2 - s * 0.3} ${h * 0.62} Q${w / 2} ${h * 0.86} ${w / 2 + s * 0.3} ${h * 0.62}`}
        stroke="#2E7D32"
        strokeWidth={h * 0.045}
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
};

// A generic cup (not the real trophy design)
export const Trophy: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size * 1.25} viewBox="0 0 80 100">
    <defs>
      <linearGradient id="wc-cup" x1="0" x2="1">
        <stop offset="0%" stopColor="#9AA6BC" />
        <stop offset="45%" stopColor="#F3F6FB" />
        <stop offset="100%" stopColor="#8D99AF" />
      </linearGradient>
    </defs>
    <path d="M14 10 H66 V30 Q66 54 40 58 Q14 54 14 30 Z" fill="url(#wc-cup)" />
    <path d="M14 16 Q2 16 4 28 Q6 40 18 42" stroke="#C9D1DF" strokeWidth={5} fill="none" />
    <path d="M66 16 Q78 16 76 28 Q74 40 62 42" stroke="#C9D1DF" strokeWidth={5} fill="none" />
    <rect x={35} y={57} width={10} height={16} fill="url(#wc-cup)" />
    <path d="M24 74 H56 L60 86 H20 Z" fill="url(#wc-cup)" />
    <rect x={16} y={86} width={48} height={9} rx={2} fill="#3B4A66" />
  </svg>
);

export const Ball: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 40 40">
    <circle cx={20} cy={20} r={18} fill="#FFFFFF" stroke="#1B2233" strokeWidth={2} />
    <path d="M20 12 L27 17 L24.5 25 L15.5 25 L13 17 Z" fill="#1B2233" />
    <path d="M20 12 V3 M27 17 L35 14 M24.5 25 L30 32 M15.5 25 L10 32 M13 17 L5 14" stroke="#1B2233" strokeWidth={1.6} />
  </svg>
);

// Footballer seen from behind: name across the back, no face.
export const Player: React.FC<{
  name: string;
  skin: string;
  hair: string;
  kick?: number; // 0 standing, 1 full swing of the right leg
  height: number;
}> = ({ name, skin, hair, kick = 0, height }) => {
  const legAngle = -55 * Math.sin(Math.min(1, kick) * Math.PI);
  return (
    <svg width={height * 0.6} height={height} viewBox="0 0 120 200" style={{ overflow: "visible" }}>
      {/* left leg */}
      <g>
        <rect x={42} y={118} width={15} height={52} rx={6} fill={skin} />
        <rect x={41} y={138} width={17} height={30} rx={5} fill="#FFFFFF" />
        <ellipse cx={49} cy={174} rx={12} ry={6} fill="#111827" />
      </g>
      {/* right leg (kicks) */}
      <g style={{ transform: `rotate(${legAngle}deg)`, transformOrigin: "70px 118px", transformBox: "view-box" }}>
        <rect x={63} y={118} width={15} height={52} rx={6} fill={skin} />
        <rect x={62} y={138} width={17} height={30} rx={5} fill="#FFFFFF" />
        <ellipse cx={71} cy={174} rx={12} ry={6} fill="#111827" />
      </g>
      {/* shorts */}
      <path d="M36 104 H84 L88 132 H64 L60 120 L56 132 H32 Z" fill="#1E2A4A" />
      {/* arms */}
      <path d="M36 58 Q20 80 22 104" stroke={skin} strokeWidth={11} strokeLinecap="round" fill="none" />
      <path d="M84 58 Q100 80 98 104" stroke={skin} strokeWidth={11} strokeLinecap="round" fill="none" />
      <path d="M36 56 Q26 64 24 74" stroke="#FFFFFF" strokeWidth={14} strokeLinecap="round" fill="none" />
      <path d="M84 56 Q94 64 96 74" stroke="#FFFFFF" strokeWidth={14} strokeLinecap="round" fill="none" />
      {/* shirt */}
      <path d="M34 52 Q60 42 86 52 L88 108 H32 Z" fill="#FFFFFF" />
      <path d="M34 52 Q60 42 86 52" stroke="#1E2A4A" strokeWidth={4} fill="none" />
      <text x={60} y={74} textAnchor="middle" fontFamily={DISPLAY} fontWeight={700} fontSize={name.length > 8 ? 9.5 : 15} fill="#1E2A4A" letterSpacing={0.5}>
        {name}
      </text>
      {/* neck + head from behind */}
      <rect x={53} y={38} width={14} height={14} fill={skin} />
      <circle cx={60} cy={28} r={18} fill={skin} />
      <path d="M42 28 Q42 8 60 8 Q78 8 78 28 Q70 22 60 22 Q50 22 42 28 Z" fill={hair} />
      <path d="M42 28 Q44 40 50 44 M78 28 Q76 40 70 44" stroke={hair} strokeWidth={5} fill="none" />
    </svg>
  );
};

export const Goal: React.FC<{ w: number }> = ({ w }) => {
  const h = w * 0.42;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {Array.from({ length: 14 }, (_, i) => (
        <line key={`v${i}`} x1={(w / 14) * i} y1={0} x2={(w / 14) * i} y2={h} stroke="rgba(255,255,255,0.25)" strokeWidth={2} />
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <line key={`h${i}`} x1={0} y1={(h / 6) * i} x2={w} y2={(h / 6) * i} stroke="rgba(255,255,255,0.25)" strokeWidth={2} />
      ))}
      <path d={`M6 ${h} V6 H${w - 6} V${h}`} stroke="#FFFFFF" strokeWidth={12} fill="none" />
    </svg>
  );
};

// Row of London terraced houses at night; lit = 0..1 per house
export const Houses: React.FC<{ w: number; lit: number[]; burst: number[] }> = ({ w, lit, burst }) => {
  const n = lit.length;
  const hw = w / n;
  const h = 420;
  return (
    <svg width={w} height={h + 160} viewBox={`0 -160 ${w} ${h + 160}`} style={{ overflow: "visible" }}>
      {lit.map((l, i) => {
        const x = i * hw;
        const glow = `rgba(150, 200, 255, ${0.25 + 0.75 * l})`; // TV-blue light from inside
        return (
          <g key={i}>
            <path d={`M${x} 90 L${x + hw / 2} 20 L${x + hw} 90 V${h} H${x} Z`} fill={i % 2 ? "#3A2E3F" : "#45333B"} />
            <rect x={x} y={90} width={hw} height={h - 90} fill={i % 2 ? "#5B3A35" : "#6A443B"} />
            <rect x={x + hw * 0.36} y={h - 120} width={hw * 0.28} height={120} rx={6} fill="#1D2233" />
            {[0, 1].map((c) => (
              <rect key={c} x={x + hw * (0.14 + c * 0.44)} y={130} width={hw * 0.28} height={90} rx={4} fill={l > 0.05 ? glow : "#1B2133"} />
            ))}
            <rect x={x + hw * 0.14} y={250} width={hw * 0.28} height={60} rx={4} fill={l > 0.05 ? glow : "#1B2133"} />
            {burst[i] > 0 ? (
              <text
                x={x + hw / 2}
                y={-10 - 60 * burst[i]}
                textAnchor="middle"
                fontFamily={DISPLAY}
                fontWeight={700}
                fontSize={46}
                fill="#FFFFFF"
                opacity={Math.min(1, burst[i] * 3) * (1 - Math.max(0, burst[i] - 0.7) / 0.3)}
                style={{ rotate: `${(i % 2 ? 6 : -6)}deg`, transformBox: "fill-box", transformOrigin: "center" }}
              >
                GOAL!
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
};

export const Clock: React.FC<{ text: string; size: number; color: string }> = ({ text, size, color }) => (
  <div
    style={{
      fontFamily: MONO,
      fontWeight: 700,
      fontSize: size,
      color,
      padding: `${size * 0.12}px ${size * 0.3}px`,
      borderRadius: size * 0.22,
      backgroundColor: "rgba(0,0,0,0.55)",
      border: `3px solid ${color}`,
      textShadow: `0 0 ${size * 0.3}px ${color}`,
      letterSpacing: size * 0.04,
    }}
  >
    {text}
  </div>
);

export const Server: React.FC<{ w: number; color: string; hot?: number }> = ({ w, color, hot = 0 }) => (
  <svg width={w} height={w * 1.2} viewBox="0 0 50 60">
    {[0, 1, 2].map((i) => (
      <g key={i}>
        <rect x={2} y={2 + i * 19} width={46} height={16} rx={3} fill={hot > 0.5 ? "#5A1F25" : "#16213A"} stroke={hot > 0.5 ? "#FF5A4E" : color} strokeWidth={2} />
        <circle cx={40} cy={10 + i * 19} r={2.6} fill={hot > 0.5 ? "#FF5A4E" : "#2EE59D"} />
        <rect x={8} y={8.5 + i * 19} width={20} height={3} rx={1.5} fill={hot > 0.5 ? "#FF8A80" : color} opacity={0.6} />
      </g>
    ))}
  </svg>
);

export const Wifi: React.FC<{ size: number; strength: number; color: string }> = ({ size, strength, color }) => (
  <svg width={size} height={size * 0.8} viewBox="0 0 50 40">
    {[0, 1, 2].map((i) => (
      <path
        key={i}
        d={`M${25 - (8 + i * 8)} ${30 - (5 + i * 7)} Q25 ${30 - (14 + i * 11)} ${25 + 8 + i * 8} ${30 - (5 + i * 7)}`}
        stroke={color}
        strokeWidth={4}
        fill="none"
        strokeLinecap="round"
        opacity={strength > i / 3 ? 1 : 0.18}
      />
    ))}
    <circle cx={25} cy={33} r={4} fill={color} />
  </svg>
);

// Simple TV with an aerial
export const Tv: React.FC<{ w: number; children?: React.ReactNode }> = ({ w, children }) => (
  <div style={{ position: "relative", width: w, height: w * 0.72 }}>
    <svg width={w} height={w * 0.72} viewBox="0 0 100 72" style={{ position: "absolute", inset: 0 }}>
      <path d="M40 2 L50 10 L62 0" stroke="#97A3BD" strokeWidth={1.6} fill="none" />
      <rect x={2} y={10} width={96} height={56} rx={4} fill="#0E1424" stroke="#3B4A66" strokeWidth={2} />
      <rect x={38} y={66} width={24} height={4} fill="#3B4A66" />
    </svg>
    <div style={{ position: "absolute", left: w * 0.05, top: w * 0.13, width: w * 0.9, height: w * 0.5, overflow: "hidden", borderRadius: 4 }}>
      {children}
    </div>
  </div>
);

// Mini pitch used inside phone and TV screens
export const Pitch: React.FC<{ w: number; h: number; ballX?: number }> = ({ w, h, ballX = 0.5 }) => (
  <svg width={w} height={h} viewBox="0 0 160 90" preserveAspectRatio="none">
    <rect width={160} height={90} fill="#1F7A43" />
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
      <rect key={i} x={i * 20} width={10} height={90} fill="#22864A" />
    ))}
    <rect x={4} y={4} width={152} height={82} stroke="#FFFFFF" strokeWidth={1.4} fill="none" opacity={0.85} />
    <line x1={80} y1={4} x2={80} y2={86} stroke="#FFFFFF" strokeWidth={1.4} opacity={0.85} />
    <circle cx={80} cy={45} r={13} stroke="#FFFFFF" strokeWidth={1.4} fill="none" opacity={0.85} />
    <rect x={136} y={28} width={20} height={34} stroke="#FFFFFF" strokeWidth={1.4} fill="none" opacity={0.85} />
    <rect x={4} y={28} width={20} height={34} stroke="#FFFFFF" strokeWidth={1.4} fill="none" opacity={0.85} />
    <circle cx={8 + ballX * 144} cy={45} r={3} fill="#FFFFFF" />
  </svg>
);
