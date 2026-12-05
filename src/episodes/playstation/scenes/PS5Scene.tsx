import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from "remotion";
import { appear, pop } from "../../../components/anim";
import { SceneHeader } from "../../../components/SceneHeader";
import { usePalette } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";
import { local, sfx } from "../timing";

// AWS services named in the case study, with what each one does
const SERVICES = [
  { name: "DynamoDB", role: "database" },
  { name: "ElastiCache for Redis", role: "cache" },
  { name: "SQS", role: "message queues" },
  { name: "SNS", role: "notifications" },
  { name: "Kinesis", role: "data streams" },
  { name: "Step Functions", role: "workflows" },
];
// Tiles pop in on "services Amazon runs for them"; database, cache and queues light up as they're named.
const TILE_AT = local("ps5", "services") - 4;
const NAMED_AT = [local("ps5", "database"), local("ps5", "cache"), local("ps5", "queues")];
const MUCH_LESS = local("ps5", "muchLess");

export const PS5Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();

  return (
    <AbsoluteFill>
      <SceneHeader label="FOR PS5" color={p.accent} title="Managed services" sub="THE PS5 SUBMISSION SYSTEM" />

      {SERVICES.map((s, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const on = i < NAMED_AT.length && frame >= NAMED_AT[i];
        const color = p.series[i];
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
              backgroundColor: p.panel,
              border: `4px solid ${on ? color : p.line}`,
              borderLeft: `14px solid ${color}`,
              boxShadow: on ? `0 0 36px ${color}88` : "none",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              gap: 8,
              scale: String(pop(frame, TILE_AT + i * 6)),
            }}
          >
            <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: s.name.length > 14 ? 40 : 50, lineHeight: 1.05, color: p.ink }}>
              {s.name}
            </div>
            <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 2, color: color }}>{s.role}</div>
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
          color: p.ink,
          ...appear(frame, MUCH_LESS - 4),
        }}
      >
        Much less for Sony
        <br />
        to look after.
      </div>
      {SERVICES.map((s, i) => (
        <Sequence key={s.name} from={TILE_AT + i * 6} durationInFrames={8} layout="none">
          <Audio src={staticFile("audio/tick.wav")} volume={sfx(0.45)} />
        </Sequence>
      ))}
      {NAMED_AT.map((f) => (
        <Sequence key={f} from={f} durationInFrames={10} layout="none">
          <Audio src={staticFile("audio/tick.wav")} volume={sfx(0.6)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
