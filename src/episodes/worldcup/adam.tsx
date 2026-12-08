import React from "react";

// Adam, the recurring character (same look as option C), with moving parts:
// arms that swing from the shoulder, a head that tilts, blinks and changes expression.
// Drawn in a 120 × 180 box like the static character.

export type Expr = "happy" | "neutral" | "surprised" | "sad";
const SKIN = "#F2C9A5";
const BEARD = "#7A5541";
const COAT = "#3B82F6";
const INK = "#2B1D16";

const Head: React.FC<{ expr: Expr; blink: boolean }> = ({ expr, blink }) => (
  <g>
    <circle cx={60} cy={60} r={27} fill={SKIN} />
    <path d="M36 68 Q40 88 60 89 Q80 88 84 68 Q76 80 60 81 Q44 80 36 68 Z" fill={BEARD} />
    <path d="M33 54 Q34 31 60 30 Q86 31 87 54 Z" fill="#FFFFFF" />
    {blink ? (
      <path d="M46 61 H54 M66 61 H74" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
    ) : expr === "happy" ? (
      <path d="M46 61 Q50 56 54 61 M66 61 Q70 56 74 61" stroke={INK} strokeWidth={2.6} fill="none" strokeLinecap="round" />
    ) : expr === "surprised" ? (
      <>
        <circle cx={50} cy={59} r={5.4} fill="#FFFFFF" />
        <circle cx={70} cy={59} r={5.4} fill="#FFFFFF" />
        <circle cx={50} cy={59} r={2.8} fill={INK} />
        <circle cx={70} cy={59} r={2.8} fill={INK} />
        <path d="M44 50 Q50 46 56 50 M64 50 Q70 46 76 50" stroke="#5A3E2C" strokeWidth={2} fill="none" strokeLinecap="round" />
      </>
    ) : expr === "sad" ? (
      <>
        <circle cx={50} cy={61} r={3} fill={INK} />
        <circle cx={70} cy={61} r={3} fill={INK} />
        <path d="M44 53 Q49 50 55 54 M65 54 Q71 50 76 53" stroke="#5A3E2C" strokeWidth={2} fill="none" strokeLinecap="round" />
      </>
    ) : (
      <>
        <circle cx={50} cy={60} r={3} fill={INK} />
        <circle cx={70} cy={60} r={3} fill={INK} />
      </>
    )}
    <circle cx={44} cy={68} r={4} fill="#F29A8E" opacity={0.5} />
    <circle cx={76} cy={68} r={4} fill="#F29A8E" opacity={0.5} />
    {expr === "surprised" ? (
      <ellipse cx={60} cy={73} rx={4.5} ry={5.5} fill="#8C3B2E" />
    ) : (
      <path d={expr === "happy" ? "M52 70 Q60 79 68 70" : expr === "sad" ? "M53 75 Q60 69 67 75" : "M54 72 Q60 75 66 72"} stroke="#8C3B2E" strokeWidth={2.6} fill="none" strokeLinecap="round" />
    )}
  </g>
);

export const AdamFlag: React.FC<{ wave?: number }> = ({ wave = 0 }) => (
  <g>
    <rect x={-1.5} y={-62} width={3} height={66} rx={1.5} fill="#C9D1DF" />
    <g transform={`translate(1.5 -60) skewY(${Math.sin(wave) * 9}) scale(${0.92 + 0.08 * Math.cos(wave)} 1)`}>
      <rect x={0} y={0} width={40} height={25} fill="#FFFFFF" />
      <rect x={0} y={9.75} width={40} height={5.5} fill="#CE1124" />
      <rect x={17.25} y={0} width={5.5} height={25} fill="#CE1124" />
    </g>
  </g>
);

export const Adam: React.FC<{
  size: number; // rendered height in px
  armL?: number; // degrees raised (0 = down, 160 = straight up)
  armR?: number;
  tilt?: number; // head tilt in degrees (+ leans right / looks down at a phone in his hands)
  bounce?: number; // px the whole figure lifts (in the 120 × 180 box)
  expr?: Expr;
  blink?: boolean;
  flag?: boolean; // England flag in his right hand
  wave?: number; // flag flutter phase (radians)
  phone?: boolean; // phone held in front of him, glowing
  style?: React.CSSProperties;
}> = ({ size, armL = 0, armR = 0, tilt = 0, bounce = 0, expr = "happy", blink = false, flag = false, wave = 0, phone = false, style }) => (
  <svg width={(size * 120) / 180} height={size} viewBox="0 0 120 180" style={{ overflow: "visible", ...style }}>
    <g transform={`translate(0 ${-bounce})`}>
      {/* legs */}
      <rect x={46} y={148} width={12} height={24} rx={5} fill="#2B2F3A" />
      <rect x={62} y={148} width={12} height={24} rx={5} fill="#2B2F3A" />
      <ellipse cx={52} cy={173} rx={9} ry={4} fill="#1A1A1A" />
      <ellipse cx={68} cy={173} rx={9} ry={4} fill="#1A1A1A" />
      {/* neck + body */}
      <rect x={54} y={85} width={12} height={12} fill="#E8B892" />
      <path d="M34 154 V116 Q34 93 60 93 Q86 93 86 116 V154 Z" fill={COAT} />
      <path d="M45 95 Q60 108 75 95" stroke="#8FB4F2" strokeWidth={4} fill="none" strokeLinecap="round" />
      <line x1={55} y1={103} x2={55} y2={118} stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" />
      <line x1={65} y1={103} x2={65} y2={118} stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" />
      {/* phone held in front */}
      {phone ? (
        <g>
          <rect x={50} y={118} width={20} height={32} rx={4} fill="#07070D" stroke="#2A2A38" strokeWidth={2} />
          <rect x={52.5} y={121} width={15} height={22} rx={2} fill="#3B82F6" opacity={0.85} />
        </g>
      ) : null}
      {/* arms swing from the shoulders */}
      <g transform={`rotate(${phone ? 34 : armL} 38 106)`}>
        <path d="M38 106 Q30 126 31 146" stroke={COAT} strokeWidth={12} strokeLinecap="round" fill="none" />
        <circle cx={31} cy={149} r={6} fill={SKIN} />
      </g>
      <g transform={`rotate(${-(phone ? 34 : armR)} 82 106)`}>
        <path d="M82 106 Q90 126 89 146" stroke={COAT} strokeWidth={12} strokeLinecap="round" fill="none" />
        <circle cx={89} cy={149} r={6} fill={SKIN} />
        {flag ? (
          <g transform={`translate(89 149) rotate(${armR - 12})`}>
            <AdamFlag wave={wave} />
          </g>
        ) : null}
      </g>
      {/* head */}
      <g transform={`rotate(${tilt} 60 88)`}>
        <Head expr={expr} blink={blink} />
        {phone ? <ellipse cx={60} cy={70} rx={25} ry={20} fill="#8EC5FF" opacity={0.22} /> : null}
      </g>
    </g>
  </svg>
);

// Blink for 4 frames every ~2.5 seconds (offset so characters don't blink in sync)
export const blinkAt = (frame: number, offset = 0) => (frame + offset) % 75 < 4;
