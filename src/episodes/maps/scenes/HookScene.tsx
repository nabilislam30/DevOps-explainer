import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { CL, appear, fadeIn, pop } from "../../../components/anim";
import { Sfx } from "../../../components/EpisodeShell";
import { PinPath } from "../../../components/Icons";
import { usePalette, withAlpha } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";
import { AIRPORT, CityMap, HOME } from "../CityMap";

const WORD = "airport";
const TYPE_FROM = 20;
const PER_CHAR = 5;

export const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const typed = Math.max(0, Math.min(WORD.length, Math.floor((frame - TYPE_FROM) / PER_CHAR) + 1));
  const done = TYPE_FROM + WORD.length * PER_CHAR;
  const drop = interpolate(frame, [done + 4, done + 16], [-120, 0], { ...CL, easing: Easing.bezier(0.34, 1.56, 0.64, 1) });

  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: 225,
          width: "100%",
          textAlign: "center",
          fontFamily: MONO,
          fontSize: 34,
          letterSpacing: 5,
          color: p.accent,
          opacity: fadeIn(frame, 0),
        }}
      >
        6:40 PM · FLIGHT AT 7:40
      </div>

      {/* phone */}
      <div
        style={{
          position: "absolute",
          left: 290,
          top: 300,
          width: 500,
          height: 880,
          borderRadius: 64,
          border: `8px solid ${p.panel2}`,
          backgroundColor: p.panel,
          overflow: "hidden",
          boxShadow: `0 30px 80px rgba(0,0,0,0.5)`,
          ...appear(frame, 0, 60),
        }}
      >
        <CityMap left={0} top={200} width={484} height={420} local={0.9}>
          <circle cx={HOME[0]} cy={HOME[1]} r={14 + 26 * ((frame % 30) / 30)} fill="none" stroke={p.series[0]} strokeWidth={4} opacity={1 - (frame % 30) / 30} />
          <circle cx={HOME[0]} cy={HOME[1]} r={14} fill={p.series[0]} stroke={p.ink} strokeWidth={4} />
          <g transform={`translate(${AIRPORT[0]},${AIRPORT[1] + 40 + drop})`} opacity={frame > done + 4 ? 1 : 0}>
            <PinPath color={p.danger} hole={p.panel} scale={1.3} />
          </g>
        </CityMap>
        {/* search bar */}
        <div
          style={{
            position: "absolute",
            top: 40,
            left: 26,
            right: 26,
            height: 84,
            borderRadius: 42,
            backgroundColor: p.panel2,
            boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
            display: "flex",
            alignItems: "center",
            gap: 16,
            padding: "0 30px",
            fontFamily: DISPLAY,
            fontSize: 40,
            color: typed ? p.ink : p.muted,
          }}
        >
          <svg width={34} height={34} viewBox="0 0 34 34">
            <circle cx={14} cy={14} r={10} fill="none" stroke={p.muted} strokeWidth={4} />
            <line x1={22} y1={22} x2={31} y2={31} stroke={p.muted} strokeWidth={4} strokeLinecap="round" />
          </svg>
          <span>
            {typed ? WORD.slice(0, typed) : "Search here"}
            {frame % 20 < 10 && frame < done + 20 ? <span style={{ color: p.accent }}>|</span> : null}
          </span>
        </div>
        {/* result */}
        <div
          style={{
            position: "absolute",
            bottom: 30,
            left: 26,
            right: 26,
            padding: "24px 30px",
            borderRadius: 30,
            backgroundColor: p.panel2,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            scale: String(pop(frame, done + 10)),
          }}
        >
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 40, color: p.ink }}>Airport</div>
          <div
            style={{
              padding: "12px 26px",
              borderRadius: 26,
              backgroundColor: p.series[0],
              color: "#FFFFFF",
              fontFamily: DISPLAY,
              fontWeight: 700,
              fontSize: 32,
            }}
          >
            Go
          </div>
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          top: 1230,
          width: "100%",
          textAlign: "center",
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 100,
          color: p.ink,
          textShadow: `0 0 40px ${withAlpha(p.bg, 0.9)}`,
          ...appear(frame, 82),
        }}
      >
        What happens <span style={{ color: p.accent }}>next?</span>
      </div>

      {Array.from({ length: WORD.length }, (_, i) => (
        <Sfx key={i} at={TYPE_FROM + i * PER_CHAR} src="tick" volume={0.35} dur={8} />
      ))}
      <Sfx at={done + 6} src="notify" volume={0.5} dur={20} />
      <Sfx at={84} src="boom" volume={0.55} dur={45} />
    </AbsoluteFill>
  );
};
