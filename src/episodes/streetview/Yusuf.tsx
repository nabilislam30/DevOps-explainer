import React from "react";

// Yusuf, the recurring character. Drawn in a 120 × 180 box (head centre ≈ 60, 60).
// Variants: A friendly flat · B rounder cartoon · C minimal happy · D smart casual (glasses + jacket)
export type YusufVariant = "A" | "B" | "C" | "D";

const SKIN = "#F2C9A5";
const SKIN_DARK = "#E8B892";
const BEARD = "#7A5541";
const BROW = "#5A3E2C";

const Eyes: React.FC<{ y: number; dx: number; r?: number; happy?: boolean }> = ({ y, dx, r = 4.4, happy }) =>
  happy ? (
    <path d={`M${60 - dx - 4} ${y + 1} Q${60 - dx} ${y - 4} ${60 - dx + 4} ${y + 1} M${60 + dx - 4} ${y + 1} Q${60 + dx} ${y - 4} ${60 + dx + 4} ${y + 1}`} stroke="#2B1D16" strokeWidth={2.6} fill="none" strokeLinecap="round" />
  ) : (
    <>
      <ellipse cx={60 - dx} cy={y} rx={r} ry={r * 1.1} fill="#FFFFFF" />
      <ellipse cx={60 + dx} cy={y} rx={r} ry={r * 1.1} fill="#FFFFFF" />
      <circle cx={60 - dx + 0.6} cy={y + 0.6} r={r * 0.62} fill="#2B1D16" />
      <circle cx={60 + dx + 0.6} cy={y + 0.6} r={r * 0.62} fill="#2B1D16" />
      <circle cx={60 - dx + 1.6} cy={y - 0.8} r={r * 0.22} fill="#FFFFFF" />
      <circle cx={60 + dx + 1.6} cy={y - 0.8} r={r * 0.22} fill="#FFFFFF" />
    </>
  );

// Head only (this is the part that gets blurred in the video).
export const YusufHead: React.FC<{ v: YusufVariant }> = ({ v }) => {
  if (v === "B") {
    return (
      <g>
        <circle cx={27} cy={62} r={6} fill={SKIN_DARK} />
        <circle cx={93} cy={62} r={6} fill={SKIN_DARK} />
        <circle cx={60} cy={58} r={34} fill={SKIN} />
        <path d="M28 66 Q32 96 60 98 Q88 96 92 66 Q86 84 74 88 Q60 92 46 88 Q34 84 28 66 Z" fill={BEARD} />
        <path d="M27 50 Q28 22 60 20 Q92 22 93 50 Z" fill="#FFFFFF" />
        <path d="M27 50 H93" stroke="#DDE2E8" strokeWidth={3} />
        <path d="M42 53 Q48 50 54 53 M66 53 Q72 50 78 53" stroke={BROW} strokeWidth={2.6} fill="none" strokeLinecap="round" />
        <Eyes y={62} dx={12} r={6} />
        <circle cx={37} cy={74} r={5} fill="#F29A8E" opacity={0.45} />
        <circle cx={83} cy={74} r={5} fill="#F29A8E" opacity={0.45} />
        <path d="M51 77 Q60 86 69 77" stroke="#8C3B2E" strokeWidth={3} fill="none" strokeLinecap="round" />
      </g>
    );
  }
  if (v === "C") {
    return (
      <g>
        <circle cx={60} cy={60} r={27} fill={SKIN} />
        <path d="M36 68 Q40 88 60 89 Q80 88 84 68 Q76 80 60 81 Q44 80 36 68 Z" fill={BEARD} />
        <path d="M33 54 Q34 31 60 30 Q86 31 87 54 Z" fill="#FFFFFF" />
        <Eyes y={60} dx={10} happy />
        <circle cx={44} cy={68} r={4} fill="#F29A8E" opacity={0.5} />
        <circle cx={76} cy={68} r={4} fill="#F29A8E" opacity={0.5} />
        <path d="M53 71 Q60 77 67 71" stroke="#8C3B2E" strokeWidth={2.6} fill="none" strokeLinecap="round" />
      </g>
    );
  }
  // A and D share the face; D adds glasses
  return (
    <g>
      <circle cx={34} cy={62} r={5} fill={SKIN_DARK} />
      <circle cx={86} cy={62} r={5} fill={SKIN_DARK} />
      <ellipse cx={60} cy={60} rx={26} ry={27} fill={SKIN} />
      <path d="M35 65 Q38 89 60 91 Q82 89 85 65 Q81 79 72 83 Q60 87 48 83 Q39 79 35 65 Z" fill={BEARD} />
      <path d="M34 53 Q35 30 60 28 Q85 30 86 53 Z" fill="#FFFFFF" />
      <path d="M34 53 H86" stroke="#DDE2E8" strokeWidth={3} />
      <path d="M46 55 Q51 52.5 56 55 M64 55 Q69 52.5 74 55" stroke={BROW} strokeWidth={2} fill="none" strokeLinecap="round" />
      <Eyes y={62} dx={9} />
      {v === "D" ? (
        <g fill="none" stroke="#1E2430" strokeWidth={2.2}>
          <rect x={43} y={55.5} width={14} height={12} rx={4} />
          <rect x={63} y={55.5} width={14} height={12} rx={4} />
          <path d="M57 60 H63" />
        </g>
      ) : null}
      <path d="M60 65 Q58 69 61 70" stroke="#D9A07E" strokeWidth={1.8} fill="none" strokeLinecap="round" />
      <circle cx={43} cy={71} r={4} fill="#F29A8E" opacity={0.45} />
      <circle cx={77} cy={71} r={4} fill="#F29A8E" opacity={0.45} />
      <path d="M53 74 Q60 81 67 74" stroke="#8C3B2E" strokeWidth={2.6} fill="none" strokeLinecap="round" />
    </g>
  );
};

