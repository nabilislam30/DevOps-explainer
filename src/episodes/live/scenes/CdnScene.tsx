import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { CL, appear, fadeIn, pop } from "../../../components/anim";
import { Caption } from "../../../components/Caption";
import { Sfx } from "../../../components/EpisodeShell";
import { Server } from "../../../components/Icons";
import { SceneHeader } from "../../../components/SceneHeader";
import { usePalette, withAlpha } from "../../../palettes";
import { MONO } from "../../../theme";
import { VideoFrame } from "../VideoFrame";

const C0 = { x: 540, y: 790 };
const R = 265;
const EDGES = ["London", "Mumbai", "São Paulo", "Tokyo", "Lagos", "Toronto"].map((city, i) => {
  const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
  return { city, x: C0.x + R * Math.cos(a), y: C0.y + R * Math.sin(a), a };
});
const SEND = 26;
const VIEWERS = 100;
const REPLAY = 170;

export const CdnScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  return (
    <AbsoluteFill>
      <SceneHeader label="STEP 4 · DELIVER" color={p.accent} title="Cached worldwide" />

      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {EDGES.map((e, i) => (
          <line key={i} x1={C0.x} y1={C0.y} x2={e.x} y2={e.y} stroke={p.line} strokeWidth={4} opacity={fadeIn(frame, 8 + i * 3)} />
        ))}
        {/* viewers around each edge */}
        {EDGES.flatMap((e, i) =>
          Array.from({ length: 9 }, (_, k) => {
            const ang = e.a + (random(`va-${i}-${k}`) - 0.5) * 2.2;
            const dist = (i === 0 ? 70 : 95) + random(`vd-${i}-${k}`) * (i === 0 ? 25 : 45);
            const vx = e.x + Math.cos(ang) * dist;
            const vy = e.y + Math.sin(ang) * dist;
            const on = fadeIn(frame, VIEWERS + i * 6 + k * 2, 8);
            return (
              <g key={`${i}-${k}`} opacity={on}>
                <line x1={e.x} y1={e.y} x2={vx} y2={vy} stroke={withAlpha(p.series[1], 0.5)} strokeWidth={2} />
                <circle cx={vx} cy={vy} r={9} fill={p.series[1]} />
              </g>
            );
          }),
        )}
      </svg>

      {/* chunks flying out */}
      {EDGES.map((e, i) => {
        const at = SEND + i * 7;
        const t = interpolate(frame, [at, at + 22], [0, 1], CL);
        return (
          <div
            key={`c${i}`}
            style={{
              position: "absolute",
              left: C0.x + (e.x - C0.x) * t - 26,
              top: C0.y + (e.y - C0.y) * t - 17,
              width: 52,
              height: 34,
              borderRadius: 8,
              background: `linear-gradient(135deg, ${p.series[2]}, ${p.accent})`,
              opacity: frame >= at && t < 1 ? 1 : 0,
            }}
          />
        );
      })}

      {EDGES.map((e, i) => {
        const cached = frame >= SEND + i * 7 + 22;
        return (
          <div key={e.city}>
            <div
              style={{
                position: "absolute",
                left: e.x - 50,
                top: e.y - 50,
                width: 100,
                height: 100,
                borderRadius: 26,
                border: `4px solid ${cached ? p.accent : p.line}`,
                backgroundColor: cached ? p.containerFill : p.panel,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                scale: String(pop(frame, 6 + i * 3)),
              }}
            >
              <Server size={58} color={cached ? p.ink : p.muted} />
            </div>
            <div
              style={{
                position: "absolute",
                left: e.x - 100,
                top: e.y + (e.y > C0.y + 10 ? 58 : -92),
                width: 200,
                textAlign: "center",
                fontFamily: MONO,
                fontWeight: 700,
                fontSize: 24,
                color: p.ink,
                opacity: fadeIn(frame, 14 + i * 3),
              }}
            >
              {e.city}
            </div>
          </div>
        );
      })}

      <div style={{ position: "absolute", left: C0.x - 110, top: C0.y - 62, ...appear(frame, 0, 20) }}>
        <VideoFrame w={220} h={124} live />
      </div>

      <div
        style={{
          position: "absolute",
          top: 1205,
          left: 80,
          right: 80,
          textAlign: "center",
          opacity: fadeIn(frame, REPLAY),
        }}
      >
        <span
          style={{
            display: "inline-block",
            padding: "12px 24px",
            borderRadius: 16,
            border: `3px solid ${p.series[2]}`,
            fontFamily: MONO,
            fontWeight: 700,
            fontSize: 28,
            color: p.series[2],
          }}
        >
          + a copy goes to storage (e.g. S3) for replays
        </span>
      </div>

      <Caption from={10} to={VIEWERS} top={1290}>
        The chunks get <b style={{ color: p.accent }}>cached</b> on servers all over the world.
      </Caption>
      <Caption from={VIEWERS} to={400} top={1290}>
        Viewers download from a server <b style={{ color: p.series[1] }}>near them</b>, not from Priya.
      </Caption>

      <Sfx at={SEND} src="whoosh" volume={0.5} />
      <Sfx at={VIEWERS} src="ding" volume={0.4} dur={45} />
      <Sfx at={REPLAY} src="tick" volume={0.45} dur={10} />
    </AbsoluteFill>
  );
};
