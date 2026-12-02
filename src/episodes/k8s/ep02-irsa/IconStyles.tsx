import React from "react";
import { AbsoluteFill } from "remotion";
import { SpaceBackground } from "./Art";
import { CODE, K, ROUND } from "./style";

// Three candidate icon languages for the IRSA explainer (Pod, S3, STS, IAM Role).
// Rendered side by side as a still so a style can be picked before the rebuild.

const K8S_BLUE = "#326CE5";
const AWS_STORAGE = ["#1B660F", "#6CAE3E"];
const AWS_SECURITY = ["#BD0816", "#FF5252"];

// ---------------- A · Cloud-diagram tiles ----------------
export const heptagon = (r: number) =>
  Array.from({ length: 7 }, (_, i) => {
    const a = -Math.PI / 2 + (i / 7) * Math.PI * 2;
    return `${100 + Math.cos(a) * r},${100 + Math.sin(a) * r}`;
  }).join(" ");

export const IsoCubeGlyph: React.FC<{ stroke: string; w?: number }> = ({ stroke, w = 7 }) => (
  <g fill="none" stroke={stroke} strokeWidth={w} strokeLinejoin="round">
    <path d="M100 58 L140 80 L140 124 L100 146 L60 124 L60 80 Z" />
    <path d="M60 80 L100 102 L140 80 M100 102 L100 146" />
  </g>
);
export const BucketGlyph: React.FC<{ stroke: string; w?: number }> = ({ stroke, w = 7 }) => (
  <g fill="none" stroke={stroke} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round">
    <ellipse cx={100} cy={70} rx={44} ry={14} />
    <path d="M56 70 L68 138 Q100 150 132 138 L144 70" />
    <path d="M62 102 Q100 114 138 102" opacity={0.7} />
  </g>
);
export const TokenSwapGlyph: React.FC<{ stroke: string; w?: number }> = ({ stroke, w = 7 }) => (
  <g fill="none" stroke={stroke} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
    <path d="M60 86 A44 44 0 0 1 136 70" />
    <path d="M136 52 L136 72 L116 72" />
    <path d="M140 114 A44 44 0 0 1 64 130" />
    <path d="M64 148 L64 128 L84 128" />
    <circle cx={92} cy={100} r={11} />
    <path d="M103 100 L124 100 M116 100 L116 110" />
  </g>
);
export const RoleGlyph: React.FC<{ stroke: string; w?: number }> = ({ stroke, w = 7 }) => (
  <g fill="none" stroke={stroke} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round">
    <path d="M100 50 L140 66 V98 C140 124 122 142 100 150 C78 142 60 124 60 98 V66 Z" />
    <circle cx={100} cy={90} r={12} />
    <path d="M80 126 C84 112 116 112 120 126" />
  </g>
);

const Tile: React.FC<{ grad: string[]; children: React.ReactNode; id: string }> = ({ grad, children, id }) => (
  <svg width={180} height={180} viewBox="0 0 200 200">
    <defs>
      <linearGradient id={id} x1="0" y1="1" x2="1" y2="0">
        <stop offset="0%" stopColor={grad[0]} />
        <stop offset="100%" stopColor={grad[1]} />
      </linearGradient>
    </defs>
    <rect x={10} y={10} width={180} height={180} rx={30} fill={`url(#${id})`} />
    {children}
  </svg>
);

export const DiagramPod = () => (
  <svg width={180} height={180} viewBox="0 0 200 200">
    <polygon points={heptagon(92)} fill={K8S_BLUE} stroke={K8S_BLUE} strokeWidth={16} strokeLinejoin="round" />
    <g transform="translate(0,-8)">
      <IsoCubeGlyph stroke="#FFFFFF" />
    </g>
    <text x={100} y={170} textAnchor="middle" fontFamily={ROUND} fontWeight={800} fontSize={22} fill="#FFFFFF">
      pod
    </text>
  </svg>
);
export const DiagramS3 = () => (
  <Tile grad={AWS_STORAGE} id="a-s3">
    <BucketGlyph stroke="#FFFFFF" />
  </Tile>
);
export const DiagramSts = () => (
  <Tile grad={AWS_SECURITY} id="a-sts">
    <TokenSwapGlyph stroke="#FFFFFF" />
  </Tile>
);
export const DiagramRole = () => (
  <Tile grad={AWS_SECURITY} id="a-role">
    <RoleGlyph stroke="#FFFFFF" />
  </Tile>
);

