import React from "react";
import { Plane } from "../../components/Icons";
import { usePalette, withAlpha } from "../../palettes";

// A stylised city in a 920×760 coordinate space, reused by every Maps scene.
export const MAP_W = 920;
export const MAP_H = 760;

export type Pt = [number, number];

export const HOME: Pt = [100, 560];
export const AIRPORT: Pt = [800, 120];

// Roads
export const HIGHWAY: Pt[] = [
  [40, 720], [200, 640], [300, 560], [380, 460], [480, 380], [600, 320], [720, 240], [800, 160], [880, 60],
];
export const ARTERIALS: [Pt, Pt][] = [
  [[0, 560], [920, 560]],
  [[0, 240], [920, 240]],
  [[200, 0], [200, 760]],
  [[600, 0], [600, 760]],
  [[720, 0], [720, 760]],
];
export const LOCAL_STEP = 80;

// Maya's routes
export const ROUTE_A: Pt[] = [[100, 560], [200, 560], [300, 560], [380, 460], [480, 380], [600, 320], [720, 240], [720, 120], [800, 120]];
export const ROUTE_B: Pt[] = [[300, 560], [600, 560], [600, 240], [720, 240], [720, 120], [800, 120]];
export const CRASH: Pt = [430, 420];
export const JAM: Pt[] = [[380, 460], [480, 380], [600, 320]];

export const pathD = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");

const segLens = (pts: Pt[]) => pts.slice(1).map(([x, y], i) => Math.hypot(x - pts[i][0], y - pts[i][1]));
export const polyLength = (pts: Pt[]) => segLens(pts).reduce((a, b) => a + b, 0);

// fraction of total length at vertex `index`
export const fractionAt = (pts: Pt[], index: number) =>
  segLens(pts).slice(0, index).reduce((a, b) => a + b, 0) / polyLength(pts);

// point at fraction t (0..1) along the polyline
export const pointAt = (pts: Pt[], t: number): Pt => {
  const lens = segLens(pts);
  let d = Math.max(0, Math.min(1, t)) * lens.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const k = lens[i] === 0 ? 0 : d / lens[i];
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
    }
    d -= lens[i];
  }
  return pts[pts.length - 1];
};

// Base map. Pass overlays (routes, markers) as children — they share the coordinate space.
export const CityMap: React.FC<{
  left: number;
  top: number;
  width?: number;
  height?: number;
  slice?: boolean;
  local?: number; // opacity of local streets
  arterial?: number;
  highway?: number;
  highwayColor?: string;
  showAirport?: boolean;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}> = ({
  left,
  top,
  width = MAP_W,
  height = MAP_H,
  slice = false,
  local = 1,
  arterial = 1,
  highway = 1,
  highwayColor,
  showAirport = true,
  style,
  children,
}) => {
  const p = usePalette();
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${MAP_W} ${MAP_H}`}
      preserveAspectRatio={slice ? "xMidYMid slice" : "xMidYMid meet"}
      style={{ position: "absolute", left, top, borderRadius: 32, overflow: "hidden", ...style }}
    >
      <rect x={0} y={0} width={MAP_W} height={MAP_H} fill={p.panel} />
      {/* parks + river for texture */}
      <rect x={420} y={590} width={150} height={110} rx={18} fill={withAlpha(p.safe, 0.09)} />
      <rect x={60} y={90} width={110} height={120} rx={18} fill={withAlpha(p.safe, 0.09)} />
      <rect x={760} y={420} width={120} height={100} rx={18} fill={withAlpha(p.safe, 0.09)} />
      <path d="M-20,330 C140,300 220,420 360,380 S560,180 940,330" fill="none" stroke={withAlpha(p.series[0], 0.16)} strokeWidth={34} />

      {/* local streets */}
      <g opacity={local}>
        {Array.from({ length: Math.floor(MAP_W / LOCAL_STEP) + 1 }, (_, i) => (
          <line key={`v${i}`} x1={40 + i * LOCAL_STEP} x2={40 + i * LOCAL_STEP} y1={0} y2={MAP_H} stroke={p.line} strokeWidth={3} />
        ))}
        {Array.from({ length: Math.floor(MAP_H / LOCAL_STEP) + 1 }, (_, i) => (
          <line key={`h${i}`} y1={40 + i * LOCAL_STEP} y2={40 + i * LOCAL_STEP} x1={0} x2={MAP_W} stroke={p.line} strokeWidth={3} />
        ))}
      </g>
      {/* arterials */}
      <g opacity={arterial}>
        {ARTERIALS.map(([a, b], i) => (
          <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={p.panel2} strokeWidth={9} strokeLinecap="round" />
        ))}
      </g>
      {/* highway */}
      <g opacity={highway}>
        <path d={pathD(HIGHWAY)} fill="none" stroke={p.bg} strokeWidth={24} strokeLinejoin="round" strokeLinecap="round" />
        <path d={pathD(HIGHWAY)} fill="none" stroke={highwayColor ?? p.muted} strokeWidth={14} strokeLinejoin="round" strokeLinecap="round" opacity={0.75} />
      </g>

      {showAirport ? (
        <g>
          <rect x={AIRPORT[0] - 70} y={AIRPORT[1] - 50} width={140} height={100} rx={20} fill={p.panel2} stroke={p.muted} strokeWidth={3} />
          <g transform={`translate(${AIRPORT[0] - 30},${AIRPORT[1] - 30})`}>
            <Plane size={60} color={p.ink} />
          </g>
        </g>
      ) : null}

      {children}
    </svg>
  );
};
