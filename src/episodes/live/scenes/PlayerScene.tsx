import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CL, appear, fadeIn } from "../../../components/anim";
import { Caption } from "../../../components/Caption";
import { Sfx } from "../../../components/EpisodeShell";
import { SceneHeader } from "../../../components/SceneHeader";
import { usePalette, withAlpha } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";
import { VideoFrame } from "../VideoFrame";

const DROP = 92;
const RECOVER = 168;
const SPEED = 2.4;
const PITCH = 175;
const Q_X = 80; // queue left edge (= player entry)
const Q_W = 920;

const wifiAt = (f: number) => interpolate(f, [DROP - 10, DROP, RECOVER - 10, RECOVER], [3, 1, 1, 3], CL);

export const PlayerScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const wifi = wifiAt(frame);
  const low = frame >= DROP + 8 && frame < RECOVER + 8;
  const qColor = low ? p.series[1] : p.accent;

  return (
    <AbsoluteFill>
      <SceneHeader label="STEP 5 · PLAY" color={p.accent} title="Smooth playback" />

      {/* the viewer's player */}
      <div style={{ position: "absolute", left: 80, top: 450, ...appear(frame, 0, 30) }}>
        <VideoFrame w={920} h={518} live label={low ? "480p" : "1080p"} labelColor={qColor} blur={low ? 3 : 0} />
        {/* wifi */}
        <svg width={70} height={56} viewBox="0 0 70 56" style={{ position: "absolute", right: 30, top: 26 }}>
          {[0, 1, 2].map((b) => (
            <rect
              key={b}
              x={8 + b * 20}
              y={40 - b * 14}
              width={14}
              height={14 + b * 14}
              rx={3}
              fill={wifi >= b + 1 - 0.01 ? p.ink : withAlpha(p.ink, 0.25)}
            />
          ))}
        </svg>
        {/* progress bar keeps moving: no freezing */}
        <div style={{ position: "absolute", left: 30, right: 30, bottom: 22, height: 10, borderRadius: 5, backgroundColor: withAlpha(p.ink, 0.25) }}>
          <div style={{ width: `${30 + (frame / 225) * 65}%`, height: "100%", borderRadius: 5, backgroundColor: p.accent }} />
        </div>
      </div>

      {/* buffer queue: chunks flowing into the player */}
      <div style={{ position: "absolute", left: Q_X, top: 1010, width: Q_W, height: 110, overflow: "hidden", opacity: fadeIn(frame, 10) }}>
        {Array.from({ length: 7 }, (_, k) => {
          const x = ((k * PITCH - frame * SPEED) % (PITCH * 7) + PITCH * 7) % (PITCH * 7) - 40;
          // when did this chunk enter on the right edge?
          const entered = frame - (Q_W - x) / SPEED;
          const isLow = entered >= DROP - 30 && entered < RECOVER - 30;
          const h = isLow ? 64 : 96;
          return (
            <div
              key={k}
              style={{
                position: "absolute",
                left: x,
                top: (110 - h) / 2,
                width: 150,
                height: h,
                borderRadius: 16,
                background: isLow
                  ? `linear-gradient(135deg, ${withAlpha(p.series[1], 0.7)}, ${withAlpha(p.series[2], 0.7)})`
                  : `linear-gradient(135deg, ${p.series[2]}, ${p.accent})`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: MONO,
                fontWeight: 700,
                fontSize: isLow ? 22 : 26,
                color: "#FFFFFF",
              }}
            >
              {isLow ? "480p" : "1080p"}
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 80, top: 1130, fontFamily: MONO, fontSize: 26, letterSpacing: 2, color: p.muted, opacity: fadeIn(frame, 14) }}>
        ← NEXT CHUNKS, FROM THE PLAYLIST
      </div>

      <Caption from={10} to={DROP} top={1220}>
        The player reads the playlist and grabs <b style={{ color: p.accent }}>chunk after chunk.</b>
      </Caption>
      <Caption from={DROP} to={400} top={1220}>
        Wi-Fi drops? It switches to <b style={{ color: p.series[1] }}>lower quality</b> instead of freezing.
      </Caption>
      <div
        style={{
          position: "absolute",
          top: 1380,
          left: 80,
          right: 80,
          textAlign: "center",
          fontFamily: DISPLAY,
          fontSize: 44,
          lineHeight: 1.25,
          color: p.muted,
          opacity: fadeIn(frame, DROP + 40),
        }}
      >
        That’s <b style={{ color: p.safe }}>adaptive bitrate</b>. HLS and DASH both support it.
      </div>

      <Sfx at={DROP} src="denied" volume={0.35} />
      <Sfx at={DROP + 8} src="whoosh" volume={0.35} />
      <Sfx at={RECOVER + 8} src="ding" volume={0.4} dur={45} />
    </AbsoluteFill>
  );
};
