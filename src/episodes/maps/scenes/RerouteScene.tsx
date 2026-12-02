import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { CL, fadeIn, pop } from "../../../components/anim";
import { Caption } from "../../../components/Caption";
import { Sfx } from "../../../components/EpisodeShell";
import { PinPath } from "../../../components/Icons";
import { SceneHeader } from "../../../components/SceneHeader";
import { usePalette, withAlpha } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";
import { AIRPORT, CityMap, CRASH, fractionAt, JAM, pathD, pointAt, ROUTE_A, ROUTE_B } from "../CityMap";

const MAP = { x: 80, y: 470 };
const CRASH_AT = 62;
const LATE_AT = 104;
const PUSH_AT = 150;
const NEW_ROUTE = 172;
const ON_TIME = 210;

export const RerouteScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const ease = Easing.inOut(Easing.quad);
  const tA = interpolate(frame, [0, 58], [0, fractionAt(ROUTE_A, 2)], { ...CL, easing: ease });
  const tB = interpolate(frame, [ON_TIME, 295], [0, 1], { ...CL, easing: ease });
  const car = frame < ON_TIME ? pointAt(ROUTE_A, tA) : pointAt(ROUTE_B, tB);
  const jam = interpolate(frame, [CRASH_AT + 6, CRASH_AT + 40], [0, 1], CL);
  const pulse = (frame % 24) / 24;
  const oldRoute = interpolate(frame, [NEW_ROUTE, NEW_ROUTE + 12], [1, 0.22], CL);
  const newRoute = interpolate(frame, [NEW_ROUTE, NEW_ROUTE + 34], [0, 1], { ...CL, easing: Easing.bezier(0.65, 0, 0.35, 1) });
  const push = interpolate(frame, [PUSH_AT, PUSH_AT + 14, 235, 248], [0, 1, 1, 0], CL);
  const late = frame >= LATE_AT && frame < ON_TIME;
  const etaText = frame < LATE_AT ? "7:18" : frame < ON_TIME ? "7:41" : "7:24";
  const etaColor = late ? p.danger : p.safe;
  const shake = frame >= LATE_AT && frame < LATE_AT + 14 ? Math.sin(frame * 2.4) * 8 : 0;

  return (
    <AbsoluteFill>
      <SceneHeader label="STEP 5 · LIVE" color={p.danger} title="Plot twist" />

      <CityMap left={MAP.x} top={MAP.y} local={0.6} style={{ opacity: fadeIn(frame, 0) }}>
        <path d={pathD(ROUTE_A)} fill="none" stroke={p.series[0]} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" opacity={oldRoute} strokeDasharray={frame >= NEW_ROUTE ? "18 14" : undefined} />
        <path
          d={pathD(JAM)}
          fill="none"
          stroke={p.danger}
          strokeWidth={16}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray="1"
          strokeDashoffset={1 - jam}
        />
        <path
          d={pathD(ROUTE_B)}
          fill="none"
          stroke={p.series[0]}
          strokeWidth={12}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray="1"
          strokeDashoffset={1 - newRoute}
        />
        {frame >= CRASH_AT ? (
          <g>
            <circle cx={CRASH[0]} cy={CRASH[1]} r={22 + 40 * pulse} fill="none" stroke={p.danger} strokeWidth={4} opacity={1 - pulse} />
            <circle cx={CRASH[0]} cy={CRASH[1]} r={24 * pop(frame, CRASH_AT)} fill={p.danger} />
            <text x={CRASH[0] - 7} y={CRASH[1] + 11} fontFamily={DISPLAY} fontWeight={700} fontSize={32} fill={p.ink}>
              !
            </text>
            <g opacity={fadeIn(frame, CRASH_AT + 6)}>
              <rect x={CRASH[0] + 34} y={CRASH[1] - 22} width={124} height={44} rx={12} fill={p.danger} />
              <text x={CRASH[0] + 50} y={CRASH[1] + 10} fontFamily={MONO} fontWeight={700} fontSize={26} fill={p.ink}>
                CRASH
              </text>
            </g>
          </g>
        ) : null}
        <g transform={`translate(${AIRPORT[0]},${AIRPORT[1] + 40})`}>
          <PinPath color={p.danger} hole={p.panel} scale={1.3} />
        </g>
        <circle cx={car[0]} cy={car[1]} r={20} fill={withAlpha(p.series[0], 0.3)} />
        <circle cx={car[0]} cy={car[1]} r={14} fill={p.series[0]} stroke={p.ink} strokeWidth={4} />
      </CityMap>

      {/* push notification */}
      <div
        style={{
          position: "absolute",
          top: MAP.y + 24,
          left: 130,
          right: 130,
          padding: "22px 30px",
          borderRadius: 30,
          backgroundColor: p.panel2,
          border: `3px solid ${p.series[0]}`,
          boxShadow: "0 20px 50px rgba(0,0,0,0.5)",
          opacity: push,
          translate: `0px ${(1 - push) * -60}px`,
        }}
      >
        <div style={{ fontFamily: MONO, fontSize: 24, letterSpacing: 2, color: p.muted }}>NAVIGATION · NOW</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 46, color: p.ink }}>Faster route found</div>
        <div style={{ fontFamily: DISPLAY, fontSize: 34, color: p.safe }}>Avoids the crash · saves 17 min</div>
      </div>

      {/* ETA chip */}
      <div
        style={{
          position: "absolute",
          top: 1255,
          left: 80,
          right: 80,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 22,
          translate: `${shake}px 0px`,
          opacity: fadeIn(frame, 4),
        }}
      >
        <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: 3, color: p.muted }}>ETA</div>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 64, color: etaColor }}>{etaText}</div>
        <div
          style={{
            padding: "8px 18px",
            borderRadius: 14,
            backgroundColor: etaColor,
            color: p.bg,
            fontFamily: MONO,
            fontWeight: 700,
            fontSize: 26,
          }}
        >
          {late ? "MISSES FLIGHT" : "MAKES FLIGHT"}
        </div>
      </div>

      <Caption from={CRASH_AT} to={PUSH_AT} top={1360}>
        A crash blocks the highway. <b style={{ color: p.danger }}>Traffic updates pour in.</b>
      </Caption>
      <Caption from={PUSH_AT} to={400} top={1360}>
        A faster route gets <b style={{ color: p.series[0] }}>pushed straight to her phone.</b>
      </Caption>

      <Sfx at={CRASH_AT} src="stamp" volume={0.55} />
      <Sfx at={LATE_AT} src="denied" volume={0.5} />
      <Sfx at={PUSH_AT} src="notify" volume={0.6} dur={20} />
      <Sfx at={NEW_ROUTE} src="whoosh" volume={0.45} />
      <Sfx at={ON_TIME} src="ding" volume={0.45} dur={45} />
    </AbsoluteFill>
  );
};
