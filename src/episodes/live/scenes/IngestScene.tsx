import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { CL, appear, fadeIn, pop } from "../../../components/anim";
import { Caption } from "../../../components/Caption";
import { Sfx } from "../../../components/EpisodeShell";
import { Server } from "../../../components/Icons";
import { SceneHeader } from "../../../components/SceneHeader";
import { usePalette, withAlpha } from "../../../palettes";
import { MONO } from "../../../theme";
import { VideoFrame } from "../VideoFrame";

const STREAMER = { x: 220, y: 1010 };
const POPS = [
  { x: 470, y: 760, near: true },
  { x: 760, y: 560 },
  { x: 900, y: 860 },
  { x: 700, y: 1060 },
  { x: 300, y: 560 },
];
const SQUEEZE = 26;
const SEND = 96;
const ARRIVE = 132;

export const IngestScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const squeeze = interpolate(frame, [SQUEEZE, SQUEEZE + 26], [0, 1], { ...CL, easing: Easing.bezier(0.65, 0, 0.35, 1) });
  const travel = interpolate(frame, [SEND, ARRIVE], [0, 1], { ...CL, easing: Easing.inOut(Easing.quad) });
  const near = POPS[0];
  const pkt = { x: STREAMER.x + (near.x - STREAMER.x) * travel, y: STREAMER.y - 40 + (near.y - (STREAMER.y - 40)) * travel };
  const lines = fadeIn(frame, 60, 14);
  const chosen = frame >= ARRIVE;

  return (
    <AbsoluteFill>
      <SceneHeader label="STEP 1 · INGEST" color={p.accent} title="The nearest door" />

      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {POPS.map((s, i) => (
          <line
            key={i}
            x1={STREAMER.x}
            y1={STREAMER.y - 40}
            x2={s.x}
            y2={s.y}
            stroke={s.near && chosen ? p.accent : p.line}
            strokeWidth={s.near ? 6 : 4}
            strokeDasharray={s.near ? undefined : "10 12"}
            opacity={s.near ? lines : lines * (chosen ? 0.35 : 1)}
          />
        ))}
      </svg>

      {POPS.map((s, i) => {
        const hot = s.near && chosen;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: s.x - 62,
              top: s.y - 62,
              width: 124,
              height: 124,
              borderRadius: 30,
              border: `4px solid ${hot ? p.accent : p.line}`,
              backgroundColor: hot ? p.containerFill : p.panel,
              boxShadow: hot ? `0 0 40px ${withAlpha(p.accent, 0.6)}` : "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: !s.near && chosen ? 0.4 : 1,
              scale: String(pop(frame, 40 + i * 5)),
            }}
          >
            <Server size={74} color={hot ? p.ink : p.muted} />
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: near.x - 140,
          top: near.y - 140,
          width: 280,
          textAlign: "center",
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 28,
          letterSpacing: 2,
          color: p.accent,
          opacity: fadeIn(frame, ARRIVE + 4),
        }}
      >
        POINT OF PRESENCE
      </div>

      {/* Yusuf + encoder */}
      <div style={{ position: "absolute", left: STREAMER.x - 130, top: STREAMER.y - 120, ...appear(frame, 0, 30) }}>
        <VideoFrame w={260} h={146} live style={{ scale: String(1 - 0.45 * squeeze), opacity: 1 - 0.6 * squeeze }} />
      </div>
      <div
        style={{
          position: "absolute",
          left: STREAMER.x - 110,
          top: STREAMER.y + 50,
          width: 220,
          textAlign: "center",
          padding: "10px 0",
          borderRadius: 16,
          border: `3px solid ${p.series[1]}`,
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 28,
          color: p.series[1],
          scale: String(pop(frame, SQUEEZE - 6)),
        }}
      >
        ENCODER
      </div>

      {/* compressed packet travelling over RTMP */}
      <div
        style={{
          position: "absolute",
          left: pkt.x - 40,
          top: pkt.y - 26,
          width: 80,
          height: 52,
          borderRadius: 12,
          background: `linear-gradient(135deg, ${p.series[2]}, ${p.accent})`,
          boxShadow: `0 0 30px ${withAlpha(p.accent, 0.7)}`,
          opacity: frame >= SQUEEZE + 20 && frame < ARRIVE + 10 ? 1 : 0,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: (STREAMER.x + near.x) / 2 - 150,
          top: (STREAMER.y - 40 + near.y) / 2 - 16,
          padding: "6px 14px",
          borderRadius: 12,
          backgroundColor: p.stampBg,
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 28,
          color: p.ink,
          opacity: fadeIn(frame, SEND),
        }}
      >
        RTMP
      </div>

      <Caption from={10} to={SEND} top={1240}>
        His encoder <b style={{ color: p.series[1] }}>compresses</b> the video…
      </Caption>
      <Caption from={SEND} to={400} top={1240}>
        …and sends it over RTMP to the <b style={{ color: p.accent }}>nearest</b> entry server.
      </Caption>

      <Sfx at={SQUEEZE} src="glitch" volume={0.3} />
      <Sfx at={SEND} src="whoosh" volume={0.5} />
      <Sfx at={ARRIVE} src="ding" volume={0.45} dur={45} />
    </AbsoluteFill>
  );
};
