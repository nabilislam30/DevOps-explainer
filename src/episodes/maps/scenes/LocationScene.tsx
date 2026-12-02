import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CL, fadeIn, pop } from "../../../components/anim";
import { Caption } from "../../../components/Caption";
import { Sfx } from "../../../components/EpisodeShell";
import { SceneHeader } from "../../../components/SceneHeader";
import { usePalette } from "../../../palettes";
import { MONO } from "../../../theme";
import { ARTERIALS, CityMap, HIGHWAY, HOME, pathD, pointAt, Pt } from "../CityMap";

const MAP = { x: 80, y: 470 };
const TRACKS: { pts: Pt[]; offsets: number[]; speed: number }[] = [
  { pts: HIGHWAY, offsets: [0, 0.17, 0.33, 0.5, 0.66, 0.83], speed: 0.0035 },
  { pts: ARTERIALS[0], offsets: [0.1, 0.45, 0.8], speed: 0.0025 },
  { pts: ARTERIALS[1], offsets: [0.3, 0.75], speed: -0.0025 },
  { pts: ARTERIALS[3], offsets: [0.2, 0.7], speed: 0.003 },
  { pts: ARTERIALS[4], offsets: [0.5], speed: -0.003 },
];
const TRAFFIC = 140;
const BATCH = 75;

export const LocationScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const traffic = interpolate(frame, [TRAFFIC, TRAFFIC + 40], [0, 1], CL);
  const cyc = frame % BATCH;
  const inBatch = Math.min(5, Math.floor(cyc / 12));
  const send = interpolate(cyc, [62, 74], [0, 1], CL);

  let carIndex = 0;
  return (
    <AbsoluteFill>
      <SceneHeader label="STEP 2 · LOCATION" color={p.accent} title="Live location" />

      <CityMap left={MAP.x} top={MAP.y} local={0.7} style={{ opacity: fadeIn(frame, 0) }}>
        {/* traffic layer */}
        <g opacity={traffic}>
          <path d={pathD(HIGHWAY.slice(0, 4))} fill="none" stroke={p.safe} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
          <path d={pathD(HIGHWAY.slice(3, 6))} fill="none" stroke={p.warn} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
          <path d={pathD(HIGHWAY.slice(5))} fill="none" stroke={p.safe} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
          <path d={pathD(ARTERIALS[0])} fill="none" stroke={p.safe} strokeWidth={8} />
          <path d={pathD(ARTERIALS[3])} fill="none" stroke={p.warn} strokeWidth={8} />
          <path d={pathD(ARTERIALS[1])} fill="none" stroke={p.danger} strokeWidth={8} opacity={0.85} />
        </g>

        {/* cars pinging their location */}
        {TRACKS.flatMap((tr) =>
          tr.offsets.map((o) => {
            const i = carIndex++;
            const t = (((o + frame * tr.speed) % 1) + 1) % 1;
            const [x, y] = pointAt(tr.pts, t);
            const ping = ((frame + i * 11) % 40) / 40;
            return (
              <g key={i}>
                <circle cx={x} cy={y} r={10 + 30 * ping} fill="none" stroke={p.accent} strokeWidth={3} opacity={(1 - ping) * 0.9} />
                <circle cx={x} cy={y} r={10} fill={p.ink} />
              </g>
            );
          }),
        )}

        {/* Maya + her batch of location points */}
        <circle cx={HOME[0]} cy={HOME[1]} r={16} fill={p.series[0]} stroke={p.ink} strokeWidth={4} />
        <text x={HOME[0] - 34} y={HOME[1] + 52} fontFamily={MONO} fontWeight={700} fontSize={26} fill={p.ink}>
          MAYA
        </text>
        <g transform={`translate(${HOME[0] + 40},${HOME[1] - 120 - send * 200})`} opacity={1 - send}>
          <rect x={0} y={0} width={150} height={56} rx={14} fill={p.panel2} stroke={p.series[0]} strokeWidth={3} />
          {Array.from({ length: inBatch }, (_, k) => (
            <circle key={k} cx={22 + k * 26} cy={28} r={9} fill={p.series[0]} />
          ))}
        </g>
      </CityMap>

      {/* pipeline */}
      <div style={{ position: "absolute", top: 1262, left: 80, right: 80, display: "flex", alignItems: "center", justifyContent: "center", gap: 18 }}>
        {["phones", "→", "location service", "→", "live traffic"].map((t, i) => (
          <div
            key={i}
            style={{
              padding: t === "→" ? 0 : "12px 22px",
              borderRadius: 16,
              border: t === "→" ? "none" : `3px solid ${i === 4 ? p.warn : p.accent}`,
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 30,
              color: t === "→" ? p.muted : i === 4 ? p.warn : p.accent,
              scale: String(pop(frame, 100 + i * 6)),
            }}
          >
            {t}
          </div>
        ))}
      </div>

      <Caption from={8} to={TRAFFIC - 4} top={1360}>
        Her phone keeps track of where she is, and sends it <b style={{ color: p.series[0] }}>in batches.</b>
      </Caption>
      <Caption from={TRAFFIC - 4} to={400} top={1360}>
        Millions of phones doing that = <b style={{ color: p.warn }}>live traffic.</b>
      </Caption>

      <Sfx at={62} src="whoosh" volume={0.3} />
      <Sfx at={137} src="whoosh" volume={0.3} />
      <Sfx at={TRAFFIC} src="ding" volume={0.4} dur={45} />
    </AbsoluteFill>
  );
};
