import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CL, appear, fadeIn, pop } from "../../../components/anim";
import { Caption } from "../../../components/Caption";
import { Sfx } from "../../../components/EpisodeShell";
import { Server } from "../../../components/Icons";
import { SceneHeader } from "../../../components/SceneHeader";
import { usePalette, withAlpha } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";

const HUB = { x: 540, y: 830 };
const R = 305;
const NODES = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
  return { x: HUB.x + R * Math.cos(a), y: HUB.y + R * Math.sin(a) };
});
const CHOKE = 100;
const SPREAD = 122;
const TWIST = 232;

export const FallScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const hubRed = interpolate(frame, [CHOKE, CHOKE + 12], [0, 1], CL);
  const hubColor = hubRed > 0.5 ? p.danger : p.accent;
  const shake = frame > CHOKE && frame < CHOKE + 30 ? Math.sin(frame * 2.1) * 6 : 0;
  const dim = interpolate(frame, [TWIST - 6, TWIST + 8], [1, 0.12], CL);

  return (
    <AbsoluteFill>
      <SceneHeader label="THE FALL" color={p.danger} title="Consul chokes" />

      <div style={{ position: "absolute", inset: 0, opacity: dim, filter: `blur(${(1 - dim) * 6}px)` }}>
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          {NODES.map((n, i) => {
            const redAt = SPREAD + i * 6;
            const red = frame > redAt;
            const t = ((frame + i * 7) % 36) / 36; // healthy request pulses
            const showPulse = frame > 30 && frame < CHOKE;
            return (
              <g key={i} opacity={fadeIn(frame, 4 + i * 1.5)}>
                <line
                  x1={HUB.x}
                  y1={HUB.y}
                  x2={n.x}
                  y2={n.y}
                  stroke={red ? p.danger : p.line}
                  strokeWidth={red ? 6 : 4}
                />
                {showPulse ? (
                  <circle cx={n.x + (HUB.x - n.x) * t} cy={n.y + (HUB.y - n.y) * t} r={8} fill={p.accent} />
                ) : null}
              </g>
            );
          })}
        </svg>

        {NODES.map((n, i) => {
          const red = frame > SPREAD + i * 6 + 6;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: n.x - 58,
                top: n.y - 42,
                width: 116,
                height: 84,
                borderRadius: 20,
                border: `4px solid ${red ? p.danger : p.line}`,
                backgroundColor: p.panel,
                backgroundImage: red ? `linear-gradient(${withAlpha(p.danger, 0.22)}, ${withAlpha(p.danger, 0.22)})` : "none",
                boxShadow: red ? `0 0 24px ${withAlpha(p.danger, 0.6)}` : "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                scale: String(pop(frame, 4 + i * 1.5)),
              }}
            >
              <Server size={54} color={red ? p.danger : p.muted} />
            </div>
          );
        })}

        <div
          style={{
            position: "absolute",
            left: HUB.x - 120,
            top: HUB.y - 120,
            width: 240,
            height: 240,
            borderRadius: 120,
            border: `6px solid ${hubColor}`,
            backgroundColor: hubRed > 0.5 ? p.panel : p.containerFill,
            backgroundImage: hubRed > 0.5 ? `linear-gradient(${withAlpha(p.danger, 0.25)}, ${withAlpha(p.danger, 0.25)})` : "none",
            boxShadow: `0 0 ${50 + 30 * hubRed}px ${withAlpha(hubColor, 0.6)}`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            translate: `${shake}px 0px`,
            scale: String(pop(frame, 0)),
          }}
        >
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 52, color: p.ink }}>Consul</div>
          <div style={{ fontFamily: MONO, fontSize: 24, letterSpacing: 2, color: hubRed > 0.5 ? p.danger : p.muted }}>
            {hubRed > 0.5 ? "OVERLOADED" : "DIRECTORY"}
          </div>
        </div>
      </div>

      {/* Twist: the monitoring ran on Consul too */}
      <div
        style={{
          position: "absolute",
          top: 560,
          left: 80,
          right: 80,
          padding: "40px 44px",
          borderRadius: 36,
          border: `4px solid ${p.danger}`,
          backgroundColor: p.panel,
          ...appear(frame, TWIST + 4),
        }}
      >
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 36, letterSpacing: 5, color: p.danger }}>
          MONITORING
        </div>
        <svg width={832} height={220} style={{ marginTop: 20 }}>
          {[0, 1, 2, 3].map((k) => (
            <line key={k} x1={0} x2={832} y1={20 + k * 60} y2={20 + k * 60} stroke={p.line} strokeWidth={2} strokeDasharray="8 10" />
          ))}
          <path
            d="M0,120 L80,90 L160,130 L240,70 L300,110 L340,200 L832,200"
            fill="none"
            stroke={p.danger}
            strokeWidth={6}
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={1 - interpolate(frame, [TWIST + 10, TWIST + 50], [0, 1], CL)}
          />
          <text x={560} y={150} fontFamily={MONO} fontWeight={700} fontSize={52} fill={p.danger} opacity={fadeIn(frame, TWIST + 50)}>
            NO DATA
          </text>
        </svg>
        <div style={{ fontFamily: DISPLAY, fontWeight: 500, fontSize: 52, color: p.ink, marginTop: 16 }}>
          It relied on Consul too.
        </div>
      </div>

      <Caption from={12} to={CHOKE} top={1240}>
        Every service asked Consul: <b style={{ color: p.accent }}>where is everyone?</b>
      </Caption>
      <Caption from={CHOKE} to={168} top={1240}>
        A new feature + a database bug, under heavy load…
      </Caption>
      <Caption from={168} to={TWIST} top={1240}>
        …Consul choked, and <b style={{ color: p.danger }}>everything</b> fell with it.
      </Caption>
      <Caption from={TWIST + 10} to={400} top={1240}>
        Even their monitoring relied on Consul, so <b style={{ color: p.danger }}>they lost that too.</b>
      </Caption>

      <Sfx at={CHOKE} src="glitch" volume={0.5} />
      <Sfx at={SPREAD} src="denied" volume={0.45} />
      <Sfx at={SPREAD + 70} src="boom" volume={0.55} dur={45} />
      <Sfx at={TWIST + 4} src="whoosh" volume={0.4} />
      <Sfx at={TWIST + 50} src="denied" volume={0.4} />
    </AbsoluteFill>
  );
};