// ---------------- B · Isometric 3D ----------------
const IsoBlock: React.FC<{ top: string; left: string; right: string; children?: React.ReactNode; h?: number }> = ({
  top,
  left,
  right,
  children,
  h = 70,
}) => (
  <svg width={180} height={180} viewBox="0 0 200 200">
    <ellipse cx={100} cy={176} rx={70} ry={12} fill="rgba(0,0,0,0.35)" />
    <path d={`M100 ${100 - h / 2} L160 ${130 - h / 2} L100 ${160 - h / 2} L40 ${130 - h / 2} Z`} fill={top} />
    <path d={`M40 ${130 - h / 2} L100 ${160 - h / 2} L100 ${160 + h / 2} L40 ${130 + h / 2} Z`} fill={left} />
    <path d={`M160 ${130 - h / 2} L100 ${160 - h / 2} L100 ${160 + h / 2} L160 ${130 + h / 2} Z`} fill={right} />
    {children}
  </svg>
);
export const IsoPod = () => (
  <IsoBlock top="#7FD6FF" left="#3C8CE0" right="#2257B8">
    <path d="M100 92 L130 107 L100 122 L70 107 Z" fill="none" stroke="#FFFFFF" strokeWidth={4} opacity={0.8} />
  </IsoBlock>
);
export const IsoS3 = () => (
  <svg width={180} height={180} viewBox="0 0 200 200">
    <ellipse cx={100} cy={176} rx={66} ry={12} fill="rgba(0,0,0,0.35)" />
    <path d="M44 62 L56 156 Q100 176 144 156 L156 62 Z" fill="#4E9A2E" />
    <path d="M100 62 L156 62 L144 156 Q122 166 100 168 Z" fill="#3B7A21" />
    <path d="M50 104 Q100 120 150 104 L148 118 Q100 134 52 118 Z" fill="#2E6619" opacity={0.8} />
    <ellipse cx={100} cy={62} rx={56} ry={18} fill="#9FD873" />
    <ellipse cx={100} cy={64} rx={44} ry={12} fill="#2E6619" />
  </svg>
);
export const IsoSts = () => (
  <IsoBlock top="#FF8A8A" left="#E0344B" right="#A8142B" h={90}>
    <g transform="translate(74 132) skewY(26)">
      <circle cx={10} cy={10} r={9} fill="none" stroke="#FFFFFF" strokeWidth={4} />
      <path d="M19 10 L40 10 M32 10 L32 18" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" />
    </g>
  </IsoBlock>
);
export const IsoRole = () => (
  <svg width={180} height={180} viewBox="0 0 200 200">
    <ellipse cx={100} cy={176} rx={56} ry={11} fill="rgba(0,0,0,0.35)" />
    <path d="M100 28 L152 48 V92 C152 128 128 152 100 164 C72 152 48 128 48 92 V48 Z" fill="#E0344B" />
    <path d="M100 28 L152 48 V92 C152 128 128 152 100 164 Z" fill="#A8142B" />
    <path d="M76 94 L94 112 L126 78" stroke="#FFFFFF" strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// ---------------- C · Neon line ----------------
const Neon: React.FC<{ color: string; children: React.ReactNode }> = ({ color, children }) => (
  <svg width={180} height={180} viewBox="0 0 200 200" style={{ filter: `drop-shadow(0 0 10px ${color}) drop-shadow(0 0 22px ${color}66)` }}>
    {children}
  </svg>
);
export const NeonPod = () => (
  <Neon color="#4FA3FF">
    <polygon points={heptagon(86)} fill="#4FA3FF14" stroke="#4FA3FF" strokeWidth={6} strokeLinejoin="round" />
    <IsoCubeGlyph stroke="#4FA3FF" w={6} />
  </Neon>
);
export const NeonS3 = () => (
  <Neon color="#5FE08A">
    <BucketGlyph stroke="#5FE08A" w={6} />
  </Neon>
);
export const NeonSts = () => (
  <Neon color="#FF5C7A">
    <TokenSwapGlyph stroke="#FF5C7A" w={6} />
  </Neon>
);
export const NeonRole = () => (
  <Neon color="#FFB547">
    <RoleGlyph stroke="#FFB547" w={6} />
  </Neon>
);

// ---------------- Board ----------------
const ROWS: { key: string; name: string; note: string; icons: React.FC[] }[] = [
  { key: "A", name: "Cloud-diagram tiles", note: "Looks like real AWS / K8s architecture diagrams", icons: [DiagramPod, DiagramS3, DiagramSts, DiagramRole] },
  { key: "B", name: "Isometric 3D", note: "Chunky, premium, game-like depth", icons: [IsoPod, IsoS3, IsoSts, IsoRole] },
  { key: "C", name: "Neon line", note: "Sleek glowing outlines, very minimal", icons: [NeonPod, NeonS3, NeonSts, NeonRole] },
];
const LABELS = ["Pod", "S3", "STS", "IAM Role"];

export const IconStyleBoard: React.FC = () => (
  <AbsoluteFill>
    <SpaceBackground />
    <div style={{ position: "absolute", left: 120, top: 50, fontFamily: ROUND, fontWeight: 900, fontSize: 60, color: K.ink }}>
      Pick an icon style
    </div>
    {ROWS.map((r, i) => (
      <div key={r.key} style={{ position: "absolute", left: 120, right: 120, top: 150 + i * 310, height: 290, display: "flex", alignItems: "center" }}>
        <div style={{ width: 470 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 18,
                backgroundColor: K.violet,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: ROUND,
                fontWeight: 900,
                fontSize: 40,
                color: "#FFFFFF",
              }}
            >
              {r.key}
            </div>
            <div style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 44, color: K.ink }}>{r.name}</div>
          </div>
          <div style={{ fontFamily: ROUND, fontWeight: 600, fontSize: 28, color: K.muted, marginTop: 12 }}>{r.note}</div>
        </div>
        {r.icons.map((Icon, k) => (
          <div key={k} style={{ width: 300, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <Icon />
            <div style={{ fontFamily: CODE, fontWeight: 700, fontSize: 26, color: K.ink }}>{LABELS[k]}</div>
          </div>
        ))}
      </div>
    ))}
  </AbsoluteFill>
);
