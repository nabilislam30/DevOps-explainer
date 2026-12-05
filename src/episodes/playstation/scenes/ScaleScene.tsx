import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { CL, appear, fadeIn, pop } from "../../../components/anim";
import { DISPLAY, MONO } from "../../../theme";
import { usePalette } from "../../../palettes";
import { local, sfx } from "../timing";

// Illustrative traffic curve: a normal daily wave, a smaller launch bump, a 3x holiday spike.
const W = 920;
const H = 520;
const X0 = 90;
const X1 = 880;
const vToY = (v: number) => 470 - (v / 3.2) * 400;
const SPIKE_X = 0.74;
const value = (x: number) =>
  1 +
  0.1 * Math.sin(x * Math.PI * 2 * 7) +
  0.55 * Math.exp(-(((x - 0.33) / 0.03) ** 2)) +
  1.95 * Math.exp(-(((x - SPIKE_X) / 0.035) ** 2));
const PATH = Array.from({ length: 241 }, (_, i) => {
  const x = i / 240;
  return `${i === 0 ? "M" : "L"}${(X0 + x * (X1 - X0)).toFixed(1)},${vToY(value(x)).toFixed(1)}`;
}).join(" ");
const AREA = `${PATH} L${X1},470 L${X0},470 Z`;
const PEAK = { x: X0 + SPIKE_X * (X1 - X0), y: vToY(value(SPIKE_X)) };

// Cues from the voiceover
const DECEMBER = local("scale", "december");
const COUNT_FROM = local("scale", "hundredAnd");
const COUNT_TO = local("scale", "millionEnd");
const PLAYERS = local("scale", "players");
const LAUNCH = local("scale", "launch");
const DOUBLE = local("scale", "double");
const HUNDREDS = local("scale", "hundreds");
// Linear draw: the launch bump (x = 0.33) lands on "launch days", the spike (x = 0.74) on "holidays".
const DRAW_FROM = LAUNCH - 15;
const DRAW_TO = DRAW_FROM + 66;

export const ScaleScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const users = Math.round(
    interpolate(frame, [COUNT_FROM, COUNT_TO], [0, 123_000_000], { ...CL, easing: Easing.bezier(0.33, 0, 0.3, 1) }),
  );
  const draw = interpolate(frame, [DRAW_FROM, DRAW_TO], [0, 1], CL);
  const peakAt = DOUBLE;

  return (
    <AbsoluteFill>
      <Interactive.Div
        name="Label"
        style={{
          position: "absolute",
          top: 220,
          left: 80,
          fontFamily: MONO,
          fontSize: 34,
          letterSpacing: 4,
          color: p.accent,
          opacity: interpolate(frame, [0, 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        THE SCALE
      </Interactive.Div>
      <div
        style={{
          position: "absolute",
          top: 262,
          left: 80,
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 124,
          letterSpacing: -3,
          color: p.ink,
          opacity: fadeIn(frame, DECEMBER - 6),
        }}
      >
        {users.toLocaleString("en-US")}
      </div>
      <Interactive.Div
        name="Counter label"
        style={{
          position: "absolute",
          top: 412,
          left: 80,
          fontFamily: DISPLAY,
          fontSize: 46,
          color: p.muted,
          opacity: interpolate(frame, [PLAYERS - 4, PLAYERS + 6], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        monthly active players (Dec 2023)
      </Interactive.Div>

      {/* Traffic chart */}
      <div
        style={{
          position: "absolute",
          top: 540,
          left: 80,
          width: W,
          height: H,
          borderRadius: 32,
          border: `4px solid ${p.line}`,
          backgroundColor: p.panel,
          ...appear(frame, LAUNCH - 22),
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 22,
            left: 30,
            fontFamily: MONO,
            fontSize: 28,
            letterSpacing: 3,
            color: p.muted,
          }}
        >
          TRAFFIC
        </div>
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          {[1, 2, 3].map((v) => (
            <g key={v}>
              <line x1={X0} x2={X1} y1={vToY(v)} y2={vToY(v)} stroke={p.line} strokeWidth={2} strokeDasharray="8 10" />
              <text x={28} y={vToY(v) + 10} fontFamily={MONO} fontSize={28} fill={p.muted}>
                {v}×
              </text>
            </g>
          ))}
          <defs>
            <clipPath id="ps-draw">
              <rect x={0} y={0} width={X0 + draw * (X1 - X0)} height={H} />
            </clipPath>
            <linearGradient id="ps-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={p.accent} stopOpacity={0.45} />
              <stop offset="100%" stopColor={p.accent} stopOpacity={0} />
            </linearGradient>
          </defs>
          <g clipPath="url(#ps-draw)">
            <path d={AREA} fill="url(#ps-fill)" />
            <path d={PATH} fill="none" stroke={p.accent} strokeWidth={6} strokeLinejoin="round" />
          </g>
          <circle
            cx={PEAK.x}
            cy={PEAK.y}
            r={14}
            fill={p.warn}
            style={{ scale: String(pop(frame, peakAt)), transformOrigin: `${PEAK.x}px ${PEAK.y}px`, transformBox: "view-box" }}
          />
          <circle
            cx={PEAK.x}
            cy={PEAK.y}
            r={14 + 40 * ((Math.max(0, frame - peakAt) % 30) / 30)}
            fill="none"
            stroke={p.warn}
            strokeWidth={3}
            opacity={frame > peakAt ? 1 - (Math.max(0, frame - peakAt) % 30) / 30 : 0}
          />
        </svg>
        <div
          style={{
            position: "absolute",
            top: 40,
            right: 300,
            textAlign: "right",
            ...appear(frame, peakAt + 4, 16),
          }}
        >
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 64, color: p.warn }}>2–3×</div>
          <div style={{ fontFamily: DISPLAY, fontSize: 36, color: p.ink }}>on launches & holidays</div>
        </div>
      </div>

      <Interactive.Div
        name="Requests stat"
        style={{
          position: "absolute",
          top: 1130,
          left: 80,
          right: 80,
          fontFamily: DISPLAY,
          fontWeight: 500,
          fontSize: 56,
          lineHeight: 1.2,
          color: p.muted,
          opacity: interpolate(frame, [HUNDREDS - 4, HUNDREDS + 8], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(frame, [HUNDREDS - 4, HUNDREDS + 12], ["0px 30px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        <span style={{ color: p.ink, fontWeight: 700 }}>Hundreds of thousands</span> of requests a second.
      </Interactive.Div>

      <Sequence from={COUNT_FROM} durationInFrames={10} layout="none">
        <Audio src={staticFile("audio/tick.wav")} volume={sfx(0.5)} />
      </Sequence>
      <Sequence from={DRAW_FROM} durationInFrames={25} layout="none">
        <Audio src={staticFile("audio/whoosh.wav")} volume={sfx(0.35)} />
      </Sequence>
      <Sequence from={Math.round(peakAt)} durationInFrames={20} layout="none">
        <Audio src={staticFile("audio/denied.wav")} volume={sfx(0.4)} />
      </Sequence>
      <Sequence from={HUNDREDS} durationInFrames={10} layout="none">
        <Audio src={staticFile("audio/tick.wav")} volume={sfx(0.5)} />
      </Sequence>
    </AbsoluteFill>
  );
};
