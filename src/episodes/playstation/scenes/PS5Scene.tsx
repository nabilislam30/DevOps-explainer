import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from "remotion";
import { appear, pop } from "../../../components/anim";
import { SceneHeader } from "../../../components/SceneHeader";
import { C, DISPLAY, MONO } from "../../../theme";

const ACCENT = "#3D7BFF";
// AWS services named in the case study, with what each one does
const SERVICES = [
  { name: "DynamoDB", role: "database", color: "#3D7BFF" },
  { name: "ElastiCache for Redis", role: "cache", color: "#FF4D5E" },
  { name: "SQS", role: "message queues", color: "#FFB547" },
  { name: "SNS", role: "notifications", color: "#2EE59D" },
  { name: "Kinesis", role: "data streams", color: "#B48CFF" },
  { name: "Step Functions", role: "workflows", color: "#FF8A3D" },
];
const TILE_AT = 22;
const PULSE_FROM = 120;

export const PS5Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const active = frame >= PULSE_FROM ? Math.floor((frame - PULSE_FROM) / 9) % SERVICES.length : -1;

  return (
    <AbsoluteFill>
      <SceneHeader label="FOR PS5" color={ACCENT} title="Managed services" sub="THE PS5 SUBMISSION SYSTEM" />

      {SERVICES.map((s, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const on = i === active;
        return (
          <div
            key={s.name}
            style={{
              position: "absolute",
              left: 80 + col * 470,
              top: 500 + row * 215,
              width: 450,
              height: 195,
              padding: "26px 30px",
              boxSizing: "border-box",
              borderRadius: 28,
              backgroundColor: "#0B111C",
              border: `4px solid ${on ? s.color : C.line}`,
              borderLeft: `14px solid ${s.color}`,
              boxShadow: on ? `0 0 36px ${s.color}88` : "none",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              gap: 8,
              scale: String(pop(frame, TILE_AT + i * 12)),
            }}
          >
            <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: s.name.length > 14 ? 40 : 50, lineHeight: 1.05, color: C.ink }}>
              {s.name}
            </div>
            <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 2, color: s.color }}>{s.role}</div>
          </div>
        );
      })}

      <div
        style={{
          position: "absolute",
          top: 1180,
          left: 80,
          right: 80,
          textAlign: "center",
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 60,
          color: C.ink,
          ...appear(frame, 110),
        }}
      >
        Less to patch. Less to babysit.
      </div>
      <div
        style={{
          position: "absolute",
          top: 1270,
          left: 80,
          right: 80,
          textAlign: "center",
          fontFamily: DISPLAY,
          fontWeight: 500,
          fontSize: 48,
          color: C.muted,
          ...appear(frame, 170),
        }}
      >
        AWS runs the servers underneath.
      </div>

      {SERVICES.map((s, i) => (
        <Sequence key={s.name} from={TILE_AT + i * 12} durationInFrames={8} layout="none">
          <Audio src={staticFile("audio/tick.wav")} volume={0.45} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