// Body (not blurred).
export const YusufBody: React.FC<{ v: YusufVariant }> = ({ v }) => {
  const top = v === "B" ? 96 : 93;
  const coat = v === "D" ? "#22324F" : v === "C" ? "#3B82F6" : "#2F6FD6";
  const sleeve = v === "D" ? "#1C2A44" : coat;
  return (
    <g>
      <rect x={46} y={148} width={12} height={24} rx={5} fill="#2B2F3A" />
      <rect x={62} y={148} width={12} height={24} rx={5} fill="#2B2F3A" />
      <ellipse cx={52} cy={173} rx={9} ry={4} fill="#1A1A1A" />
      <ellipse cx={68} cy={173} rx={9} ry={4} fill="#1A1A1A" />
      <path d={`M38 ${top + 13} Q26 ${top + 33} 29 ${top + 53}`} stroke={sleeve} strokeWidth={12} strokeLinecap="round" fill="none" />
      <path d={`M82 ${top + 13} Q94 ${top + 33} 91 ${top + 53}`} stroke={sleeve} strokeWidth={12} strokeLinecap="round" fill="none" />
      <circle cx={29} cy={top + 56} r={6} fill={SKIN} />
      <circle cx={91} cy={top + 56} r={6} fill={SKIN} />
      <rect x={54} y={top - 8} width={12} height={12} fill={SKIN_DARK} />
      <path d={`M34 154 V${top + 23} Q34 ${top} 60 ${top} Q86 ${top} 86 ${top + 23} V154 Z`} fill={coat} />
      {v === "D" ? (
        <>
          <path d={`M52 ${top + 1} L60 ${top + 26} L68 ${top + 1} Z`} fill="#F4F6F8" />
          <path d={`M52 ${top + 1} L60 ${top + 30} M68 ${top + 1} L60 ${top + 30}`} stroke="#16223A" strokeWidth={2} />
        </>
      ) : (
        <>
          <path d={`M45 ${top + 2} Q60 ${top + 15} 75 ${top + 2}`} stroke="#8FB4F2" strokeWidth={4} fill="none" strokeLinecap="round" />
          <line x1={55} y1={top + 10} x2={55} y2={top + 25} stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" />
          <line x1={65} y1={top + 10} x2={65} y2={top + 25} stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" />
        </>
      )}
    </g>
  );
};

export const Yusuf: React.FC<{ v: YusufVariant; headFilter?: string }> = ({ v, headFilter }) => (
  <g>
    <YusufBody v={v} />
    <g filter={headFilter}>
      <YusufHead v={v} />
    </g>
  </g>
);

// Preview board: 4 options, large and at video size.
export const YusufOptions: React.FC = () => {
  const opts: { v: YusufVariant; name: string }[] = [
    { v: "A", name: "Friendly flat" },
    { v: "B", name: "Rounder cartoon" },
    { v: "C", name: "Minimal, happy" },
    { v: "D", name: "Smart casual" },
  ];
  return (
    <div style={{ width: 1600, height: 900, backgroundColor: "#0A0A0B", display: "flex", gap: 24, padding: 40, boxSizing: "border-box", fontFamily: "Space Grotesk, sans-serif" }}>
      {opts.map((o) => (
        <div key={o.v} style={{ flex: 1, borderRadius: 28, backgroundColor: "#141416", border: "3px solid #27272B", display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 26 }}>
          <div style={{ fontSize: 40, fontWeight: 700, color: "#5B9BFF" }}>{o.v}</div>
          <div style={{ fontSize: 30, fontWeight: 700, color: "#F6F8FB", marginBottom: 10 }}>{o.name}</div>
          <svg width={300} height={450} viewBox="0 0 120 180">
            <Yusuf v={o.v} />
          </svg>
          <div style={{ marginTop: 18, display: "flex", alignItems: "flex-end", gap: 16 }}>
            <div style={{ width: 150, height: 130, borderRadius: 14, background: "linear-gradient(#7EB6F0, #CFE4F7)", display: "flex", alignItems: "flex-end", justifyContent: "center", overflow: "hidden" }}>
              <svg width={64} height={96} viewBox="0 0 120 180">
                <Yusuf v={o.v} />
              </svg>
            </div>
            <div style={{ fontSize: 20, color: "#9A9AA2", width: 110 }}>at the size he appears in the video</div>
          </div>
        </div>
      ))}
    </div>
  );
};
