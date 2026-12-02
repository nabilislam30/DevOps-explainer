import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CL, fadeIn, pop } from "../../../components/anim";
import { Caption } from "../../../components/Caption";
import { Sfx } from "../../../components/EpisodeShell";
import { PinPath } from "../../../components/Icons";
import { SceneHeader } from "../../../components/SceneHeader";
import { usePalette, withAlpha } from "../../../palettes";
import { MONO } from "../../../theme";
import { AIRPORT, CityMap, fractionAt, HOME, MAP_H, MAP_W, pathD, Pt, ROUTE_A } from "../CityMap";

const MAP = { x: 80, y: 480 };
const PH = { local: 30, main: 100, highway: 120, local2: 175, done: 220 };
const F2 = fractionAt(ROUTE_A, 2);
const F6 = fractionAt(ROUTE_A, 6);

const SmallTiles: React.FC<{ center: Pt; opacity: number; color: string }> = ({ center, opacity, color }) => {
  const cx = Math.floor(center[0] / 80) * 80;
  const cy = Math.floor(center[1] / 80) * 80;
  return (
    <g opacity={opacity}>
      {[-1, 0, 1].flatMap((dx) =>
        [-1, 0, 1].map((dy) => (
          <rect
            key={`${dx},${dy}`}
            x={cx + dx * 80 + 3}
            y={cy + dy * 80 + 3}
            width={74}
            height={74}
            rx={10}
            fill={withAlpha(color, 0.12)}
            stroke={color}
            strokeWidth={3}
          />
        )),
      )}
    </g>
  );
};

export const RouteScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const phase = frame < PH.main ? 0 : frame < PH.highway ? 1 : frame < PH.local2 ? 2 : frame < PH.done ? 0 : -1;
  const drawn = interpolate(frame, [60, 100, PH.highway, 170, 180, 210], [0, F2, F2, F6, F6, 1], CL);
  const done = interpolate(frame, [PH.done, PH.done + 12], [0, 1], CL);
  const wave = (from: number, to: number) => interpolate(frame, [from, to], [0, 170], CL);
  const waveOp = (from: number, to: number) => interpolate(frame, [from, from + 5, to - 10, to], [0, 0.8, 0.8, 0], CL);
  const chips = ["LOCAL STREETS", "MAIN ROADS", "HIGHWAYS"];

  return (
    <AbsoluteFill>
      <SceneHeader label="STEP 3 · ROUTING" color={p.accent} title="Find the route" />

      <div style={{ position: "absolute", top: 405, left: 80, right: 80, display: "flex", gap: 16 }}>
        {chips.map((c, i) => {
          const active = phase === i;
          return (
            <div
              key={c}
              style={{
                flex: 1,
                textAlign: "center",
                padding: "12px 0",
                borderRadius: 16,
                border: `3px solid ${active ? p.accent : p.line}`,
                backgroundColor: active ? p.accent : "transparent",
                color: active ? p.accentInk : p.muted,
                fontFamily: MONO,
                fontWeight: 700,
                fontSize: 26,
                letterSpacing: 2,
                scale: String(pop(frame, 6 + i * 5)),
              }}
            >
              {c}
            </div>
          );
        })}
      </div>

      <CityMap
        left={MAP.x}
        top={MAP.y}
        local={phase === 0 ? 1 : 0.35}
        arterial={phase === 1 ? 1 : 0.6}
        highwayColor={phase === 2 ? p.ink : undefined}
        style={{ opacity: fadeIn(frame, 0) }}
      >
        {/* routing tiles: small for local layer, big for highway layer */}
        <SmallTiles center={HOME} color={p.accent} opacity={interpolate(frame, [PH.local, PH.local + 10, PH.main - 5, PH.main], [0, 1, 1, 0.25], CL)} />
        <SmallTiles center={AIRPORT} color={p.accent} opacity={interpolate(frame, [PH.local2, PH.local2 + 10, PH.done], [0, 1, 0.25], CL)} />
        <g opacity={interpolate(frame, [PH.highway, PH.highway + 10, PH.local2 - 5, PH.local2], [0, 1, 1, 0], CL)}>
          {Array.from({ length: 4 }, (_, i) => (
            <g key={i}>
              <line x1={i * 240} x2={i * 240} y1={0} y2={MAP_H} stroke={p.accent} strokeWidth={4} strokeDasharray="14 12" />
              <line y1={i * 240} y2={i * 240} x1={0} x2={MAP_W} stroke={p.accent} strokeWidth={4} strokeDasharray="14 12" />
            </g>
          ))}
        </g>

        {/* search waves */}
        <circle cx={HOME[0]} cy={HOME[1]} r={wave(PH.local, 95)} fill={withAlpha(p.accent, 0.15)} stroke={p.accent} strokeWidth={3} opacity={waveOp(PH.local, 95)} />
        <circle cx={AIRPORT[0]} cy={AIRPORT[1]} r={wave(PH.local2, 215)} fill={withAlpha(p.accent, 0.15)} stroke={p.accent} strokeWidth={3} opacity={waveOp(PH.local2, 215)} />

        {/* the route */}
        <path d={pathD(ROUTE_A)} fill="none" stroke={withAlpha(p.series[0], 0.35)} strokeWidth={26 * done} strokeLinecap="round" strokeLinejoin="round" />
        <path
          d={pathD(ROUTE_A)}
          fill="none"
          stroke={p.series[0]}
          strokeWidth={12}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray="1"
          strokeDashoffset={1 - drawn}
        />

        <circle cx={HOME[0]} cy={HOME[1]} r={16} fill={p.series[0]} stroke={p.ink} strokeWidth={4} />
        <g transform={`translate(${AIRPORT[0]},${AIRPORT[1] + 40})`}>
          <PinPath color={p.danger} hole={p.panel} scale={1.3} />
        </g>
      </CityMap>

      <div
        style={{
          position: "absolute",
          top: MAP.y + 30,
          left: MAP.x + 30,
          padding: "10px 20px",
          borderRadius: 14,
          backgroundColor: p.series[0],
          color: "#FFFFFF",
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 32,
          scale: String(pop(frame, PH.done + 4)),
        }}
      >
        ROUTE FOUND ✓
      </div>

      <Caption from={8} to={PH.main} top={1300}>
        The roads are stored as <b style={{ color: p.accent }}>routing tiles</b>, in layers.
      </Caption>
      <Caption from={PH.main} to={PH.done} top={1300}>
        Start local. Jump to the highway layer. Drop back down.
      </Caption>
      <Caption from={PH.done} to={400} top={1300}>
        Route found. But is it the <b style={{ color: p.series[0] }}>fastest?</b>
      </Caption>

      <Sfx at={PH.local} src="whoosh" volume={0.35} />
      <Sfx at={PH.main} src="tick" volume={0.5} dur={10} />
      <Sfx at={PH.highway} src="tick" volume={0.5} dur={10} />
      <Sfx at={PH.highway + 4} src="whoosh" volume={0.45} />
      <Sfx at={PH.local2} src="tick" volume={0.5} dur={10} />
      <Sfx at={PH.done} src="ding" volume={0.45} dur={45} />
    </AbsoluteFill>
  );
};
